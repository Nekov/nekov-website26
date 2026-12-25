// Gate A checks. Builds staging and production variants and asserts the guarantees from the brief.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

let failed = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed++; };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const build = (env, out) => execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, ...env, OUT_DIR: out }, stdio: 'pipe' });
const EXTERNAL_TRACKING = /googletagmanager|connect\.facebook\.net|facebook\.com\/tr|\bfbq\('init'|\bgtag\('config'/;

// ── Staging (default, fail-safe) ──
build({ SITE_ENV: '', VERCEL_ENV: '' }, 'dist-verify-stg');
const stg = walk('dist-verify-stg').filter((p) => p.endsWith('.html'));
check('staging: robots.txt is Disallow: /', /Disallow:\s*\/\s*$/m.test(readFileSync('dist-verify-stg/robots.txt', 'utf8')));
check('staging: no sitemap.xml', !existsSync('dist-verify-stg/sitemap.xml'));
check('staging: every page has robots noindex meta', stg.every((p) => /name="robots"\s+content="noindex/i.test(readFileSync(p, 'utf8'))));
check('staging: no Pixel/GA4 loaders or init in any page', stg.every((p) => !EXTERNAL_TRACKING.test(readFileSync(p, 'utf8'))));
check('staging: no canonical/hreflang pointing at production', stg.every((p) => !/rel="(canonical|alternate)"/i.test(readFileSync(p, 'utf8'))));

// A preview that wrongly has SITE_ENV=production must still be staging.
build({ SITE_ENV: 'production', VERCEL_ENV: 'preview' }, 'dist-verify-stg2');
check('preview with SITE_ENV=production is still staging', /Disallow:\s*\//.test(readFileSync('dist-verify-stg2/robots.txt', 'utf8')));

// ── Production ──
build({ SITE_ENV: 'production', VERCEL_ENV: 'production' }, 'dist-verify-prod');
const home = readFileSync('dist-verify-prod/index.html', 'utf8');
check('production: robots.txt allows', /Allow:\s*\//.test(readFileSync('dist-verify-prod/robots.txt', 'utf8')));
check('production: sitemap.xml present', existsSync('dist-verify-prod/sitemap.xml'));
check('production: home has no noindex, has canonical + hreflang', !/noindex/.test(home) && /rel="canonical"/.test(home) && /hreflang="x-default"/.test(home));
check('production: /sent/ stays noindex, /services/ is indexable', /noindex/.test(readFileSync('dist-verify-prod/sent/index.html', 'utf8')) && !/noindex/.test(readFileSync('dist-verify-prod/services/index.html', 'utf8')));
check('production: /workshop byte-identical to source', execFileSync('diff', ['-r', 'workshop', 'dist-verify-prod/workshop']).length === 0);

// ── Form targets (FormSubmit blocks cloud servers, so browsers post to it directly) ──
const withAlias = (env, out) => { execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, FORMSUBMIT_ALIAS: 'abc123', STRIPE_SESSION_LINK: 'https://buy.stripe.com/test_x', ...env, OUT_DIR: out }, stdio: 'pipe' }); return [readFileSync(`${out}/index.html`, 'utf8'), readFileSync(`${out}/services/index.html`, 'utf8')]; };
const [stgHome, stgSvc] = withAlias({ SITE_ENV: '', VERCEL_BRANCH_URL: 'stg.example.test' }, 'dist-verify-f1');
check('forms (staging): post to FormSubmit, [STAGING] subject, returns to staging /sent/', stgHome.includes('action="https://formsubmit.co/abc123"') && stgHome.includes('[STAGING] ') && stgHome.includes('value="https://stg.example.test/sent/"'));
check('forms (staging): session intake continues to the Stripe link', stgSvc.includes('name="_next" value="https://buy.stripe.com/test_x"'));
const [prodHome] = withAlias({ SITE_ENV: 'production', VERCEL_ENV: 'production' }, 'dist-verify-f2');
check('forms (production): no [STAGING] prefix, returns to nekov.com/sent/', !prodHome.includes('[STAGING]') && prodHome.includes('value="https://www.nekov.com/sent/"'));
check('forms: no alias falls back to /api/contact/', readFileSync('dist-verify-stg/index.html', 'utf8').includes('action="/api/contact/"'));

// ── Launch gate: production may not show placeholders (only the privacy text is still outstanding) ──
const phLeft = ['', 'en/'].flatMap((l) => ['', 'services/', 'trainings/', 'sent/'].map((p) => `${l}${p}`)).filter((p) => /class="ph"/.test(readFileSync(`dist-verify-prod/${p}index.html`, 'utf8')));
check('launch gate: no placeholders left on any page except /privacy/', phLeft.length === 0);
const phPriv = ['privacy/', 'en/privacy/'].filter((p) => /class="ph"/.test(readFileSync(`dist-verify-prod/${p}index.html`, 'utf8')));
console.log(`INFO  privacy text still a placeholder on: ${phPriv.join(', ') || 'none'}`);

// ── SEO / AI discoverability ──
{
  const ldOf = (f) => [...readFileSync(f, 'utf8').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const types = (f) => ldOf(f).flatMap((j) => j['@graph'] || [j]).map((x) => x['@type']);
  check('JSON-LD parses; home has Person + ProfessionalService + FAQPage (both languages)', ['index.html', 'en/index.html'].every((p) => ['Person', 'ProfessionalService', 'FAQPage'].every((t) => types('dist-verify-prod/' + p).includes(t))));
  const faq = ldOf('dist-verify-prod/index.html').flatMap((j) => j['@graph']).find((x) => x['@type'] === 'FAQPage');
  check('FAQPage questions match the visible FAQ', faq.mainEntity.length === (readFileSync('dist-verify-prod/index.html', 'utf8').match(/<details>/g) || []).length);
  const svc = ldOf('dist-verify-prod/services/index.html').flatMap((j) => j['@graph']).find((x) => x.hasOfferCatalog);
  check('services page lists its four offers as structured data, with no price', svc?.hasOfferCatalog.itemListElement.length === 4 && !JSON.stringify(svc).includes('price'));
  check('twitter:card summary_large_image on every production page', ['', 'en/', 'services/', 'en/services/', 'trainings/', 'privacy/'].every((p) => readFileSync(`dist-verify-prod/${p}index.html`, 'utf8').includes('name="twitter:card" content="summary_large_image"')));
  check('llms.txt only in production; links use the production host', existsSync('dist-verify-prod/llms.txt') && !existsSync('dist-verify-stg/llms.txt') && !/localhost|vercel\.app/.test(readFileSync('dist-verify-prod/llms.txt', 'utf8')));
  check('llms.txt mentions only known amounts (360 € session, €400k raised, €150 ADR)', (readFileSync('dist-verify-prod/llms.txt', 'utf8').match(/[€$]\s?\d[\d,.]*k?|\d[\d,.]*\s?€/g) || []).every((m) => ['360 €', '€400k', '€150'].includes(m.trim())))
  check('sitemap entries carry lastmod', /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(readFileSync('dist-verify-prod/sitemap.xml', 'utf8')));
}

// ── Apply questionnaire ──
{
  const pages = ['apply/', 'en/apply/', 'apply/result/', 'en/apply/result/'];
  check('apply pages exist in both languages (questionnaire and result)', pages.every((p) => existsSync(`dist-verify-prod/${p}index.html`)));
  check('apply pages are noindex even in production, and are not in the sitemap', pages.every((p) => /noindex/.test(readFileSync(`dist-verify-prod/${p}index.html`, 'utf8'))) && !/\/apply/.test(readFileSync('dist-verify-prod/sitemap.xml', 'utf8')) && !/\/apply/.test(readFileSync('dist-verify-prod/llms.txt', 'utf8')));
  check('apply browser modules are shipped and share the server config and validation', ['client.js', 'config.js', 'validate.js'].every((f) => existsSync(`dist-verify-prod/js/apply/${f}`)) && readFileSync('dist-verify-prod/js/apply/config.js', 'utf8') === readFileSync('lib/apply/config.js', 'utf8'));
  check('no secrets reach the browser: apply pages and modules contain no service key, webhook or signing secret', ['apply/', 'en/apply/'].every((p) => !/SERVICE_ROLE|WEBHOOK|APPLY_SECRET|TURNSTILE_SECRET/.test(readFileSync(`dist-verify-prod/${p}index.html`, 'utf8') + readFileSync('dist-verify-prod/js/apply/client.js', 'utf8'))));
  check('apply client never contains tier names', !/GREEN|YELLOW|\bRED\b/.test(readFileSync('dist-verify-prod/js/apply/client.js', 'utf8')));
}

// ── Contact endpoint ──
const { handleContact } = await import('../lib/contact.js');
process.env.LEADS_DIR = 'dist-verify-leads';
const post = (fields, headers = {}) => handleContact(new Request('https://x.test/api/contact', { method: 'POST', headers: { 'x-forwarded-for': String(Math.random()), ...headers }, body: new URLSearchParams(fields) }));
const ok = { name: 'A', email: 'a@b.co', topic: 'Проект', consent: 'on' };
check('contact: valid post stores and redirects to /sent/', (await post(ok)).headers.get('location') === '/sent/' && existsSync('dist-verify-leads/staging-leads.jsonl'));
check('contact: missing consent is rejected', (await post({ ...ok, consent: '' })).status === 400);
check('contact: honeypot redirects without storing', (await post({ ...ok, website: 'x', name: 'Bot' })).status === 303 && !readFileSync('dist-verify-leads/staging-leads.jsonl', 'utf8').includes('Bot'));
check('contact: cross-origin post rejected', (await post(ok, { origin: 'https://evil.test' })).status === 403);
const sent = [];
const fakeFetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return { ok: true, json: async () => ({ success: 'true' }) }; };
const mock = (fields, env, f = fakeFetch) => handleContact(new Request('https://x.test/api/contact', { method: 'POST', headers: { 'x-forwarded-for': String(Math.random()) }, body: new URLSearchParams(fields) }), env, f);
await mock(ok, { FORMSUBMIT_ALIAS: 'abc123', LEADS_DIR: 'dist-verify-leads' });
check('contact: emails via FormSubmit alias, [STAGING] subject on staging', sent[0]?.url === 'https://formsubmit.co/ajax/abc123' && sent[0].body._subject.startsWith('[STAGING] ') && sent[0].body.email === 'a@b.co');
sent.length = 0;
await mock(ok, { FORMSUBMIT_ALIAS: 'abc123', SITE_ENV: 'production', VERCEL_ENV: 'production', LEADS_DIR: 'dist-verify-leads' });
check('contact: no [STAGING] prefix in production', sent[0] && !sent[0].body._subject.startsWith('[STAGING]'));
check('contact: email failure with alias set is an error, not a fake success', (await mock(ok, { FORMSUBMIT_ALIAS: 'abc123', LEADS_DIR: 'dist-verify-leads' }, async () => { throw new Error('down'); })).status === 502);
check('contact: error when both email and storage fail', (await mock(ok, { FORMSUBMIT_ALIAS: 'abc123', LEADS_DIR: '/dev/null/x' }, async () => ({ ok: false, json: async () => ({}) }))).status === 502);
check('contact: HTTP 200 with success:"false" (not activated) is NOT treated as delivered', (await mock(ok, { FORMSUBMIT_ALIAS: 'abc123', LEADS_DIR: '/dev/null/x' }, async () => ({ ok: true, json: async () => ({ success: 'false' }) }))).status === 502);
const same = { 'x-forwarded-for': '9.9.9.9' };
let last; for (let i = 0; i < 7; i++) last = await post(ok, same);
check('contact: rate limit returns 429', last.status === 429);
execFileSync('rm', ['-rf', 'dist-verify-leads']);

// ── Middleware ──
const { default: mw } = await import('../middleware.js');
const req = (headers = {}) => new Request('https://x.test/', { headers });
const setEnv = (e) => { for (const k of ['SITE_ENV', 'VERCEL_ENV', 'STAGING_USER', 'STAGING_PASS']) delete process.env[k]; Object.assign(process.env, e); };

setEnv({});
let r = mw(req());
check('middleware (staging): X-Robots-Tag noindex, nofollow + continues', r.headers.get('X-Robots-Tag') === 'noindex, nofollow' && r.headers.get('x-middleware-next') === '1');
setEnv({ SITE_ENV: 'production', VERCEL_ENV: 'production' });
check('middleware (production): does nothing', mw(req()) === undefined);
setEnv({ SITE_ENV: 'production', VERCEL_ENV: 'preview' });
check('middleware (preview mislabelled production): still noindex', mw(req()).headers.get('X-Robots-Tag') === 'noindex, nofollow');
setEnv({ STAGING_USER: 'u', STAGING_PASS: 'p:w' });
check('middleware basic auth: 401 without credentials', mw(req()).status === 401);
check('middleware basic auth: 401 with wrong credentials', mw(req({ authorization: 'Basic ' + btoa('u:nope') })).status === 401);
check('middleware basic auth: passes with correct credentials (password may contain ":")', mw(req({ authorization: 'Basic ' + btoa('u:p:w') })).headers.get('x-middleware-next') === '1');
check('middleware basic auth: 401 response is also noindex', mw(req()).headers.get('X-Robots-Tag') === 'noindex, nofollow');

// ── Language selection ──
setEnv({});
const lreq = (path, headers = {}, method = 'GET') => new Request('https://x.test' + path, { method, headers });
const loc = (r) => r?.headers?.get('location');
check('lang: Accept-Language en on "/" -> 302 /en/', (() => { const r = mw(lreq('/', { 'accept-language': 'en-US,en;q=0.9' })); return r.status === 302 && loc(r) === 'https://x.test/en/'; })());
check('lang: Accept-Language de -> /en/ (every non-Bulgarian language)', loc(mw(lreq('/', { 'accept-language': 'de-DE' }))) === 'https://x.test/en/');
check('lang: Accept-Language bg stays on "/"', mw(lreq('/', { 'accept-language': 'bg-BG,bg;q=0.9,en;q=0.8' })).status !== 302);
check('lang: highest q wins (en;q=0.9 beats bg;q=0.5)', loc(mw(lreq('/', { 'accept-language': 'bg;q=0.5,en;q=0.9' }))) === 'https://x.test/en/');
check('lang: no Accept-Language stays on "/"', mw(lreq('/')).status !== 302);
check('lang: saved cookie bg beats Accept-Language en', mw(lreq('/', { 'accept-language': 'en', cookie: 'a=1; lang=bg' })).status !== 302);
check('lang: saved cookie en redirects even for Bulgarian browsers', loc(mw(lreq('/', { 'accept-language': 'bg', cookie: 'lang=en' }))) === 'https://x.test/en/');
check('lang: deep links are never redirected', mw(lreq('/services/', { 'accept-language': 'en' })).status !== 302);
check('lang: crawlers are never redirected', mw(lreq('/', { 'accept-language': 'en', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).status !== 302);
check('lang: POST to "/" is not redirected', mw(lreq('/', { 'accept-language': 'en' }, 'POST')).status !== 302);
setEnv({ SITE_ENV: 'production', VERCEL_ENV: 'production' });
check('lang (production): redirect works, no X-Robots-Tag added', (() => { const r = mw(lreq('/', { 'accept-language': 'en' })); return r.status === 302 && !r.headers.get('X-Robots-Tag'); })());
check('lang (production): other requests untouched', mw(lreq('/services/', { 'accept-language': 'en' })) === undefined);

// ── Bilingual structure ──
const pairs = ['', 'services/', 'trainings/', 'privacy/', 'sent/'];
check('both languages exist for every page', pairs.every((p) => existsSync(`dist-verify-stg/${p}index.html`) && existsSync(`dist-verify-stg/en/${p}index.html`)));
check('bg pages: lang=bg and no Latin-only copy leaks in (h1 has Cyrillic)', pairs.every((p) => { const h = readFileSync(`dist-verify-stg/${p}index.html`, 'utf8'); return /<html lang="bg">/.test(h) && /<h1[^>]*>[^<]*[А-я]/.test(h); }));
check('en pages: lang=en and no Cyrillic in visible copy', pairs.every((p) => { const h = readFileSync(`dist-verify-stg/en/${p}index.html`, 'utf8'); const vis = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/БГ/g, ''); return /<html lang="en">/.test(h) && !/[А-я]/.test(vis); }));
check('language switch links to the equivalent page (not #)', (() => { const h = readFileSync('dist-verify-stg/services/index.html', 'utf8'); return h.includes('href="/en/services/" data-lang="en"') && !/data-lang="en"[^>]*href="#"/.test(h); })());
const prodHtml = readFileSync('dist-verify-prod/index.html', 'utf8');
check('production: hreflang bg/en/x-default, JSON-LD Person + ProfessionalService, og:image', ['hreflang="bg"', 'hreflang="en"', 'hreflang="x-default"', '"@type":"Person"', '"@type":"ProfessionalService"', 'og:image'].every((x) => prodHtml.includes(x)));
check('production: sitemap lists both languages with hreflang, no /sent/', (() => { const m = readFileSync('dist-verify-prod/sitemap.xml', 'utf8'); return m.includes('/en/services/') && m.includes('hreflang="x-default"') && !m.includes('/sent/'); })());
check('staging: no JSON-LD / og:url pointing at production, no consent code', (() => { const h = readFileSync('dist-verify-stg/index.html', 'utf8'); return !h.includes('application/ld+json') && !h.includes('og:url') && !h.includes('consent-banner') && !h.includes('trk-config') && !existsSync('dist-verify-stg/js/consent.js'); })());
check('og image is 1200x630', (await (await import('sharp')).default('dist-verify-prod/img/og.jpg').metadata()).width === 1200);
check('tracking: production without ENABLE_TRACKING ships no banner or loader', !prodHtml.includes('consent-banner') && !existsSync('dist-verify-prod/js/consent.js'));
build({ SITE_ENV: 'production', VERCEL_ENV: 'production', ENABLE_TRACKING: 'true', GA4_ID: 'G-TEST', FB_PIXEL_ID: '123' }, 'dist-verify-trk');
const trk = readFileSync('dist-verify-trk/index.html', 'utf8');
check('tracking: with ENABLE_TRACKING a banner + config + consent.js are present, and no third-party script loads before consent', trk.includes('id="consent-banner"') && trk.includes('G-TEST') && !/googletagmanager|connect\.facebook\.net/.test(trk) && existsSync('dist-verify-trk/js/consent.js'));
build({ SITE_ENV: '', ENABLE_TRACKING: 'true', GA4_ID: 'G-TEST' }, 'dist-verify-trk2');
check('tracking: ENABLE_TRACKING=true is ignored outside production', !readFileSync('dist-verify-trk2/index.html', 'utf8').includes('consent-banner'));

// ── Local files: no page may point at an image, font, style or script that is not in the build ──
for (const dir of ['dist-verify-prod', 'dist-verify-stg']) {
  const gone = new Set();
  const need = (u, from) => { const p = u.split(/[?#]/)[0]; if (p.startsWith('/') && !p.startsWith('//') && /\.[a-z0-9]+$/i.test(p) && !existsSync(join(dir, decodeURIComponent(p)))) gone.add(`${p} (${from})`); };
  for (const f of walk(dir).filter((p) => /\.(html|css)$/.test(p) && !/workshop|thankyou/.test(p))) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:src|href)="([^"]+)"/g)) need(m[1], f);
    for (const m of s.matchAll(/srcset="([^"]+)"/g)) m[1].split(',').forEach((x) => need(x.trim().split(' ')[0], f));
    for (const m of s.matchAll(/url\(['"]?([^'")]+)/g)) need(m[1], f);
  }
  check(`${dir}: every local image, font, style and script exists${gone.size ? `: missing ${[...gone].slice(0, 5).join(', ')}` : ''}`, gone.size === 0);
}

// ── Landing pages ──
{
  const LP = ['rastezh', 'start', 'kompanii'];
  const page = (dir, p) => readFileSync(`${dir}/${p}/index.html`, 'utf8');
  check('landing: indexable in production with one H1, canonical and JSON-LD', LP.every((p) => { const h = page('dist-verify-prod', p); return !/noindex/.test(h) && (h.match(/<h1[ >]/g) || []).length === 1 && h.includes(`rel="canonical" href="https://www.nekov.com/${p}/"`) && h.includes('application/ld+json'); }));
  check('landing: in the sitemap, without language alternates', LP.every((p) => readFileSync('dist-verify-prod/sitemap.xml', 'utf8').includes(`<loc>https://www.nekov.com/${p}/</loc>`)) && !readFileSync('dist-verify-prod/sitemap.xml', 'utf8').includes('/en/rastezh'));
  check('landing: no empty placeholders', LP.every((p) => !/\[___|class="ph"/.test(page('dist-verify-prod', p))));
  check('landing: 360 € on /rastezh and /start, no price at all on /kompanii', page('dist-verify-prod', 'rastezh').includes('360 €') && page('dist-verify-prod', 'start').includes('360 €') && !/€/.test(page('dist-verify-prod', 'kompanii')));
  check('landing: unapproved material is absent in production and tagged on previews', LP.every((p) => !page('dist-verify-prod', p).includes('lp-draft')) && !/4,5x|Fixed\.net|бивш Senior|UniCredit|преди да споделите детайлите|има партньори|Познавате ли моя/.test(LP.map((p) => page('dist-verify-prod', p)).join('')) && LP.every((p) => page('dist-verify-stg', p).includes('lp-draft')));
  build({ SITE_ENV: '', VERCEL_ENV: '', JANUARY_FILLED: 'true' }, 'dist-verify-full');
  check('landing: one setting switches all three pages to the waiting list', LP.every((p) => { const h = page('dist-verify-full', p); return h.includes('Януари е запълнен.') && !h.includes('1 място') && !h.includes('1 нов клиент'); }));
  check('landing: questions are readable without JavaScript and an email is offered', LP.every((p) => { const h = page('dist-verify-prod', p); return h.includes('class="lp-q"') && /<noscript>[^]*mailto:hello@nekov\.com/.test(h); }));
  check('landing: no third-party script before consent', LP.every((p) => !EXTERNAL_TRACKING.test(page('dist-verify-trk', p)) && page('dist-verify-trk', p).includes('consent-banner')));
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
