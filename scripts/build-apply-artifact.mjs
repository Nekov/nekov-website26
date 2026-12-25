// Builds the shareable TEST copy of the apply questionnaire into dist-artifact/ (not the production site).
// Same UI, copy, rules, validation and scoring as production; the backend runs in the browser and stores nothing.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyBg } from '../src/apply/content.bg.mjs';
import { applyEn } from '../src/apply/content.en.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.env.OUT_DIR || 'dist-artifact');
rmSync(out, { recursive: true, force: true });
for (const d of ['css', 'fonts', 'js/apply']) mkdirSync(join(out, d), { recursive: true });

for (const f of ['config.js', 'validate.js', 'scoring.js']) cpSync(join(root, 'lib/apply', f), join(out, 'js/apply', f));
cpSync(join(root, 'src/apply/client.js'), join(out, 'js/apply/client.js'));
cpSync(join(root, 'src/apply/transport.demo.js'), join(out, 'js/apply/transport.js'));
cpSync(join(root, 'src/fonts'), join(out, 'fonts'), { recursive: true });
cpSync(join(root, 'src/styles/apply.css'), join(out, 'css/apply.css'));
writeFileSync(join(out, 'css/site.css'), readFileSync(join(root, 'src/styles/site.css'), 'utf8').replaceAll('url(/fonts/', 'url(../fonts/'));

const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const cfg = (c, lang) => ({
  calendarUrl: 'https://calendly.com/nekov/nekov-s-week', resourceUrl: '', turnstileSiteKey: '',
  ladder: { show: false, a: '', b: '', c: '' }, clients: [], mode: 'apply', lang, base: '',
  privacyUrl: lang === 'en' ? 'https://www.nekov.com/en/privacy/' : 'https://www.nekov.com/privacy/',
});
const BANNER = { bg: 'ТЕСТОВА ВЕРСИЯ · нищо не се изпраща и не се записва · резултатът се изчислява в браузъра', en: 'TEST VERSION · nothing is sent or saved · the result is calculated in your browser' };
const SEARCH = 'An interactive questionnaire for entrepreneurs: answer about a dozen questions about your idea or business, then see a readiness index for working with an outside consultant and a suggested next step. Looks like a clean mobile-first form with option cards, a progress bar and a result scale. Also known as an application form, readiness quiz or assessment.';

writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Кандидатствай – тестова версия</title>
<meta name="claude:search" content="${SEARCH}">
<meta name="robots" content="noindex,nofollow">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/apply.css">
<style>.testbar{position:sticky;top:0;z-index:20;background:var(--forest);color:var(--ivory);font:600 12px/1.4 var(--sans);letter-spacing:.06em;text-align:center;padding:8px 12px}.apply{padding-top:0}</style>
</head>
<body>
<div class="testbar" id="testbar"></div>
<div class="apply" data-mode="apply">
  <header class="apply__head">
    <span class="apply__brand" id="brand">Николай Неков</span>
    <div class="lang" role="group" aria-label="Language">
      <a href="#bg" id="lang-bg" lang="bg">БГ</a>
      <a href="#en" id="lang-en" lang="en">EN</a>
    </div>
  </header>
  <div id="apply" class="apply__app" aria-live="polite"><p class="apply__loading">…</p></div>
</div>
<script type="application/json" id="apply-content">${json(applyBg)}</script>
<script type="application/json" id="apply-config">${json(cfg(applyBg, 'bg'))}</script>
<script type="application/json" id="apply-content-en">${json(applyEn)}</script>
<script type="application/json" id="apply-config-en">${json(cfg(applyEn, 'en'))}</script>
<script>
(function () {
  var en = location.hash === '#en', banners = ${json(BANNER)};
  if (en) {
    document.documentElement.lang = 'en';
    document.getElementById('apply-content').textContent = document.getElementById('apply-content-en').textContent;
    document.getElementById('apply-config').textContent = document.getElementById('apply-config-en').textContent;
    document.title = 'Apply – test version';
    document.getElementById('brand').textContent = 'Nikolay Nekov';
  }
  document.getElementById('testbar').textContent = en ? banners.en : banners.bg;
  document.getElementById(en ? 'lang-en' : 'lang-bg').setAttribute('aria-current', 'true');
  addEventListener('hashchange', function () { location.reload(); });
})();
</script>
<script type="module" src="js/apply/client.js"></script>
</body>
</html>
`);
console.log(`artifact test copy → ${out}`);
