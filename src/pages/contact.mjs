// Contact form (brief §7), shared by the home page and /services/.
import { CALENDLY, esc } from '../layout.mjs';
import { formTarget } from '../forms.mjs';

export function contact(c, source = '/') {
  const k = c.contact, f = k.fields;
  const subject = c.lang === 'en' ? 'New enquiry from nekov.com' : 'Ново запитване от nekov.com';
  const target = formTarget({ subject: `${subject}: ${k.topics.other}`, nextPath: `${c.base}/sent/` });
  const field = (name, label, { type = 'text', required = false, autocomplete = 'off' } = {}) => `<label for="cf-${name}">${esc(label)}</label>
      <input id="cf-${name}" name="${name}" type="${type}" autocomplete="${autocomplete}" maxlength="200"${required ? ' required' : ''}>`;
  return `<section class="band band--forest on-green" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact">
    <div class="contact__text" data-rv>
      <h2 id="contact-h">${esc(k.h2)}</h2>
      <p>${esc(k.text)}</p>
      <p><a href="mailto:${k.email}">${esc(k.email)}</a></p>
    </div>
    <form class="form" id="contact-form" data-rv action="${target.action}" method="post" data-next="${c.base}/sent/" data-errors="${esc(JSON.stringify(k.errors))}">
      <input type="hidden" name="language" value="${c.lang}">
      <input type="hidden" name="source" value="${source}">
      <input type="hidden" name="topic" value="${esc(k.topics.other)}">
      ${target.fields}
      ${field('name', f.name, { required: true, autocomplete: 'name' })}
      ${field('company', f.company, { autocomplete: 'organization' })}
      ${field('email', f.email, { type: 'email', required: true, autocomplete: 'email' })}
      <label for="cf-message">${esc(f.message)}</label>
      <textarea id="cf-message" name="message" rows="4" maxlength="5000"></textarea>
      <label class="consent"><input type="checkbox" name="consent" required> <span>${esc(k.consentPre)}<a href="${c.base}/privacy/">${esc(k.consentLink)}</a></span></label>
      <p class="form__error" data-form-error role="alert" hidden></p>
      <button class="btn btn--sand bt" type="submit" data-sending="${esc(k.sending)}">${esc(k.submit)}</button>
      <a class="form__calendar" href="${CALENDLY}" target="_blank" rel="noopener">${esc(k.calendar)}</a>
    </form>
  </div>
</section>`;
}
