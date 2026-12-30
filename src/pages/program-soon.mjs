// Short "coming soon" block on the Bulgarian home page: collects an early list, sells nothing.
import { esc } from '../layout.mjs';
import { formTarget } from '../forms.mjs';

export const SOON_SENT = '/sent/program/'; // where a visitor without JavaScript lands

export function programSoon(c) {
  const s = c.soon;
  if (!s?.when) return '';
  const target = formTarget({ subject: s.subject, nextPath: SOON_SENT });
  const errors = { ...s.errors, send: `${s.errors.send}${c.contact.email}.` };
  return `<section class="band band--ivory soon" id="program-soon" aria-labelledby="soon-h">
  <div class="wrap soon__grid">
    <div>
      <p class="label">${esc(s.label)} ${esc(s.when)}</p>
      <h2 id="soon-h">${esc(s.h2)}</h2>
      <ul class="soon__facts">${s.facts.map(([pre, n, word]) => `<li><strong>${pre ? `<small>${esc(pre)}</small> ` : ''}${esc(n)}</strong> <span>${esc(word)}</span></li>`).join('')}</ul>
      <p class="muted">${esc(s.text)}</p>
    </div>
    <form class="form form--light" id="waitlist-form" action="${target.action}" method="post" data-next="${SOON_SENT}" data-success="${esc(s.success)}" data-errors="${esc(JSON.stringify(errors))}">
      <input type="hidden" name="intent" value="waitlist">
      <input type="hidden" name="language" value="${c.lang}">
      <input type="hidden" name="consent_text" value="${esc(s.consent)}">
      <input type="hidden" name="submitted_at" value="">
      ${target.fields}
      <p class="soon__spots"><strong>${esc(s.spots)}</strong> ${esc(s.spotsText)}</p>
      <label for="wl-email">${esc(s.email)}</label>
      <input id="wl-email" name="email" type="email" autocomplete="email" maxlength="200" required>
      <label for="wl-phone">${esc(s.phone)}</label>
      <input id="wl-phone" name="phone" type="tel" autocomplete="tel" maxlength="40">
      <label class="consent"><input type="checkbox" name="consent" required> <span>${esc(s.consent)} <a href="${c.base}/privacy/">${esc(s.consentLink)}</a>.</span></label>
      <p class="form__error" data-form-error role="alert" hidden></p>
      <button class="btn btn--forest bt" type="submit" data-sending="${esc(s.sending)}">${esc(s.submit)}</button>
    </form>
  </div>
</section>`;
}
