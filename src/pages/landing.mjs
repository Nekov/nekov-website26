// One template for /rastezh, /start and /kompanii. All text is in the HTML; /js/landing/client.js
// only switches the form steps and sends the enquiry.
import { esc } from '../layout.mjs';
import { FIELDS, FORMS, TEXT_MAX } from '../../lib/leads/config.js';
import { FLAGS, PAGES, PROOF_STRIP } from '../landing/content.mjs';

const EMAIL = 'hello@nekov.com';
const LINKEDIN = 'https://www.linkedin.com/in/nekov/';
const ext = 'target="_blank" rel="noopener"';

const section = (id, title, inner, cls = '') => `<section class="lp-sec reveal ${cls}"${id ? ` id="${id}"` : ''}><div class="lp-wrap"><h2>${esc(title)}</h2>${inner}</div></section>`;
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

function field(key) {
  const f = FIELDS[key];
  return `<div class="lp-field"><label for="f-${key}">${esc(f.label)}</label><input id="f-${key}" name="${key}" type="${f.type}" autocomplete="${f.autocomplete}" maxlength="200"${f.required ? ' required' : ''} aria-describedby="e-${key}"><p class="lp-error" id="e-${key}" hidden></p></div>`;
}

function step(page, s, content) {
  const u = content.you;
  let inner;
  if (s.contact) {
    inner = `${FORMS[page].fields.map(field).join('')}
      <p class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
      <div class="lp-check"><label><input type="checkbox" name="consentPrivacy" aria-describedby="e-consentPrivacy"><span>${esc(u.consent)} <a href="/privacy/" ${ext}>${esc(u.consentLink)}</a></span></label><p class="lp-error" id="e-consentPrivacy" hidden></p></div>
      <div class="lp-check"><label><input type="checkbox" name="consentMarketing"><span>${esc(u.news)}</span></label></div>
      <div class="lp-fail" role="alert" hidden><p>${esc(u.fail)} <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></div>
      <button type="submit" class="btn btn--brass lp-send" data-sending="${esc(u.sending)}" data-retry="${esc(u.retry)}">${esc(u.send)}</button>
      <p class="lp-note">${esc(content.sendNote)}</p>`;
  } else if (s.text) {
    inner = `<fieldset class="lp-q"><legend><label for="f-${s.key}">${esc(s.title)}</label></legend><textarea id="f-${s.key}" name="${s.key}" rows="4" maxlength="${TEXT_MAX}"></textarea></fieldset>
      <button type="button" class="btn btn--brass" data-next data-skip="${esc(u.skip)}" data-go="${esc(u.next)}">${esc(u.skip)}</button>`;
  } else {
    inner = s.questions.map(radios).join('') + `<button type="button" class="btn btn--brass lp-continue" data-next hidden>${esc(u.next)}</button>`;
  }
  return `<div class="lp-step" data-step="${s.key}">${inner}</div>`;
}

function form(page, content) {
  const u = content.you;
  const thanks = content.thanks;
  const extra = {
    call: `<a class="btn btn--brass" data-book href="https://calendly.com/nekov/nekov-s-week" ${ext}>${esc(thanks.call.button)}</a>`,
    review: FLAGS.testUrl ? `<a class="btn btn--outline" href="${FLAGS.testUrl}" ${ext}>Тест за бизнеса</a>` : '',
    resource: FLAGS.freeResourceUrl ? `<a class="btn btn--outline" href="${FLAGS.freeResourceUrl}" ${ext}>Безплатен материал</a>` : '',
  };
  return `<section class="lp-sec lp-final" id="forma">
  <div class="lp-wrap">
    <h2>${esc(content.final)}</h2>
    <form class="lp-form" novalidate data-page="${page}" hidden>
      <div class="lp-progress"><button type="button" class="lp-back" data-back hidden>← ${esc(u.back)}</button><p data-count></p><div class="lp-bar"><i></i></div></div>
      ${FORMS[page].steps.map((s) => step(page, s, content)).join('\n      ')}
    </form>
    ${Object.entries(thanks).map(([key, t]) => `<div class="lp-thanks" data-screen="${key}" tabindex="-1" hidden><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>${extra[key]}</div>`).join('\n    ')}
    <noscript><p class="lp-noscript">${esc(u.noscript)} <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></noscript>
  </div>
</section>`;
}

function proof(content, img) {
  const p = content.proof;
  const c = p.case;
  const q = p.quote;
  const caseHtml = c ? `<article class="lp-card"><h3>${esc(c.name)}</h3>${c.role ? `<p class="lp-role">${esc(c.role)}</p>` : ''}<p>${esc(c.text)}</p><ul class="lp-results">${c.results.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></article>` : '';
  return section('dokazatelstvo', p.title, `<div class="lp-proofgrid">${caseHtml}<figure class="lp-card lp-quote"><blockquote>„${esc(q.q)}“</blockquote><figcaption>${q.photo ? img(q.photo, { alt: q.who, sizes: '64px', cls: 'lp-face' }) : ''}<span><strong>${esc(q.who)}</strong><br>${esc(q.role)}</span></figcaption></figure></div>`);
}

export function landing(page, img) {
  const c = PAGES[page];
  const photo = img('nikolay-hero', { alt: 'Николай Неков', sizes: '(min-width: 900px) 420px, 100vw', eager: true, cls: 'lp-photo' });
  return `<header class="lp-top"><div class="lp-wrap">${img('nikolay-about', { alt: '', sizes: '40px', eager: true, cls: 'lp-avatar' })}<span>Николай Неков</span></div></header>
<section class="lp-hero">
  <div class="lp-wrap lp-hero__grid">
    <div>
      <h1>${esc(c.h1)}</h1>
      <p class="lp-sub">${esc(c.sub)}</p>
      ${firstQuestion(page)}
    </div>
    <div class="lp-hero__photo">${photo}</div>
  </div>
</section>
<div class="lp-strip"><div class="lp-wrap"><ul>${PROOF_STRIP.facts.map((f) => `<li><strong>${esc(f)}</strong></li>`).join('')}${PROOF_STRIP.media.map((m) => `<li><a href="${m.href}" ${ext}>${esc(m.title)}</a></li>`).join('')}</ul></div></div>
<div class="lp-answer"><div class="lp-wrap"><p>${esc(c.answer)}</p></div></div>
${section('', c.familiar.title, `<ul class="lp-lines">${c.familiar.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>${ctaButton(c.cta, 'familiar')}`)}
${proof(c, img)}
${section('', c.guide.title, `<div class="lp-guide">${img('nikolay-about', { alt: 'Николай Неков', sizes: '(min-width: 900px) 280px, 60vw', cls: 'lp-guide__photo' })}<div><p>${esc(c.guide.text)}</p><p><a class="lp-link" href="${LINKEDIN}" ${ext}>LinkedIn</a></p></div></div>`)}
${section('', c.steps.title, `<ol class="lp-steps">${c.steps.items.map(([t, d]) => `<li><strong>${esc(t)}:</strong> ${esc(d)}</li>`).join('')}</ol>`)}
${section('paketi', c.packages.title, `<p>${esc(c.packages.lead)}</p>
  <div class="lp-packages">${c.packages.items.map((p) => `<article class="lp-card${p.highlight ? ' lp-card--on' : ''}"><h3>${esc(p.name)}</h3><p>${esc(p.when)}</p>${p.price ? `<p class="lp-price">${esc(p.price)}</p>` : ''}</article>`).join('')}</div>
  ${FLAGS.freeIntroCall && page !== 'kompanii' ? '<p>Първо 20 минути безплатно: проверяваме дали мога да помогна. Ако не мога, ще ти го кажа.</p>' : ''}
  <p><a class="lp-link" href="#forma" data-cta="packages">${esc(c.packages.unsure)}</a></p>`)}
${c.notFor ? section('', c.notFor.title, `<p>${esc(c.notFor.text)}</p>`, 'lp-notfor') : ''}
${section('vaprosi', c.faq.title, c.faq.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(''))}
${form(page, c)}
<footer class="lp-foot"><div class="lp-wrap">
  <a href="/">nekov.com</a>
  <a href="/privacy/">Поверителност</a>
  <!--cookies-->
  <a href="mailto:${EMAIL}">${EMAIL}</a>
</div></footer>
<div class="lp-sticky" hidden><a class="btn btn--brass" href="#forma" data-cta="sticky">${esc(c.cta)}</a></div>
<script type="module" src="/js/landing/client.js"></script>`;
}

/** Person + Service, only facts visible on the page. A price only where the page shows one. */
export function landingLd(page, site) {
  const c = PAGES[page];
  const priced = c.packages.items[0].price !== '';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Person', '@id': `${site}/#person`, name: 'Николай Неков', url: `${site}/`, sameAs: [LINKEDIN] },
      {
        '@type': 'Service', name: c.meta.title.replace(/, Николай Неков$/, ''), description: c.meta.description, url: `${site}/${page}/`, provider: { '@id': `${site}/#person` },
        ...(priced ? { offers: { '@type': 'Offer', name: c.packages.items[0].name, price: '360', priceCurrency: 'EUR' } } : {}),
      },
    ],
  };
}
