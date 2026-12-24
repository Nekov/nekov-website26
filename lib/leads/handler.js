// POST /api/lead/. Stores a landing-page enquiry and tells the browser which thank-you screen to show.
// No personal data goes to logs or URLs.
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { clientIp, hmac, json, limited, sameOrigin } from '../apply/http.js';
import { envName } from '../apply/store.js';
import { FORMS, cleanAnswers, cleanContact, consentError, readable } from './config.js';
import { recommend, score, screenFor } from './score.js';

const utmOf = (u) => Object.fromEntries(['utm_source', 'utm_campaign', 'utm_content'].filter((k) => typeof u?.[k] === 'string').map((k) => [k, u[k].slice(0, 100)]));

/**
 * Where a lead is kept:
 *  - Supabase when configured (the brief's target);
 *  - otherwise, if FORMSUBMIT_ALIAS is set, the browser mails it (FormSubmit refuses cloud servers);
 *  - otherwise a local file, for development only.
 */
async function keep(row, env, fetchImpl) {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const res = await fetchImpl(`${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/leads`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(`supabase ${res.status}`);
    return 'stored';
  }
  if (env.FORMSUBMIT_ALIAS) return 'relay';
  if (env.VERCEL) throw new Error('no lead storage configured');
  const dir = env.LEADS_DIR || 'data';
  await mkdir(dir, { recursive: true });
  await appendFile(join(dir, `${row.environment}-landing-leads.jsonl`), JSON.stringify(row) + '\n');
  return 'stored';
}

async function notify(row, env, fetchImpl) {
  if (!env.N8N_LEADS_WEBHOOK_URL) return;
  const body = JSON.stringify(row);
  try {
    await fetchImpl(env.N8N_LEADS_WEBHOOK_URL, {
      method: 'POST', body, signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json', ...(env.N8N_WEBHOOK_SECRET ? { 'X-Signature': hmac(env.N8N_WEBHOOK_SECRET, body) } : {}) },
    });
  } catch { console.error('lead notification failed'); }
}

export async function leadHandler(request, env = process.env, fetchImpl = fetch) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  if (limited(`lead:${clientIp(request)}`, 8)) return json({ error: 'rate_limited' }, 429);
  const raw = await request.text().catch(() => '');
  if (raw.length > 20000) return json({ error: 'too_large' }, 413);
  let b;
  try { b = JSON.parse(raw); } catch { return json({ error: 'bad_request' }, 400); }
  if (!b || !Object.hasOwn(FORMS, b.page)) return json({ error: 'bad_request' }, 400);
  if (b.website) return json({ ok: true, screen: 'review', proposal: null }); // honeypot: look successful, keep nothing

  const a = cleanAnswers(b.page, b.answers || {});
  const c = cleanContact(b.page, b.contact || {});
  if (!a.ok) return json({ error: 'answers', missing: a.missing }, 422);
  if (!c.ok) return json({ error: 'contact', fields: c.errors }, 422);
  if (b.consentPrivacy !== true) return json({ error: 'contact', fields: { consentPrivacy: consentError(b.page) } }, 422);

  const rating = score(b.page, a.answers);
  const proposal = recommend(b.page, a.answers);
  const PROPOSAL_NAMES = { project: 'Проект по задание', monthly: 'Месечна работа', consult: 'Еднократна консултация' };
  const row = {
    page: `/${b.page}`, answers: a.answers, score: rating, recommendation: proposal, ...c.contact,
    consent_privacy_at: new Date().toISOString(), consent_marketing: b.consentMarketing === true,
    ...utmOf(b.utm), status: 'new', environment: envName(env),
  };

  let how;
  try { how = await keep(row, env, fetchImpl); } catch { console.error('lead not stored'); return json({ error: 'store' }, 502); }

  if (how === 'relay') {
    const prefix = row.environment === 'production' ? '' : '[STAGING] ';
    return json({
      ok: true, screen: screenFor(rating), proposal,
      relay: {
        url: `https://formsubmit.co/ajax/${env.FORMSUBMIT_ALIAS}`,
        fields: {
          _subject: `${prefix}Запитване ${row.page} – ${rating}`, _template: 'table', _captcha: 'false',
          страница: row.page, оценка: rating, ...(proposal ? { предложение: PROPOSAL_NAMES[proposal] } : {}), ...c.contact, ...readable(b.page, a.answers),
          новини: row.consent_marketing ? 'да' : 'не', ...utmOf(b.utm),
        },
      },
    });
  }
  await notify(row, env, fetchImpl);
  return json({ ok: true, screen: screenFor(rating), proposal });
}
