// Test copy of the backend, running entirely in the visitor's browser. It uses the SAME rules modules as the real
// server (config, validation, scoring), but nothing is sent anywhere and nothing is stored on a server.
// Progress is kept in this browser's localStorage only, so a visitor can reload and continue.
import { prune, profileOf, steps, QUESTIONS } from './config.js';
import { missingRequired, validateAnswer, validateContact } from './validate.js';
import { evaluate, publicResult } from './scoring.js';

const KEY = 'tf_apply_test_v1';
let memory = null;
const load = () => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch {} return memory; };
const save = (st) => { memory = st; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
const blank = () => ({ answers: {}, step_key: 'stage', submitted: false, result: null, email: '' });
const view = (st) => ({ answers: st.answers, stepKey: st.step_key, steps: steps(st.answers).map((s) => s.key), submitted: st.submitted });
const ok = (data) => ({ ok: true, status: 200, data });
const fail = (status, error, extra = {}) => ({ ok: false, status, data: { error, ...extra } });
const mask = (e) => e.replace(/^(.).*(@.*)$/, '$1***$2');

export async function api(method, path, body = {}) {
  const p = path.split('?')[0].replace(/\/+$/, '');
  let st = load();

  if (p === '/session' && method === 'POST') {
    if (body.peek) return ok(st && !st.submitted && Object.keys(st.answers).length ? { resumed: true, ...view(st) } : { resumed: false });
    if (!st || st.submitted || body.restart) { st = blank(); save(st); return ok({ resumed: false, ...view(st) }); }
    return ok({ resumed: true, ...view(st) });
  }
  if (!st) return fail(401, 'no_session');

  if (p === '/answer' && method === 'PATCH') {
    if (st.submitted) return fail(409, 'already_submitted');
    if (!body || !QUESTIONS[body.key]) return fail(400, 'unknown_question');
    const v = validateAnswer(body.key, body.value, st.answers);
    if (!v.ok) return fail(422, v.error);
    st.answers = prune({ ...st.answers, [body.key]: v.value });
    st.step_key = (typeof body.stepKey === 'string' && body.stepKey.slice(0, 40)) || st.step_key;
    save(st);
    return ok(view(st));
  }

  if (p === '/submit' && method === 'POST') {
    if (st.submitted) return ok({ result: st.result, resultUrl: '', email: st.email, notified: false });
    if (st.answers.stage === 'browsing') return fail(400, 'not_submittable');
    const missing = missingRequired(st.answers);
    if (missing.length) return fail(422, 'incomplete', { missing });
    const c = validateContact(body.contact);
    if (!c.ok) return fail(422, 'contact', { fields: c.errors });
    evaluate(st.answers); // the internal qualification runs, but its result is never shown or stored in this copy
    st.result = publicResult(st.answers);
    st.email = mask(c.value.email); // only the masked address is kept; contact details are discarded
    st.submitted = true; save(st);
    return ok({ result: st.result, resultUrl: '', email: st.email, notified: false });
  }

  return fail(404, 'invalid_link');
}

export const sendEvent = () => {};
