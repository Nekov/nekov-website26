// One template for /rastezh, /start and /kompanii. All text is in the HTML; /js/landing/client.js
// only switches the form steps and sends the enquiry.
import { esc } from '../layout.mjs';
import { bg } from '../content/bg.mjs';
import { FIELDS, FORMS, TEXT_MAX } from '../../lib/leads/config.js';
import { isProduction } from '../../lib/env.js';
import { APPROVED, PAGES } from '../landing/content.mjs';

const EMAIL = 'hello@nekov.com';
const LINKEDIN = 'https://www.linkedin.com/in/nekov/';
const ext = 'target="_blank" rel="noopener"';

// Unapproved material: hidden in production, shown with a tag on previews so it can be reviewed.
const visible = (key) => !key || APPROVED[key] || !isProduction();
const draft = (key) => (key && !APPROVED[key] ? '<span class="lp-draft">Чернова, чака одобрение</span>' : '');

const section = (title, inner, { id = '', cls = '' } = {}) => `<section class="lp-sec reveal ${cls}"${id ? ` id="${id}"` : ''}><div class="lp-wrap">${title ? `<h2>${esc(title)}</h2>` : ''}${inner}</div></section>`;
const ctaButton = (text, position) => `<p class="lp-cta"><a class="btn btn--brass" href="#forma" data-cta="${position}">${esc(text)}</a></p>`;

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
      <button type="submit" class="btn btn--brass lp-send" data-sending="${esc(u.sending)}" data-retry="${esc(u.retry)}">${esc(u.send)}</button>
      <p class="lp-note">${esc(u.underSend)}</p>`;
  } else if (s.text) {
    inner = `<fieldset class="lp-q"><legend><label for="f-${s.key}">${esc(s.title)} (${esc(u.optional)})</label></legend><textarea id="f-${s.key}" name="${s.key}" rows="4" maxlength="${TEXT_MAX}"></textarea></fieldset>
      <button type="button" class="btn btn--brass" data-next data-skip="${esc(u.skip)}" data-go="${esc(u.next)}">${esc(u.skip)}</button>`;
  } else {
    inner = s.questions.map(radios).join('') + `<button type="button" class="btn btn--brass lp-continue" data-next hidden>${esc(u.next)}</button>`;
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
      <p data-screen="call" hidden><a class="btn btn--brass" data-book href="https://calendly.com/nekov/nekov-s-week" ${ext}>${esc(t.book)}</a></p>
    </div>`;
}

function form(page, content) {
  const u = content.ui;
  return `<section class="lp-sec lp-final" id="forma">
  <div class="lp-wrap">
    <p class="lp-badge">${esc(content.capacity.badge)}</p>
    <h2>${esc(content.final.title)}</h2>
    ${content.final.text ? `<p class="lp-final__text">${esc(content.final.text)}</p>` : ''}
    <form class="lp-form" novalidate data-page="${page}" hidden>
      <div class="lp-progress"><button type="button" class="lp-back" data-back hidden>← ${esc(u.back)}</button><p data-count></p><div class="lp-bar"><i></i></div></div>
      ${FORMS[page].steps.map((s) => step(page, s, content)).join('\n      ')}
    </form>
    ${thanks(content)}
    <noscript><p class="lp-noscript">${esc(u.noscript)} <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></noscript>
  </div>
</section>`;
}

function proof(content, img) {
  const p = content.proof;
  const c = p.case && visible(p.case.approval) ? p.case : null;
  const q = p.quote;
  const media = c?.image ? img(c.image.name, { alt: c.image.alt, sizes: '(min-width: 700px) 480px, 100vw', cls: 'lp-shot' }) : '';
  const caseHtml = c ? `<article class="lp-card">${draft(c.approval)}<h3>${esc(c.name)}</h3>${c.role ? `<p class="lp-role">${esc(c.role)}</p>` : ''}${media}${c.text ? `<p>${esc(c.text)}</p>` : ''}<ul class="lp-results">${c.results.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></article>` : '';
  const facts = p.facts ? `<p class="lp-facts">${esc(p.facts)}</p>` : '';
  return section(p.title, `${facts}<div class="lp-proofgrid">${caseHtml}<figure class="lp-card lp-quote"><blockquote>„${esc(q.q)}“</blockquote><figcaption>${q.photo ? img(q.photo, { alt: q.who, sizes: '64px', cls: 'lp-face' }) : ''}<span><strong>${esc(q.who)}</strong><br>${esc(q.role)}</span></figcaption></figure></div>`, { id: 'dokazatelstvo' });
}

function guide(content, img) {
  const g = content.guide;
  const links = [['LinkedIn', LINKEDIN], ...bg.media.cards.map((m) => [m.title, m.href])];
  return section('', `<div class="lp-guide">${img('nikolay-smile', { alt: 'Николай Неков, усмихнат портрет', sizes: '(min-width: 700px) 360px, 100vw', cls: 'lp-guide__photo' })}<div><h2>${esc(g.title)}</h2><p class="lp-guide__text">${esc(g.text)}</p><p>${esc(g.who)}</p><p class="lp-links">${links.map(([t, h]) => `<a class="lp-link" href="${h}" ${ext}>${esc(t)}</a>`).join('')}</p></div></div>`);
}

function questions(content) {
  const items = visible(content.faq.approval) ? content.faq.items.filter(([, , key]) => visible(key)) : [];
  const notFor = content.notFor ? `<p class="lp-notfor">${esc(content.notFor)}</p>` : '';
  if (!items.length) return notFor ? section('', notFor) : '';
  const list = items.map(([q, a, key]) => `<details><summary>${esc(q)}</summary><p>${draft(key)}${esc(a)}</p></details>`).join('');
  return section(content.faq.title, `${draft(content.faq.approval)}${list}${notFor}`, { id: 'vaprosi' });
}

export function landing(page, img) {
  const c = PAGES[page];
  let photo;
  try { photo = img(c.photo.name, { alt: c.photo.alt, sizes: c.photo.sizes, eager: true, cls: `lp-photo ${c.photo.cls} lp-photo--${c.photo.name}` }); }
  catch { photo = img(c.photo.fallback, { alt: c.photo.alt, sizes: c.photo.sizes, eager: true, cls: `lp-photo ${c.photo.cls} lp-photo--${c.photo.fallback}` }); }
  const cards = c.familiar.cards.map(([s, e]) => `<article class="lp-situation"><h3>${esc(s)}</h3><p>${esc(e)}</p></article>`).join('');
  return `<header class="lp-top"><div class="lp-wrap"><span>Николай Неков</span><a href="#forma" data-cta="top">${esc(c.apply)}</a></div></header>
<section class="lp-hero">
  <div class="lp-wrap lp-hero__grid">
    <div>
      <p class="lp-label">${esc(c.label)}</p>
      <p class="lp-capacity">${esc(c.capacity.line)}</p>
      <h1>${esc(c.h1)}</h1>
      <p class="lp-sub">${esc(c.sub)}</p>
      ${firstQuestion(page)}
      ${c.underQuestion ? `<p class="lp-note">${esc(c.underQuestion)}</p>` : ''}
    </div>
    <div class="lp-hero__photo">${photo}</div>
  </div>
</section>
<div class="lp-answer"><div class="lp-wrap"><p>${esc(c.answer)}</p></div></div>
${section(c.familiar.title, `<div class="lp-situations">${cards}</div>${c.familiar.after ? `<p class="lp-after">${esc(c.familiar.after)}</p>` : ''}${ctaButton(c.apply, 'familiar')}`)}
${proof(c, img)}
${c.plan ? section(c.plan.title, `<p class="lp-plan">${esc(c.plan.text)}</p>`, { cls: 'lp-sand' }) : ''}
${section(c.steps.title, `<ol class="lp-steps">${c.steps.items.map(([t, d]) => `<li><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
  <p>${esc(c.steps.under)}</p>${c.steps.capacityLine ? `<p><strong>${esc(c.capacity.steps)}</strong></p>` : ''}${ctaButton(c.apply, 'steps')}`, { id: 'kak' })}
${guide(c, img)}
${questions(c)}
${form(page, c)}
<footer class="lp-foot"><div class="lp-wrap">
  <a href="/">nekov.com</a>
  <a href="/privacy/">Поверителност</a>
  <!--cookies-->
  <a href="mailto:${EMAIL}">${EMAIL}</a>
</div></footer>
<div class="lp-sticky" hidden><a class="btn btn--brass" href="#forma" data-cta="sticky">${esc(c.capacity.sticky)}</a></div>
<script type="module" src="/js/landing/client.js"></script>`;
}

/** Person + Service, only facts visible on the page. A price only where the page shows one. */
export function landingLd(page, site) {
  const c = PAGES[page];
  const priced = c.priced;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Person', '@id': `${site}/#person`, name: 'Николай Неков', url: `${site}/`, sameAs: [LINKEDIN] },
      {
        '@type': 'Service', name: c.meta.title.replace(/, Николай Неков$/, ''), description: c.meta.description, url: `${site}/${page}/`, provider: { '@id': `${site}/#person` },
        ...(priced ? { offers: { '@type': 'Offer', name: 'Еднократна консултация', price: '360', priceCurrency: 'EUR' } } : {}),
      },
    ],
  };
}
