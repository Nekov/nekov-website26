// Home page, ten sections (brief §4). Copy comes from the content files; claims that are not yet
// confirmed go through facts.mjs.
import { programSoon } from './program-soon.mjs';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from '../layout.mjs';
import { factState, pick } from '../content/facts.mjs';
import { contact } from './contact.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Wraps a claim that is not confirmed yet. `html` must already be escaped. */
export const mark = (c, key, html) => (factState(key) === 'marked'
  ? `<span class="unconfirmed" data-fact="${key}">${html}<sup>${c.lang === 'en' ? 'unconfirmed' : 'непотвърдено'}</sup></span>`
  : html);

// Names are decorative proof, never links. A name renders as text until its logo file exists.
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const logo = (dir, name) => {
  const file = slug(name);
  const ext = file && ['svg', 'png', 'webp'].find((e) => existsSync(join(ROOT, 'images', dir, `${file}.${e}`)));
  return ext ? `<img src="/images/${dir}/${file}.${ext}" alt="${esc(name)}" height="28" loading="lazy">` : esc(name);
};

const statList = (items, cls = 'stats') => `<dl class="${cls}">${items.map(([n, label, wrap = (x) => x]) => `<div><dt data-n>${esc(n)}</dt><dd>${wrap(esc(label))}</dd></div>`).join('')}</dl>`;
const rule = '<span class="rule" data-ln aria-hidden="true"></span>';

export const heroFigures = (c) => {
  const h = c.hero;
  return h.figures.map(([n, l], i) => (i === 3
    ? pick('unistart', [n, mark(c, 'unistart', esc(l))], [h.unistartFallback[0], esc(h.unistartFallback[1])])
    : [n, esc(l)]));
};

function hero(c, img) {
  const h = c.hero;
  const figures = heroFigures(c);
  const availability = c.availability.hero ? `${esc(c.availability.hero)} ` : '';
  return `<section class="band--forest on-green" id="top">
  <div class="wrap hero__grid">
    <div class="hero__text">
      <h1>${h.h1.map((line) => `<span class="hl"><span>${esc(line.trim())}</span></span>`).join(' ')}</h1>
      <p class="hero__lead">${esc(h.lead)}</p>
      <div class="hero__actions">
        <a class="btn btn--sand bt" href="#contact">${esc(h.primary)}</a>
        <a class="btn btn--line bt" href="#results">${esc(h.secondary)}</a>
      </div>
      <p class="hero__note">${availability}${esc(h.note)}</p>
    </div>
    <div class="hero-shot">${img('nekov-workshop', { alt: h.imgAlt, sizes: '(max-width: 860px) 100vw, 520px', eager: true, cls: '' })}</div>
  </div>
  <div class="figures"><div class="wrap"><dl>${figures.map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${l}</dd></div>`).join('')}</dl></div></div>
</section>`;
}

export const press = (c) => `<section class="press band--light" aria-labelledby="press-h">
  <div class="wrap">
    <h2 id="press-h">${esc(c.press.title)}</h2>
    <ul class="names">${c.press.names.map((n) => `<li>${logo('media', n)}</li>`).join('')}</ul>
  </div>
</section>`;

function about(c, img) {
  const a = c.about;
  return `<section class="band band--ivory" id="about" aria-labelledby="about-h">
  <div class="wrap about">
    ${img('nikolay-about', { alt: a.imgAlt, sizes: '(max-width: 860px) 100vw, 430px', cls: '' })}
    <div class="about__text" data-st>
      <h2 id="about-h">${esc(a.h2)}</h2>
      <p class="about__lead">${esc(a.lead)}</p>
      <ul class="roles">${a.roles.map(([h, x]) => `<li><h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join('')}</ul>
      <p class="awards">${esc(a.awards)}</p>
      <p><a class="more" href="${c.base}/about/">${esc(a.more)} →</a></p>
    </div>
  </div>
</section>`;
}

export function results(c, img, mine) {
  const r = c.results, k = r.karavani, f = r.fixed;
  // "My role" lines exist on /about/ only; an empty one is left out.
  const my = (key) => (mine?.roles[key] ? `<p class="my-role"><strong>${esc(mine.label)}:</strong> ${esc(mine.roles[key])}</p>` : '');
  const growth = pick('karavaniGrowth', [[k.growth[0], k.growth[1], (x) => mark(c, 'karavaniGrowth', x)]], []);
  const fixed = pick('fixedNet', `<article class="boxed" data-rv>
      <div class="case-text"><h3>${mark(c, 'fixedNet', esc(f.name))}</h3><p>${esc(f.text)}</p>${my('fixed')}</div>
      ${statList(f.stats, 'stats stats--2')}
    </article>`, '');
  const clients = r.clients.map((n) => {
    if (!r.unconfirmedClients.includes(n)) return `<li>${esc(n)}</li>`;
    return pick('brands', `<li>${mark(c, 'brands', esc(n))}</li>`, '');
  }).join('');
  const project = (key, p, cls = '') => `<article>
        ${img(key, { alt: p.alt, sizes: '(max-width: 860px) 100vw, 520px', cls })}
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.text)}</p>
        ${my(key.split('-')[0])}
      </article>`;
  return `<span id="cases" class="anchor"></span>
<section class="band band--light" id="results" aria-labelledby="results-h">
  <div class="wrap stack results">
    <h2 id="results-h" data-rv>${esc(r.h2)}</h2>
    <article class="lead-case" data-st>
      ${img('karavani-stage', { alt: k.alt, sizes: '(max-width: 860px) 100vw, 520px', cls: '' })}
      <div class="case-text">
        <h3>${esc(k.name)}</h3>
        <p>${esc(k.text)}</p>
        ${my('karavani')}
        ${statList([...growth, ...k.stats])}
      </div>
    </article>
    ${fixed}
    <div class="projects" data-st>
      ${project('utopia-forest', r.utopia)}
      ${project('jaya-website', r.jaya, 'top')}
    </div>
    <div class="clients" data-rv>
      <h3>${esc(r.clientsTitle)}</h3>
      <ul class="names">${clients}</ul>
    </div>
  </div>
</section>`;
}

export function voices(c, img) {
  const v = c.voices, l = v.lead;
  const role = (q) => (q.fact ? pick(q.fact, mark(c, q.fact, esc(q.role)), esc(q.fallbackRole)) : esc(q.role));
  const open = c.lang === 'en' ? '“' : '„', close = c.lang === 'en' ? '”' : '“';
  return `<span id="reviews" class="anchor"></span>
<section class="band band--forest on-green" id="voices" aria-label="${c.lang === 'en' ? 'What clients say' : 'Отзиви'}">
  <div class="wrap stack voices">
    <figure class="voice-lead" data-st>
      ${img('alexandra-algafari', { alt: l.alt, sizes: '220px', cls: '' })}
      <div><blockquote>${open}${esc(l.q)}${close}</blockquote><figcaption><strong>${esc(l.who)}</strong>, ${esc(l.role)}</figcaption></div>
    </figure>
    <div class="voice-pair" data-st>
      ${v.others.map((q) => `<figure><blockquote>${open}${esc(q.q)}${close}</blockquote><figcaption>${img(q.photo, { alt: q.who, sizes: '72px', cls: '' })}<span><strong>${esc(q.who)}</strong>${role(q)}</span></figcaption></figure>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

const when = (c) => `<section class="band band--ivory" id="when" aria-labelledby="when-h">
  <div class="wrap stack">
    <h2 id="when-h" data-rv>${esc(c.when.h2)}</h2>
    <ul class="ruled" data-st>${c.when.items.map(([h, x]) => `<li>${rule}<h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join('')}</ul>
  </div>
</section>`;

function ways(c) {
  const w = c.ways, t = c.contact.topics;
  const format = (f, { href, topic, btn, main = false, term = f.term }) => `<article class="format${main ? ' format--main on-green' : ''}">
        <h3>${esc(f.name)}</h3>
        <p>${esc(f.text)}</p>
        ${term ? `<p class="format__term">${esc(term)}</p>` : ''}
        <a class="btn ${btn} bt" href="${href}"${topic ? ` data-topic="${esc(topic)}"` : ''}>${esc(f.cta)}</a>
      </article>`;
  return `<span id="services" class="anchor"></span><span id="models" class="anchor"></span><span id="process" class="anchor"></span>
<section class="band band--light" id="ways" aria-labelledby="ways-h">
  <div class="wrap stack">
    <h2 id="ways-h" data-rv>${esc(w.h2)}</h2>
    <ol class="ruled ruled--4" data-st>${w.steps.map(([h, x]) => `<li>${rule}<h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
    <h3 class="formats-title" data-rv>${esc(w.formatsTitle)}</h3>
    <div class="formats" data-st>
      ${format(w.partner, { href: '#contact', topic: t.partner, btn: 'btn--sand', main: true, term: c.availability.card })}
      ${format(w.project, { href: '#contact', topic: t.project, btn: 'btn--line' })}
      ${format(w.diagnosis, { href: `${c.base}/services/#session`, btn: 'btn--line' })}
    </div>
    <p><a class="more" href="${c.base}/services/">${esc(w.more)} →</a></p>
  </div>
</section>`;
}

function mentoring(c, img) {
  const m = c.mentoring;
  const photos = ['nekov-lecture', 'nekov-microphone', 'nekov-speaking-4'];
  const text = (name, x) => {
    if (name === '9 Academy') return pick('academyAlumni', mark(c, 'academyAlumni', esc(x)), esc(m.academyFallback));
    if (x.includes('UniStart')) return pick('unistart', mark(c, 'unistart', esc(x)), esc(m.clubFallback));
    return esc(x);
  };
  return `<section class="band band--sand" id="mentoring" aria-labelledby="mentoring-h">
  <div class="wrap stack mentoring">
    <div class="intro">
      <h2 id="mentoring-h" data-rv>${esc(m.h2)}</h2>
      <p data-rv>${esc(m.intro)}</p>
    </div>
    <div class="gallery" data-st>${photos.map((p, i) => img(p, { alt: m.alts[i], sizes: '(max-width: 860px) 100vw, 420px', cls: '' })).join('')}</div>
    <div class="programmes" data-st>
      ${m.programmes.map(([name, role, x]) => `<article><details class="prog" open><summary><span><h3>${esc(name)}</h3><span class="role">${esc(role)}</span></span></summary><p>${text(name, x)}</p></details></article>`).join('\n      ')}
    </div>
    <p><a class="more" href="${c.base}/trainings/">${esc(m.more)} →</a></p>
  </div>
</section>`;
}

/** Plain-text answers, also used for structured data. */
export const faqItems = (c) => c.faq.items.map(([q, a], i) => [q, i === 0 ? pick('banking', a, c.faq.industryFallback) : a]);

const faq = (c) => `<section class="band band--light" id="faq" aria-labelledby="faq-h">
  <div class="wrap faq">
    <h2 id="faq-h" data-rv>${esc(c.faq.h2)}</h2>
${faqItems(c).map(([q, a], i) => `    <details><summary>${esc(q)}</summary><p>${i === 0 ? mark(c, 'banking', esc(a)) : esc(a)}</p></details>`).join('\n')}
  </div>
</section>`;

export function home(c, img) {
  return [hero(c, img), press(c), about(c, img), results(c, img), voices(c, img), when(c), ways(c), programSoon(c), mentoring(c, img), faq(c), contact(c, `${c.base}/`)].join('\n');
}
