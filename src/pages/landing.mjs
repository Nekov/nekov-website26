// One template for /rastezh, /start and /kompanii. All text is in the HTML; /js/landing/client.js
// only switches the form steps and sends the enquiry.
import { esc } from '../layout.mjs';
import { FIELDS, FORMS, TEXT_MAX } from '../../lib/leads/config.js';
import { isProduction } from '../../lib/env.js';
import { APPROVED, PAGES, PRESS } from '../landing/content.mjs';

const EMAIL = 'nikolay@nekov.com';
const LINKEDIN = 'https://www.linkedin.com/in/nekov/';
const ext = 'target="_blank" rel="noopener"';

// Unapproved material: hidden in production, shown with a tag on previews so it can be reviewed.
const visible = (key) => !key || APPROVED[key] || !isProduction();
const draft = (key) => (key && !APPROVED[key] ? '<span class="lp-draft">Чернова, чака одобрение</span>' : '');

// Colours follow the homepage: green opening, testimonial and form; one sand section for the person.
const section = (title, inner, { id = '', cls = '' } = {}) => `<section class="lp-sec ${cls}"${id ? ` id="${id}"` : ''}><div class="lp-wrap">${title ? `<h2 data-rv>${esc(title)}</h2>` : ''}${inner}</div></section>`;
const ctaButton = (text, position) => `<p class="lp-cta" data-rv><a class="btn lp-btn" href="#forma" data-cta="${position}">${esc(text)}</a></p>`;
const pos = (html, p) => html.replace('<img ', `<img style="object-position:${p}" `);

/** The first question, on the first screen. Tapping an answer fills it in and jumps to the form. */
function firstQuestion(page) {
  const q = FORMS[page].steps[0].questions[0];
  return `<div class="lp-first" id="first">
    <p class="lp-first__q" id="first-q">${esc(q.title)}</p>
    <ul class="lp-options" aria-labelledby="first-q">${q.options.map((o) => `<li><a class="lp-option" href="#forma" data-pick="${o.v}">${esc(o.label)}</a></li>`).join('')}</ul>
  </div>`;
}

const radios = (q) => `<fieldset class="lp-q"><legend>${esc(q.title)}</legend><div class="lp-options">${q.options.map((o) => `<label class="lp-option"><input type="radio" name="${q.key}" value="${o.v}"><span>${esc(o.label)}</span></label>`).join('')}</div></fieldset>`;

function field(page, key, ui) {
  const f = FIELDS[key];
  const required = FORMS[page].required.includes(key);
  return `<div class="lp-field"><label for="f-${key}">${esc(f.label)}${required ? '' : ` (${esc(ui.optional)})`}</label><input id="f-${key}" name="${key}" type="${f.type}" autocomplete="${f.autocomplete}" maxlength="200"${required ? ' required' : ''} aria-describedby="e-${key}"><p class="lp-error" id="e-${key}" hidden></p></div>`;
}

function step(page, s, content) {
  const u = content.ui;
  let inner;
  if (s.contact) {
    inner = `<p class="lp-q__title">${esc(s.title)}</p>
      ${FORMS[page].fields.map((k) => field(page, k, u)).join('')}
      <p class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
      <div class="lp-check"><label><input type="checkbox" name="consentPrivacy" aria-describedby="e-consentPrivacy"><span>${esc(u.consent)} <a href="/privacy/" ${ext}>${esc(u.consentLink)}</a></span></label><p class="lp-error" id="e-consentPrivacy" hidden></p></div>
      <div class="lp-check"><label><input type="checkbox" name="consentMarketing"><span>${esc(u.news)}</span></label></div>
      <div class="lp-fail" role="alert" hidden><p>${esc(u.fail)} <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></div>
      <button type="submit" class="btn lp-btn lp-send" data-sending="${esc(u.sending)}" data-retry="${esc(u.retry)}">${esc(u.send)}</button>
      <p class="lp-note">${esc(u.underSend)}</p>`;
  } else if (s.text) {
    inner = `<fieldset class="lp-q"><legend><label for="f-${s.key}">${esc(s.title)} (${esc(u.optional)})</label></legend><textarea id="f-${s.key}" name="${s.key}" rows="4" maxlength="${TEXT_MAX}"></textarea></fieldset>
      <button type="button" class="btn lp-btn" data-next data-skip="${esc(u.skip)}" data-go="${esc(u.next)}">${esc(u.skip)}</button>`;
  } else {
    inner = s.questions.map(radios).join('') + `<button type="button" class="btn lp-btn lp-continue" data-next hidden>${esc(u.next)}</button>`;
  }
  return `<div class="lp-step" data-step="${s.key}">${inner}</div>`;
}

function thanks(content) {
  const t = content.thanks;
  const proposals = Object.entries(t.proposals).map(([key, [name, why]]) => `<div data-proposal="${key}" hidden><p>${esc(t.lead)}</p><p class="lp-proposal">${esc(name)}</p><p>${esc(why)}</p></div>`).join('');
  return `<div class="lp-thanks" tabindex="-1" hidden>
      <h3>${esc(t.title)}</h3>
      ${proposals}
      <p>${esc(t.after)}</p>
      <p data-screen="call" hidden><a class="btn lp-btn" data-book href="https://calendly.com/nekov/nekov-s-week" ${ext}>${esc(t.book)}</a></p>
    </div>`;
}

function form(page, content) {
  const u = content.ui;
  return `<section class="lp-sec lp-final lp-green" id="forma">
  <div class="lp-wrap lp-final__grid">
    <div class="lp-final__intro">
    <p class="lp-badge">${esc(content.capacity.badge)}</p>
    <h2>${esc(content.final.title)}</h2>
    ${content.final.text ? `<p class="lp-final__text">${esc(content.final.text)}</p>` : ''}
    <p><a class="lp-mail" href="mailto:${EMAIL}">${EMAIL}</a></p>
    </div>
    <div class="lp-final__form">
    <form class="lp-form" novalidate data-page="${page}" hidden>
      <div class="lp-progress"><button type="button" class="lp-back" data-back hidden>← ${esc(u.back)}</button><p data-count></p><div class="lp-bar"><i></i></div></div>
      ${FORMS[page].steps.map((s) => step(page, s, content)).join('\n      ')}
    </form>
    ${thanks(content)}
    <noscript><p class="lp-noscript">${esc(u.noscript)} <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></noscript>
    </div>
  </div>
</section>`;
}

function caseCard(c, img) {
  const results = c.results.filter(([, , key]) => visible(key));
  const media = c.image ? `<div class="lp-case__media${c.image.full ? ' lp-case__media--full' : ''}">${pos(img(c.image.name, { alt: c.image.alt, sizes: '(min-width: 900px) 560px, 100vw', cls: 'lp-shot' }), c.image.pos)}</div>` : '';
  const figures = results.length ? `<ul class="lp-figures">${results.map(([n, l, key]) => `<li>${draft(key)}<strong data-n>${esc(n)}</strong><span>${esc(l)}</span></li>`).join('')}</ul>` : '';
  return `<article class="lp-case${media ? '' : ' lp-case--box'}">${media}<div>${draft(c.approval)}<h3>${esc(c.name)}</h3><p>${esc(c.text)}</p>${figures}</div></article>`;
}

function proof(content, img) {
  const p = content.proof;
  const cases = p.cases.filter((c) => visible(c.approval));
  const clients = p.clients && visible(p.clients.approval) ? `<div class="lp-names" data-rv><h3>${esc(p.clients.title)}</h3><ul>${p.clients.names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>${draft(p.clients.approval)}</div>` : '';
  const two = cases.length === 2 && cases.every((c) => c.image);
  return section(p.title, `<div class="lp-cases${two ? ' lp-cases--two' : ''}" data-st>${cases.map((c) => caseCard(c, img)).join('')}</div>${clients}`, { id: 'dokazatelstvo', cls: 'lp-light' });
}

function voice(content, img) {
  const q = content.proof.quote;
  const role = visible(q.approval) ? q.role : q.fallback;
  return section('', `<h2 class="sr">Отзив</h2><figure class="lp-quote" data-st>${q.photo ? img(q.photo, { alt: q.who, sizes: '220px', cls: 'lp-face' }) : ''}<div><blockquote>„${esc(q.q)}“</blockquote><figcaption><strong>${esc(q.who)}</strong>, ${esc(role)} ${visible(q.approval) ? draft(q.approval) : ''}</figcaption></div></figure>`, { cls: 'lp-green' });
}

function steps(content) {
  const s = content.steps;
  const formats = s.formats ? `<h3 class="lp-formats__title" data-rv>${esc(s.formatsTitle)}</h3><ul class="lp-formats" data-st>${s.formats.map(([n, x, m]) => `<li><h4>${esc(n)}</h4><p>${esc(x)}</p><p class="lp-formats__meta">${esc(m)}</p></li>`).join('')}</ul>` : '';
  return section(s.title, `<ol class="lp-steps lp-steps--${s.items.length}" data-st>${s.items.map(([t, d], n) => `<li><span class="lp-line" data-ln aria-hidden="true"></span><h3>${n + 1}. ${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
  ${formats}${s.under ? `<p class="lp-under" data-rv>${esc(s.under)}</p>` : ''}${ctaButton(content.apply, 'steps')}`, { id: 'kak', cls: 'lp-light' });
}

function guide(content, img) {
  const g = content.guide;
  return section('', `<div class="lp-guide">${pos(img(g.photo.name, { alt: g.photo.alt, sizes: '(min-width: 900px) 440px, 100vw', cls: 'lp-guide__photo' }), g.photo.pos).replace('<img ', '<img data-rv ')}<div data-st><h2>${esc(g.title)}</h2><p class="lp-guide__text">${esc(g.text)}</p><p>${esc(g.who)}</p><p><a class="lp-link" href="${LINKEDIN}" ${ext}>LinkedIn</a></p></div></div>`, { cls: 'lp-sand' });
}

const faqItems = (content) => (visible(content.faq.approval) ? content.faq.items.filter(([, , key]) => visible(key)) : []);

function questions(content) {
  const items = faqItems(content);
  const notFor = content.notFor ? `<p class="lp-notfor" data-rv>${esc(content.notFor)}</p>` : '';
  if (!items.length) return notFor ? section('', notFor, { cls: 'lp-light' }) : '';
  const list = items.map(([q, a, key]) => `<details><summary>${esc(q)}</summary><p>${draft(key)}${esc(a)}</p></details>`).join('');
  return section(content.faq.title, `${draft(content.faq.approval)}${list}${notFor}`, { id: 'vaprosi', cls: 'lp-light lp-faq' });
}

export function landing(page, img) {
  const c = PAGES[page];
  let photo;
  const shot = (name) => pos(img(name, { alt: c.photo.alt, sizes: '(min-width: 900px) 500px, 100vw', eager: true, cls: 'lp-photo' }), c.photo.pos);
  try { photo = shot(c.photo.name); } catch { photo = shot(c.photo.fallback); }
  const cards = c.familiar.cards.map(([t, e]) => `<li><span class="lp-line" data-ln aria-hidden="true"></span><h3>${esc(t)}</h3><p>${esc(e)}</p></li>`).join('');
  return `<header class="lp-top"><div class="lp-wrap"><img src="/images/logo/logo-line-on-green.svg" alt="Николай Неков" width="207" height="40"><a class="lp-top__cta" href="#forma" data-cta="top">${esc(c.apply)}</a></div></header>
<section class="lp-hero lp-green">
  <div class="lp-wrap lp-hero__grid">
    <div>
      <p class="lp-label">${esc(c.label)}</p>
      <h1>${c.h1.map((l) => `<span class="hl"><span>${esc(l)}</span></span>`).join(' ')}</h1>
      <p class="lp-sub">${esc(c.sub)}</p>
      ${firstQuestion(page)}
      <p class="lp-capacity">${esc(c.capacity.line)}</p>
    </div>
    <div class="lp-hero__photo hero-shot">${photo}</div>
  </div>
</section>
<section class="lp-press"><div class="lp-wrap"><h2>${esc(PRESS.title)}</h2><ul>${PRESS.names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div></section>
${section(c.familiar.title, `<ul class="lp-situations lp-situations--${c.familiar.cards.length}" data-st>${cards}</ul>${c.familiar.after ? `<p class="lp-after" data-rv>${esc(c.familiar.after)}</p>` : ''}${ctaButton(c.apply, 'familiar')}`)}
${proof(c, img)}
${voice(c, img)}
${steps(c)}
${guide(c, img)}
${questions(c)}
${form(page, c)}
<footer class="lp-foot lp-green"><div class="lp-wrap">
  <a href="/">nekov.com</a>
  <a href="/privacy/">Поверителност</a>
  <a href="/terms/">Общи условия</a>
  <!--cookies-->
  <a href="mailto:${EMAIL}">${EMAIL}</a>
</div></footer>
<div class="lp-sticky" hidden><a class="btn lp-btn" href="#forma" data-cta="sticky">${esc(c.capacity.sticky)}</a></div>
<script src="/js/motion.js" defer></script>
<script type="module" src="/js/landing/client.js"></script>`;
}

/** Person + Service, only facts visible on the page. A price only where the page shows one. */
export function landingLd(page, site) {
  const c = PAGES[page];
  const priced = c.priced;
  const faq = faqItems(c);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Person', '@id': `${site}/#person`, name: 'Николай Неков', jobTitle: 'Бизнес консултант', url: `${site}/`, sameAs: [LINKEDIN] },
      {
        '@type': 'Service', name: c.meta.title.replace(/, Николай Неков$/, ''), description: c.meta.description, url: `${site}/${page}/`, provider: { '@id': `${site}/#person` },
        ...(priced ? { offers: { '@type': 'Offer', name: 'Диагностика', price: '360', priceCurrency: 'EUR' } } : {}),
      },
      ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
    ],
  };
}
