import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleContact } from '../lib/contact.js';

const send = async (fields, ip) => {
  const sent = [];
  const res = await handleContact(new Request('http://localhost/api/contact/', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: new URLSearchParams(fields) }),
    { FORMSUBMIT_ALIAS: 'x', LEADS_DIR: `${process.env.TMPDIR || '/tmp'}/waitlist-test` },
    async (url, opts) => { sent.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ success: 'true' })); });
  return { res, sent };
};

test('early list: email and consent are enough, with its own subject', async () => {
  const { res, sent } = await send({ intent: 'waitlist', email: 'test@example.com', consent: 'on', consent_text: 'c' }, '10.0.0.1');
  assert.equal(res.status, 303);
  assert.equal(sent[0]._subject, '[STAGING] Business Growth Program: ранен списък');
  assert.ok(sent[0].submitted_at);
});

test('early list: nothing is sent without consent', async () => {
  const { res, sent } = await send({ intent: 'waitlist', email: 'test@example.com' }, '10.0.0.2');
  assert.equal(res.status, 400);
  assert.equal(sent.length, 0);
});
