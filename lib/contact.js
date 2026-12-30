// POST /api/contact: validate, honeypot, rate limit, deliver, then redirect.
// Delivery: email to Nikolay via FormSubmit (alias in FORMSUBMIT_ALIAS) and a local JSONL copy.
// Either one succeeding counts. Never logs submitted data. Staging and production use separate files.
import { appendFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isProduction } from './env.js';

const TOPICS = ['Проект', 'Партньорство', 'Стратегическа сесия', 'Обучение', 'Друго', 'Project', 'Partnership', 'Strategy session', 'Training', 'Other'];
const LIMIT = { max: 5, windowMs: 10 * 60 * 1000 };
const hits = new Map(); // best-effort, per instance

const redirect = (to) => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
// Errors answer in the language of the form (brief §10).
const MESSAGES = {
  bg: {
    title: 'Грешка', back: '← Назад',
    origin: 'Невалидна заявка.',
    rate: 'Твърде много опити. Опитайте отново след малко.',
    identity: 'Моля, въведете име и валиден имейл.',
    topic: 'Моля, изберете тема.',
    consent: 'Нужно е съгласие с политиката за поверителност.',
    delivery: 'Не успях да изпратя запитването. Моля, пишете ми на nikolay@nekov.com.',
  },
  en: {
    title: 'Error', back: '← Back',
    origin: 'Invalid request.',
    rate: 'Too many attempts. Please try again in a little while.',
    identity: 'Please enter your name and a valid email.',
    topic: 'Please choose a topic.',
    consent: 'Please agree to the privacy policy.',
    delivery: 'The enquiry could not be sent. Please write to me at nikolay@nekov.com.',
  },
};
const fail = (status, key, lang) => {
  const m = MESSAGES[lang];
  return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="robots" content="noindex"><title>${m.title}</title><p>${m[key]}</p><p><a href="javascript:history.back()">${m.back}</a></p>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT.max;
}

/** Local storage target. Vercel's filesystem is read-only apart from /tmp, which is not persistent. */
export function leadsFile(env = process.env) {
  const dir = env.LEADS_DIR || (env.VERCEL ? join(tmpdir(), 'leads') : 'data');
  return join(dir, `${isProduction(env) ? 'production' : 'staging'}-leads.jsonl`);
}

/** Email through FormSubmit's JSON endpoint. The alias is a secret-ish address stand-in: env only. */
async function deliver(lead, env, fetchImpl) {
  if (!env.FORMSUBMIT_ALIAS) return false;
  const staging = lead.environment !== 'production';
  const res = await fetchImpl(`https://formsubmit.co/ajax/${encodeURIComponent(env.FORMSUBMIT_ALIAS)}`, {
    method: 'POST',
    // FormSubmit rejects requests without a browser-style Origin/Referer.
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://www.nekov.com', Referer: 'https://www.nekov.com/' },
    body: JSON.stringify({
      _subject: `${staging ? '[STAGING] ' : ''}${lead.waitlist ? 'Business Growth Program: ранен списък' : `Нова заявка от nekov.com: ${lead.topic}`}`,
      _captcha: 'false',
      _template: 'table',
      name: lead.name,
      company: lead.company,
      email: lead.email,
      topic: lead.topic,
      message: lead.message,
      ...lead.intake,
      ...(lead.waitlist ? { phone: lead.phone, consent_text: lead.consent_text, submitted_at: lead.submitted_at } : {}),
      language: lead.language,
      source: lead.source,
      environment: lead.environment,
    }),
  });
  // FormSubmit answers HTTP 200 even when it refuses (e.g. not activated), so read the body.
  const body = await res.json().catch(() => ({}));
  const ok = res.ok && String(body.success) === 'true';
  // Diagnostics only: status and FormSubmit's message, never any submitted data.
  if (!ok) console.error('formsubmit failed', res.status, String(body.message || '').slice(0, 200));
  return ok;
}

export async function handleContact(request, env = process.env, fetchImpl = fetch) {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });

  // Before the body is read, the page that sent the form tells the language.
  let lang = /\/en\//.test(request.headers.get('referer') || '') ? 'en' : 'bg';
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host && new URL(origin).host !== request.headers.get('host')) {
    return fail(403, 'origin', lang);
  }

  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  if (limited(ip)) return fail(429, 'rate', lang);

  const f = await request.formData();
  const get = (k, max) => String(f.get(k) ?? '').trim().slice(0, max);

  lang = get('language', 5) === 'en' ? 'en' : 'bg';
  const sent = lang === 'en' ? '/en/sent/' : '/sent/';

  if (get('website', 100)) return redirect(sent); // honeypot: pretend success

  const lead = {
    name: get('name', 200),
    company: get('company', 200),
    email: get('email', 200),
    topic: get('topic', 50),
    message: get('message', 5000),
    language: lang,
    source: get('source', 200),
    intake: ['intake_business', 'intake_goal', 'intake_stage'].reduce((o, k) => (f.get(k) ? { ...o, [k]: get(k, 2000) } : o), {}),
    environment: isProduction(env) ? 'production' : 'staging',
    created_at: new Date().toISOString(),
  };
  // The programme's early list: email and consent only, under its own subject.
  if (get('intent', 20) === 'waitlist') {
    Object.assign(lead, { waitlist: true, phone: get('phone', 40), consent_text: get('consent_text', 300), submitted_at: get('submitted_at', 40) || lead.created_at });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return fail(400, 'identity', lang);
  } else if (!lead.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return fail(400, 'identity', lang);
  if (!lead.waitlist && !TOPICS.includes(lead.topic)) return fail(400, 'topic', lang);
  if (f.get('consent') !== 'on') return fail(400, 'consent', lang);

  const emailed = await deliver(lead, env, fetchImpl).catch((e) => {
    console.error('formsubmit error', e?.cause?.code || e?.message);
    return false;
  });
  const stored = await (async () => {
    const file = leadsFile(env);
    await mkdir(join(file, '..'), { recursive: true });
    await appendFile(file, JSON.stringify(lead) + '\n');
    return true;
  })().catch(() => false);
  // With email configured, the email is what counts: Vercel's /tmp copy is not durable.
  if (env.FORMSUBMIT_ALIAS ? !emailed : !stored) return fail(502, 'delivery', lang);

  // Strategy session: after the intake is stored, continue to the Payment Link (test-mode on staging).
  if (f.get('intent') === 'session' && env.STRIPE_SESSION_LINK) return redirect(env.STRIPE_SESSION_LINK);
  return redirect(sent);
}
