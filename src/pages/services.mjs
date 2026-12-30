import { CALENDLY, esc, t } from '../layout.mjs';
import { contact } from './contact.mjs';
import { formTarget } from '../forms.mjs';

function pillarBlock(s, p, n, topic) {
  const L = s.labels;
  return `<section class="band band--ivory" id="${p.id}" aria-labelledby="${p.id}-h">
  <div class="wrap svc">
    <div>
      <span class="label">0${n + 1}</span>
      <h2 id="${p.id}-h">${esc(p.title)}</h2>
      <p class="price">${esc(s.onRequest)}</p>
      <a class="btn btn--forest bt" href="#contact" data-topic="${esc(topic)}">${esc(s.cta)}</a>
    </div>
    <dl class="svc__facts">
      <div><dt>${esc(L.who)}</dt><dd>${esc(p.who)}</dd></div>
      <div><dt>${esc(L.included)}</dt><dd><ul class="ticks">${p.included.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></dd></div>
      <div><dt>${esc(L.gets)}</dt><dd>${esc(p.gets)}</dd></div>
      ${p.timeline ? `<div><dt>${esc(L.timeline)}</dt><dd>${t(p.timeline)}</dd></div>` : ''}
      ${p.example ? `<div><dt>${esc(L.example)}</dt><dd>${esc(p.example)}</dd></div>` : ''}
    </dl>
  </div>
</section>`;
}

function models(c) {
  const m = c.models;
  const card = (x, main) => `<article class="format${main ? ' format--main on-green' : ''}">
        <h3>${esc(x.name)}</h3>
        <p>${esc(x.text)}</p>
        ${x.term ? `<p>${t(x.term)}</p>` : ''}
        <p class="format__term">${esc(m.onRequest)}</p>
        <a class="btn ${main ? 'btn--sand' : 'btn--forest'} bt" href="#contact" data-topic="${esc(main ? c.contact.topics.partner : c.contact.topics.project)}">${esc(x.cta)}</a>
      </article>`;
  return `<section class="band band--ivory" id="models" aria-labelledby="models-h">
  <div class="wrap">
    <p class="label">${esc(m.label)}</p>
    <h2 id="models-h">${esc(m.h2)}</h2>
    <div class="formats formats--2">
      ${card(m.project, false)}
      ${card(m.partner, true)}
    </div>
  </div>
</section>`;
}

function session(c, stripeConfigured) {
  const s = c.services.session, m = c.models.session, q = s.q;
  // After the intake, FormSubmit sends the visitor on to the Stripe Payment Link (test-mode on staging).
  const target = formTarget({ subject: c.lang === 'en' ? 'New strategy-session request from nekov.com' : 'Нова заявка за стратегическа сесия от nekov.com', nextPath: `${c.base}/sent/`, nextUrl: process.env.STRIPE_SESSION_LINK || undefined });
  return `<section class="band band--ivory" id="session" aria-labelledby="session-h">
  <div class="wrap session-block">
    <div>
      <p class="label">${esc(s.label)}</p>
      <h2 id="session-h">${esc(s.h2)} <span class="session__price">${esc(s.price)}</span></h2>
      <p class="lead muted">${esc(m.text)}</p>
      <p class="muted">${esc(stripeConfigured ? s.intro : s.introNoPay)}</p>
    </div>
    <form class="form form--light" action="${target.action}" method="post">
      <input type="hidden" name="intent" value="session">
      <input type="hidden" name="topic" value="${c.lang === 'en' ? 'Strategy session' : 'Стратегическа сесия'}">
      <input type="hidden" name="language" value="${c.lang}">
      <input type="hidden" name="source" value="${c.base}/services/">
      ${target.fields}
      <label for="ss-name">${esc(c.contact.fields.name)}</label>
      <input id="ss-name" name="name" type="text" autocomplete="name" required>
      <label for="ss-email">${esc(c.contact.fields.email)}</label>
      <input id="ss-email" name="email" type="email" autocomplete="email" required>
      <label for="ss-business">${esc(q.business)}</label>
      <textarea id="ss-business" name="intake_business" rows="2" required></textarea>
      <label for="ss-goal">${esc(q.goal)}</label>
      <textarea id="ss-goal" name="intake_goal" rows="2" required></textarea>
      <label for="ss-stage">${esc(q.stage)}</label>
      <input id="ss-stage" name="intake_stage" type="text" required>
      <label class="consent"><input type="checkbox" name="consent" required> <span>${esc(c.contact.consentPre)}<a href="${c.base}/privacy/">${esc(c.contact.consentLink)}</a></span></label>
      <button class="btn btn--forest bt" type="submit">${esc(stripeConfigured ? s.submit : s.requestCta)}</button>
    </form>
  </div>
</section>`;
}

export function services(c, { stripeConfigured }) {
  const s = c.services;
  return `<section class="band band--forest on-green page-head" aria-labelledby="svc-h1">
  <div class="wrap">
    <p class="label">${esc(s.label)}</p>
    <h1 id="svc-h1">${esc(s.h1)}</h1>
    <p class="lead">${esc(c.pillars.lead)}</p>
  </div>
</section>
<section class="band band--light" aria-labelledby="roles-h">
  <div class="wrap">
    <p class="label">${esc(s.roles.label)}</p>
    <h2 id="roles-h">${esc(s.roles.h2)}</h2>
    <div class="roles-help">${s.roles.items.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
    ${s.roles.links.length ? `<p class="roles-help__links">${s.roles.links.map(([n, h]) => `<a class="more" href="${h}">${esc(n)}</a>`).join('')}</p>` : ''}
  </div>
</section>
${s.pillars.map((p, n) => pillarBlock(s, p, n, c.contact.topics.project)).join('\n')}
${models(c)}
${session(c, stripeConfigured)}
<section class="band band--ivory" id="team" aria-labelledby="team-h">
  <div class="wrap">
    <p class="label">${esc(s.team.label)}</p>
    <h2 id="team-h">${esc(s.team.h2)}</h2>
    <p class="lead">${esc(s.team.text)}</p>
    ${s.team.confirm ? `<p class="muted small">${t(s.team.confirm)}</p>` : ''}
  </div>
</section>
<section class="band band--light" id="faq" aria-labelledby="faq-h">
  <div class="wrap faq">
    <h2 id="faq-h">${esc(s.faq.h2)}</h2>
${s.faq.items.map(([q, a]) => `    <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
  </div>
</section>
${contact(c, `${c.base}/services/`)}`;
}
