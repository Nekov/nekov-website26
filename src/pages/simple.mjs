import { CALENDLY, esc } from '../layout.mjs';
import { LEGAL } from '../content/legal.mjs';

const linked = (s) => esc(s).replace(/(hello@nekov\.com|kzld@cpdp\.bg)/g, '<a href="mailto:$1">$1</a>');
const block = (x) => (Array.isArray(x) ? `<ul>${x.map((i) => `<li>${linked(i)}</li>`).join('')}</ul>` : `<p>${linked(x)}</p>`);
const legal = (c, h1, sections) => `<section class="band band--ivory" aria-labelledby="lg-h">
  <div class="wrap prose legal">
    <h1 id="lg-h">${esc(h1)}</h1>
    <p class="legal__date">${esc(LEGAL[c.lang].updated)}</p>
    ${sections.map(([h, blocks]) => `<h2>${esc(h)}</h2>${blocks.map(block).join('')}`).join('\n    ')}
  </div>
</section>`;

export const privacy = (c) => legal(c, c.privacy.h1, LEGAL[c.lang].privacy.sections);
export const terms = (c) => legal(c, LEGAL[c.lang].terms.h1, LEGAL[c.lang].terms.sections);

export const sent = (c) => `<section class="band band--ivory" aria-labelledby="sent-h">
  <div class="wrap prose">
    <h1 id="sent-h">${esc(c.sent.h1)}</h1>
    <p class="lead">${esc(c.sent.text)}</p>
    <p>${esc(c.sent.reply)}</p>
    <a class="more" href="${CALENDLY}" target="_blank" rel="noopener">${esc(c.contact.calendar)}</a>
    <a class="btn btn--forest bt" href="${c.base || '/'}${c.base ? '/' : ''}">${esc(c.sent.back)}</a>
  </div>
</section>`;
