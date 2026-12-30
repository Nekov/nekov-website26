// /about/: can this person help my company? Ten sections in a fixed order. Shared copy is read from
// the same content keys as the home page, so there is one source for every claim.
import { esc } from '../layout.mjs';
import { factState, pick } from '../content/facts.mjs';
import { heroFigures, mark, press, results, voices } from './home.mjs';

const rule = '<span class="rule" data-ln aria-hidden="true"></span>';
const section = (band, id, title, body) => `<section class="band band--${band}" id="${id}" aria-labelledby="${id}-h">
  <div class="wrap stack">
    <h2 id="${id}-h" data-rv>${esc(title)}</h2>
    ${body}
  </div>
</section>`;
const columns = (items) => `<ul class="ruled" data-st>${items.map(([h, x]) => `<li>${rule}<h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join('')}</ul>`;

export function about(c, img) {
  const p = c.aboutPage, m = c.mentoring;
  const contact = `${c.base}/#contact`;

  const hero = `<section class="band--forest on-green" aria-labelledby="about-h1">
  <div class="wrap hero__grid">
    <div class="hero__text">
      <h1 id="about-h1" class="about-h1">${esc(p.h1)}</h1>
      <p class="hero__lead">${esc(c.about.lead)}</p>
      <div class="hero__actions"><a class="btn btn--sand bt" href="${contact}">${esc(c.hero.primary)}</a></div>
    </div>
    <div class="hero-shot hero-shot--portrait">${img('nikolay-about', { alt: c.about.imgAlt, sizes: '(max-width: 860px) 100vw, 520px', eager: true, cls: '' })}</div>
  </div>
  <div class="figures"><div class="wrap"><dl>${heroFigures(c).map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${l}</dd></div>`).join('')}</dl></div></div>
</section>`;

  const known = press(c).replace('</ul>\n  </div>', `</ul>\n    <p class="awards press__awards">${esc(c.about.awards)}</p>\n  </div>`);

  const trainings = pick('extraTrainings', section('light', 'training', p.trainingsTitle,
    `<ul class="trainings" data-st>${p.trainings.map(([t, x]) => `<li><h3>${factState('extraTrainings') === 'marked' ? mark(c, 'extraTrainings', esc(t)) : esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ul>`), '');

  const text = (name, x) => {
    if (name === '9 Academy') return pick('academyAlumni', mark(c, 'academyAlumni', esc(x)), esc(m.academyFallback));
    if (x.includes('UniStart')) return pick('unistart', mark(c, 'unistart', esc(x)), esc(m.clubFallback));
    return esc(x);
  };
  const causes = section('sand', 'causes', p.mentoringTitle, `<div class="programmes" data-st>
      ${m.programmes.map(([name, role, x]) => `<article><details class="prog"><summary><span><h3>${esc(name)}</h3><span class="role">${esc(role)}</span></span></summary><p>${text(name, x)}</p></details></article>`).join('\n      ')}
    </div>
    <p><a class="more" href="${c.base}/trainings/">${esc(m.more)} →</a></p>`);

  const appearances = section('ivory', 'appearances', c.appearances.h2, `<div class="links">
      ${c.appearances.cards.map((x) => `<a class="link-card link-card--light" href="${x.href}" target="_blank" rel="noopener"><p class="muted">${esc(x.meta)}</p><h3>${esc(x.title)}</h3><p class="price">${esc(c.appearances.cta)}</p></a>`).join('\n      ')}
    </div>`);

  // The early list is on the Bulgarian home page only, so the line is too.
  const upcoming = c.soon?.when
    ? `<p class="about-next__soon"><a href="${c.base}/#program-soon">${esc(p.upcoming)}: ${esc(c.soon.h2)}, ${esc(c.soon.when)}</a></p>` : '';
  const next = `<section class="band band--forest on-green" aria-labelledby="next-h">
  <div class="wrap about-next">
    <div class="cta"><h2 id="next-h">${esc(c.contact.h2)}</h2><a class="btn btn--sand bt" href="${contact}">${esc(c.hero.primary)}</a></div>
    ${upcoming}
  </div>
</section>`;

  // The home page voices block has no visible heading; this page does.
  const said = voices(c, img).replace('<div class="wrap stack voices">', `<div class="wrap stack voices">\n    <h2 data-rv>${esc(p.voicesTitle)}</h2>`);

  return [
    hero,
    known,
    section('ivory', 'principles', p.principlesTitle, columns(p.principles)),
    results(c, img, { label: p.myRole, roles: p.roles }),
    said,
    section('ivory', 'experience', p.experienceTitle, columns(c.about.roles)),
    trainings,
    causes,
    appearances,
    next,
  ].join('\n');
}
