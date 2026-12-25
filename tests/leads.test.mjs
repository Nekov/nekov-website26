import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanAnswers, cleanContact } from '../lib/leads/config.js';
import { recommend, score } from '../lib/leads/score.js';
import { leadHandler } from '../lib/leads/handler.js';

let ip = 0;
const post = (body) => new Request('http://localhost/api/lead/', { method: 'POST', headers: { 'x-forwarded-for': `10.0.0.${++ip}`, origin: 'http://localhost' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const LP2 = { blocker: 'owner', age_team: 's30', executor: 'team', budget_month: '800_2000' };
const lead = (extra = {}) => ({ page: 'rastezh', answers: LP2, contact: { name: 'Test Person', email: 'test@example.com' }, consentPrivacy: true, ...extra });

test('rastezh: rating and proposal', () => {
  assert.equal(score('rastezh', LP2), 'green');
  assert.equal(score('rastezh', { ...LP2, age_team: 'young' }), 'yellow');
  assert.equal(score('rastezh', { ...LP2, budget_month: '300_800' }), 'yellow');
  assert.equal(score('rastezh', { ...LP2, budget_month: 'lt300' }), 'red');
  assert.equal(recommend('rastezh', { ...LP2, executor: 'external' }), 'project');
  assert.equal(recommend('rastezh', LP2), 'monthly');
  assert.equal(recommend('rastezh', { executor: 'external', budget_month: '300_800' }), 'monthly');
  assert.equal(recommend('rastezh', { executor: 'external', budget_month: 'lt300' }), 'consult');
});

test('start: rating and proposal', () => {
  const a = (stage, hours_week, budget_6m, executor = 'self') => ({ stage, hours_week, budget_6m, executor });
  assert.equal(score('start', a('idea', '2_5', '3000_10000')), 'green');
  assert.equal(score('start', a('searching', 'gt5', 'gt10000')), 'yellow');
  assert.equal(score('start', a('idea', 'gt5', '500_3000')), 'yellow');
  assert.equal(score('start', a('idea', 'lt2', 'lt500')), 'red');
  assert.equal(recommend('start', a('idea', 'lt2', 'gt10000', 'external')), 'project');
  assert.equal(recommend('start', a('idea', 'gt5', 'gt10000')), 'monthly');
  assert.equal(recommend('start', a('idea', 'gt5', 'unknown')), 'consult');
});

test('kompanii: rating, and no proposal', () => {
  const a = (role, start_when, budget) => ({ role, start_when, budget });
  assert.equal(score('kompanii', a('propose', '1_3m', 'process')), 'green');
  assert.equal(score('kompanii', a('decide', 'later', 'approved')), 'yellow');
  assert.equal(score('kompanii', a('research', 'later', 'none')), 'red');
  assert.equal(recommend('kompanii', a('decide', '1m', 'approved')), null);
});

test('validation: unknown values, missing fields, bad email', () => {
  assert.deepEqual(cleanAnswers('rastezh', { ...LP2, blocker: 'x' }).missing, ['blocker']);
  assert.ok(cleanContact('kompanii', { name: 'A', work_email: 'a@b' }).errors.work_email);
  assert.ok(cleanContact('start', {}).errors.name);
  assert.deepEqual(Object.keys(cleanContact('kompanii', { name: 'A', work_email: 'a@firma.bg' }).errors), ['company', 'job_title']);
});

test('stores a lead locally and hides the rating word', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lp-'));
  const res = await leadHandler(post(lead({ utm: { utm_content: '2a', evil: 'x' }, score: 'red' })), { LEADS_DIR: dir });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body, { ok: true, screen: 'call', proposal: 'monthly' });
  const row = JSON.parse((await readFile(join(dir, 'staging-landing-leads.jsonl'), 'utf8')).trim());
  assert.equal(row.score, 'green');
  assert.equal(row.recommendation, 'monthly');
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
  assert.equal(body.relay.fields['Кое спира растежа най-много?'], 'Всичко зависи от мен');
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
