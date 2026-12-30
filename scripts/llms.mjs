// /llms.txt: a plain-text, link-rich summary for AI assistants. Built only from what the pages show,
// with unconfirmed claims replaced by their fallbacks. Production only.
import { pick } from '../src/content/facts.mjs';
import { bg } from '../src/content/bg.mjs';
import { faqItems } from '../src/pages/home.mjs';

export function llmsTxt(c, site) {
  const { hero: h, about: a, results: r, ways: w, mentoring: m } = c;
  const figures = h.figures.map(([n, l], i) => (i === 3 ? pick('unistart', [n, l], h.unistartFallback) : [n, l]));
  const clients = r.clients.filter((n) => !r.unconfirmedClients.includes(n) || pick('brands', true, false));
  const growth = pick('karavaniGrowth', `${r.karavani.growth.join(' ')}; `, '');
  const programme = ([name, role, text]) => {
    if (name === '9 Academy') return `- ${name} (${role}): ${pick('academyAlumni', text, m.academyFallback)}`;
    return `- ${name} (${role}): ${text.includes('UniStart') ? pick('unistart', text, m.clubFallback) : text}`;
  };
  return [
    '# Nikolay Nekov',
    '',
    `> ${c.meta.description}`,
    '',
    `${h.lead} The wording below is Nikolay's own, from the site.`,
    ...(c.availability.hero ? [c.availability.hero] : []),
    '',
    '## Figures',
    ...figures.map(([n, l]) => `- ${n} ${l}`),
    '',
    `## ${c.services.roles.h2}`,
    ...c.services.roles.items.map(([h, p]) => `- ${h}: ${p}`),
    '',
    '## Background',
    a.lead,
    ...a.roles.map(([t, x]) => `- ${t}: ${x}`),
    `- ${a.awards}`,
    ...pick('extraTrainings', c.aboutPage.trainings.map(([t, x]) => `- ${t}: ${x}`), []),
    '',
    '## Results',
    `- ${r.karavani.name}: ${r.karavani.text} ${growth}${r.karavani.stats.map((s) => s.join(' ')).join('; ')}.`,
    ...pick('fixedNet', [`- ${r.fixed.name}: ${r.fixed.text} ${r.fixed.stats.map((s) => s.join(' ')).join('; ')}.`], []),
    `- ${r.utopia.name}: ${r.utopia.text}`,
    `- ${r.jaya.name}: ${r.jaya.text}`,
    `- ${r.clientsTitle}: ${clients.join(', ')}.`,
    '',
    `## ${c.when.h2}`,
    ...c.when.items.map(([t, x]) => `- ${t}: ${x}`),
    '',
    `## ${w.h2}`,
    ...w.steps.map(([t, x]) => `- ${t}: ${x}`),
    `- ${w.partner.name}: ${w.partner.text}`,
    `- ${w.project.name}: ${w.project.text} ${w.project.term}.`,
    `- ${w.diagnosis.name} (${w.diagnosis.term}): ${w.diagnosis.text}`,
    '',
    `## ${m.h2}`,
    ...m.programmes.map(programme),
    '',
    `## ${c.faq.h2}`,
    ...faqItems(c).map(([q, x]) => `- ${q} ${x}`),
    '',
    `## ${c.services.faq.h2}`,
    ...c.services.faq.items.map(([q, x]) => `- ${q} ${x}`),
    '',
    '## На български',
    `> ${bg.meta.description}`,
    ...bg.services.roles.items.map(([h, p]) => `- ${h}: ${p}`),
    ...bg.services.faq.items.map(([q, x]) => `- ${q} ${x}`),
    '',
    '## Pages',
    `- [Home (English)](${site}/en/): background, results, how to work together, contact`,
    `- [About (English)](${site}/en/about/): experience, principles, further training and results`,
    `- [За мен (Български)](${site}/about/)`,
    `- [Services (English)](${site}/en/services/): the services in detail and the strategy session`,
    `- [Trainings (English)](${site}/en/trainings/): past trainings, workshops and talks`,
    `- [Начало (Български)](${site}/): същото на български`,
    `- [Услуги (Български)](${site}/services/)`,
    `- [Обучения (Български)](${site}/trainings/)`,
    `- [Растежът е спрял? (за собственици на бизнес)](${site}/rastezh/)`,
    `- [Стартиране на бизнес (за хора с идея)](${site}/start/)`,
    `- [Нов продукт с външен екип (за компании)](${site}/kompanii/)`,
    `- [Sitemap](${site}/sitemap.xml)`,
    '',
    '## Contact',
    `- Email: ${c.footer.email}`,
    '- LinkedIn: https://www.linkedin.com/in/nekov/',
    '- Book a call: https://calendly.com/nekov/nekov-s-week',
    '',
  ].join('\n');
}
