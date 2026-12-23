import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { activeSteps, cleanAnswers, cleanContact } from '../lib/leads/config.js';
import { score } from '../lib/leads/score.js';
import { leadHandler } from '../lib/leads/handler.js';

let ip = 0;
const post = (body) => new Request('http://localhost/api/lead/', { method: 'POST', headers: { 'x-forwarded-for': `10.0.0.${++ip}`, origin: 'http://localhost' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const LP2 = { blocker: 'owner', age_team: 's30', format: 'monthly', budget_month: '800_2000' };
const lead = (extra = {}) => ({ page: 'rastezh', answers: LP2, contact: { name: 'Test Person', email: 'test@example.com' }, consentPrivacy: true, ...extra });

test('rastezh rules', () => {
  assert.equal(score('rastezh', LP2), 'green');
  assert.equal(score('rastezh', { age_team: 's5', format: 'consult' }), 'green');
  assert.equal(score('rastezh', { age_team: 'young', format: 'consult' }), 'yellow');
  assert.equal(score('rastezh', { ...LP2, budget_month: '300_800' }), 'yellow');
  assert.equal(score('rastezh', { ...LP2, budget_month: 'lt300' }), 'red');
});

test('start rules', () => {
  const s = (stage, hours_week, format, budget_6m) => score('start', { stage, hours_week, format, budget_6m });
  assert.equal(s('idea', '2_5', 'consult', 'lt500'), 'green');
  assert.equal(s('clients', 'gt5', 'project', '3000_10000'), 'green');
  assert.equal(s('idea', 'gt5', 'monthly', '500_3000'), 'yellow');
  assert.equal(s('searching', 'gt5', 'consult', '500_3000'), 'yellow');
  assert.equal(s('idea', 'gt5', 'unsure', 'gt10000'), 'yellow');
  assert.equal(s('idea', 'lt2', 'consult', 'lt500'), 'red');
});

test('kompanii rules', () => {
  const s = (role, start_when, budget) => score('kompanii', { role, start_when, budget });
  assert.equal(s('propose', '1_3m', 'process'), 'green');
  assert.equal(s('decide', 'later', 'approved'), 'yellow');
  assert.equal(s('research', 'later', 'none'), 'red');
});

test('a single consultation skips the monthly budget, and a stale budget is dropped', () => {
  assert.ok(!activeSteps('rastezh', { format: 'consult' }).some((s) => s.key === 'budget_month'));
  const r = cleanAnswers('rastezh', { ...LP2, format: 'consult', budget_month: 'lt300' });
  assert.ok(r.ok);
  assert.equal(r.answers.budget_month, undefined);
});

test('validation: unknown values, missing fields, bad email', () => {
  assert.deepEqual(cleanAnswers('rastezh', { ...LP2, blocker: 'x' }).missing, ['blocker']);
  assert.ok(cleanContact('kompanii', { name: 'A', work_email: 'a@b' }).errors.work_email);
  assert.ok(cleanContact('start', {}).errors.name);
});

test('stores a lead locally and hides the rating word', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lp-'));
  const res = await leadHandler(post(lead({ utm: { utm_content: '2a', evil: 'x' }, score: 'red' })), { LEADS_DIR: dir });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body, { ok: true, screen: 'call' });
  const row = JSON.parse((await readFile(join(dir, 'staging-landing-leads.jsonl'), 'utf8')).trim());
  assert.equal(row.score, 'green');
  assert.equal(row.utm_content, '2a');
  assert.equal(row.evil, undefined);
  assert.equal(row.consent_marketing, false);
});

test('privacy consent and complete answers are required; honeypot stores nothing', async () => {
  const env = { LEADS_DIR: await mkdtemp(join(tmpdir(), 'lp-')) };
  assert.equal((await leadHandler(post(lead({ consentPrivacy: false })), env)).status, 422);
  assert.equal((await leadHandler(post(lead({ answers: {} })), env)).status, 422);
  assert.equal((await leadHandler(post('not json'), env)).status, 400);
  assert.equal((await leadHandler(post(lead({ page: 'toString' })), env)).status, 400);
  assert.equal((await leadHandler(post(lead({ website: 'spam' })), env)).status, 200);
  await assert.rejects(readFile(join(env.LEADS_DIR, 'staging-landing-leads.jsonl')));
});

test('without a database the browser is told to mail the lead', async () => {
  const body = await (await leadHandler(post(lead()), { FORMSUBMIT_ALIAS: 'abc', VERCEL: '1' })).json();
  assert.equal(body.relay.url, 'https://formsubmit.co/ajax/abc');
  assert.match(body.relay.fields._subject, /^\[STAGING\] .*\/rastezh/);
  assert.equal(body.relay.fields['Кое спира растежа най-много?'], 'всичко зависи от мен');
});

test('Supabase: stores through REST, and a failure is an error for the visitor', async () => {
  const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' };
  let sent;
  const ok = await leadHandler(post(lead()), env, async (url, init) => { sent = { url, row: JSON.parse(init.body) }; return { ok: true }; });
  assert.equal(ok.status, 200);
  assert.equal(sent.url, 'https://x.supabase.co/rest/v1/leads');
  assert.equal(sent.row.page, '/rastezh');
  const bad = await leadHandler(post(lead()), env, async () => ({ ok: false, status: 500 }));
  assert.equal(bad.status, 502);
});
