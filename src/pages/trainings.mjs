import { esc } from '../layout.mjs';

export function trainings(c, img) {
  const k = c.trainings;
  return `<section class="band band--forest on-green page-head" aria-labelledby="tr-h1">
  <div class="wrap">
    <p class="label">${esc(k.label)}</p>
    <h1 id="tr-h1">${esc(k.h1)}</h1>
    <p class="lead">${esc(k.lead)}</p>
  </div>
</section>
<section class="band band--ivory" id="past-events" aria-labelledby="past-h">
  <div class="wrap events">
    <div>
      <p class="label">${esc(k.listLabel)}</p>
      <h2 id="past-h">${esc(k.h2)}</h2>
      <ul class="event-list">
${k.events.map(([title, date, place]) => `        <li><p class="event__title">${esc(title)}</p><p class="event__meta">${esc(date)}${place ? ` · ${esc(place)}` : ''}</p></li>`).join('\n')}
      </ul>
    </div>
    ${img('nekov-speaking-4', { alt: k.photoAlt, sizes: '(max-width: 860px) 100vw, 360px' })}
  </div>
</section>
<section class="band band--light" id="appearances" aria-labelledby="ap-h">
  <div class="wrap">
    <h2 id="ap-h">${esc(c.appearances.h2)}</h2>
    <div class="links">
${c.appearances.cards.map((x) => `      <a class="link-card" href="${x.href}" target="_blank" rel="noopener"><p class="muted">${esc(x.meta)}</p><h3>${esc(x.title)}</h3><p class="price">${esc(c.appearances.cta)}</p></a>`).join('\n')}
    </div>
  </div>
</section>
<section class="band band--forest on-green" aria-labelledby="tr-cta">
  <div class="wrap cta">
    <h2 id="tr-cta">${esc(k.ctaText)}</h2>
    <a class="btn btn--sand bt" href="${c.base}/#contact">${esc(k.cta)}</a>
  </div>
</section>`;
}
