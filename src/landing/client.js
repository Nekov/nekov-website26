// Landing-page form: one question per screen, then POST /api/lead/. Scoring happens on the server.
import { FORMS, cleanContact, consentError } from './config.js';

const form = document.querySelector('.lp-form');
const page = form.dataset.page;
const stepEls = new Map([...form.querySelectorAll('.lp-step')].map((el) => [el.dataset.step, el]));
const STORE = `lp:${page}`;
const save = (v) => { try { sessionStorage.setItem(STORE, JSON.stringify(v)); } catch {} };
const load = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch { return {}; } };

// UTM tags are kept for this visit and sent with the enquiry. Nothing personal goes into the URL.
const params = new URLSearchParams(location.search);
const utm = Object.fromEntries(['utm_source', 'utm_campaign', 'utm_content'].filter((k) => params.get(k)).map((k) => [k, params.get(k)]));

// ── Events ──
// GA4 gets every event; Meta only lead and qualified_lead (page_view is sent by the Pixel itself).
// Both are no-ops until the visitor accepts cookies. Answers are never passed on.
function track(name, extra = {}) {
  const p = { page: `/${page}`, ...extra };
  if (window.gtag) window.gtag('event', name, p);
  if (window.fbq && name === 'lead') window.fbq('track', 'Lead');
  if (window.fbq && name === 'qualified_lead') window.fbq('trackCustom', 'qualified_lead');
}
let started = false;
const start = () => { if (!started) { started = true; track('form_start'); } };

const steps = FORMS[page].steps;
let answers = load();
const read = () => {
  const out = {};
  for (const el of form.querySelectorAll('input[type=radio]:checked, textarea')) if (el.value.trim()) out[el.name] = el.value;
  return out;
};
let index = 0;

function show(i, { focus = false, push = false } = {}) {
  index = Math.max(0, Math.min(i, steps.length - 1));
  const current = steps[index];
  for (const [key, el] of stepEls) el.hidden = key !== current.key;
  form.querySelector('[data-back]').hidden = index === 0;
  form.querySelector('[data-count]').textContent = `Въпрос ${index + 1} от ${steps.length}`;
  form.querySelector('.lp-bar i').style.width = `${((index + 1) / steps.length) * 100}%`;
  const el = stepEls.get(current.key);
  // A "next" button only when the answers are already there (coming back) or two questions share a screen.
  const cont = el.querySelector('.lp-continue');
  if (cont) cont.hidden = !current.questions.every((q) => answers[q.key]);
  if (push) history.pushState({ lp: index }, '', location.pathname + location.search + '#forma');
  if (focus) el.querySelector('input:checked, input:not([name=website]), textarea')?.focus({ preventScroll: true });
}

function advance(opts = {}) {
  const current = steps[index];
  track('form_step', { step: current.key });
  show(index + 1, { push: true, ...opts });
}

function textButton(area) {
  const b = area.closest('.lp-step').querySelector('[data-next]');
  b.textContent = area.value.trim() ? b.dataset.go : b.dataset.skip;
}

form.addEventListener('input', (e) => {
  start();
  answers = read();
  save(answers);
  if (e.target.matches('textarea')) textButton(e.target);
});

// Tapping an answer moves on. Keyboard users move with arrows and confirm with Enter.
let pointer = false;
form.addEventListener('pointerdown', (e) => { pointer = Boolean(e.target.closest('.lp-option')); });
form.addEventListener('keydown', (e) => {
  pointer = false;
  if (e.key !== 'Enter' || !e.target.matches('input[type=radio]')) return;
  e.preventDefault();
  if (!e.target.checked) { e.target.checked = true; e.target.dispatchEvent(new Event('input', { bubbles: true })); }
  const current = steps[index];
  if (current.questions.every((q) => answers[q.key])) advance({ focus: true });
  else stepEls.get(current.key).querySelector('input:not(:checked)[name="' + current.questions.find((q) => !answers[q.key]).key + '"]').focus();
});
form.addEventListener('click', (e) => {
  if (e.target.closest('[data-next]')) { start(); advance({ focus: true }); return; }
  if (e.target.closest('[data-back]')) { history.back(); return; }
  if (!e.target.matches('input[type=radio]') || !pointer) return;
  pointer = false;
  answers = read(); save(answers);
  const current = steps[index];
  if (current.questions.every((q) => answers[q.key])) setTimeout(() => advance(), 180);
});
addEventListener('popstate', (e) => { if (!form.hidden) show(e.state?.lp ?? 0); });

// The question on the first screen is the form's first step.
document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', (e) => {
  if (form.hidden) return; // already sent
  e.preventDefault();
  const first = steps[0].questions[0];
  form.querySelector(`input[name="${first.key}"][value="${a.dataset.pick}"]`).checked = true;
  start();
  answers = read(); save(answers);
  index = 0;
  history.replaceState({ lp: 0 }, '');
  track('form_step', { step: first.key });
  show(1, { push: true });
  document.getElementById('forma').scrollIntoView();
}));
document.querySelectorAll('[data-cta]').forEach((a) => a.addEventListener('click', () => track('cta_click', { position: a.dataset.cta })));

// ── Send ──
const sendBtn = form.querySelector('.lp-send');
const sendLabel = sendBtn.textContent;

function setErrors(errors) {
  for (const p of form.querySelectorAll('.lp-error')) {
    const key = p.id.slice(2);
    const input = form.querySelector(`[name="${key}"]`);
    p.textContent = errors[key] || '';
    p.hidden = !errors[key];
    input.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
  }
  const first = Object.keys(errors)[0];
  if (first) form.querySelector(`[name="${first}"]`)?.focus();
}

async function relay({ url, fields }) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(fields) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || String(data.success) !== 'true') throw new Error('relay'); // FormSubmit answers 200 even on failure
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (steps[index].contact !== true) return;
  answers = read();
  const contact = Object.fromEntries(FORMS[page].fields.map((k) => [k, form.elements[k].value]));
  const check = cleanContact(page, contact);
  const errors = { ...check.errors };
  if (!form.elements.consentPrivacy.checked) errors.consentPrivacy = consentError(page);
  setErrors(errors);
  if (Object.keys(errors).length) return;

  const fail = form.querySelector('.lp-fail');
  fail.hidden = true;
  sendBtn.disabled = true;
  sendBtn.textContent = sendBtn.dataset.sending;
  try {
    const res = await fetch('/api/lead/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page, answers, contact, utm, website: form.elements.website.value, consentPrivacy: true, consentMarketing: form.elements.consentMarketing.checked }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 422 && data.fields) { setErrors(data.fields); sendBtn.textContent = sendLabel; sendBtn.disabled = false; return; }
    if (!res.ok || !data.ok) throw new Error('send');
    if (data.relay) await relay(data.relay);
    done(data);
  } catch {
    fail.hidden = false;
    sendBtn.disabled = false;
    sendBtn.textContent = sendBtn.dataset.retry;
  }
});

function done({ screen, proposal }) {
  form.hidden = true;
  try { sessionStorage.removeItem(STORE); } catch {}
  const el = document.querySelector('.lp-thanks');
  el.querySelectorAll('[data-proposal]').forEach((p) => { p.hidden = p.dataset.proposal !== proposal; });
  el.querySelectorAll('[data-screen]').forEach((p) => { p.hidden = p.dataset.screen !== screen; });
  el.hidden = false;
  el.focus();
  el.scrollIntoView({ block: 'center' });
  track('lead');
  if (screen === 'call') track('qualified_lead');
}

// ── Page furniture ──
// Sticky button on phones: hidden while the form or the first question is on screen.
const sticky = document.querySelector('.lp-sticky');
const seen = new Set();
const watch = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
  sticky.hidden = seen.size > 0;
});
[document.getElementById('first'), document.getElementById('forma')].forEach((el) => watch.observe(el));

// Sections fade in once. Without this script they are simply visible.
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
}, { rootMargin: '0px 0px -40px' });
document.querySelectorAll('.reveal').forEach((el) => {
  if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('will-reveal'); reveal.observe(el); }
});

form.hidden = false;
for (const [name, value] of Object.entries(answers)) {
  const radio = form.querySelector(`input[type=radio][name="${name}"][value="${CSS.escape(value)}"]`);
  if (radio) radio.checked = true;
  const area = form.querySelector(`textarea[name="${name}"]`);
  if (area) { area.value = value; textButton(area); }
}
show(0);
