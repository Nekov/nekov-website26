import test from 'node:test';
import assert from 'node:assert/strict';
import { about } from '../src/pages/about.mjs';
import { bg } from '../src/content/bg.mjs';
import { en } from '../src/content/en.mjs';

const img = () => '<img alt="">';

test('about page: one h1 and the sections in the agreed order', () => {
  for (const c of [bg, en]) {
    const html = about(c, img);
    assert.equal(html.match(/<h1[ >]/g).length, 1);
    const order = ['about-h1', 'press-h', 'id="principles"', 'id="results"', 'id="voices"', 'id="experience"', 'id="training"', 'id="causes"', 'id="appearances"', 'next-h']
      .map((mark) => html.indexOf(mark));
    assert.ok(order.every((at) => at >= 0), `${c.lang}: ${order}`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(!html.includes('my-role'), 'an empty role must not be shown');
  }
});

test('about page: the programme line is Bulgarian only', () => {
  assert.ok(about(bg, img).includes('#program-soon'));
  assert.ok(!about(en, img).includes('#program-soon'));
});
