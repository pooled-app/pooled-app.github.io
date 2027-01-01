// Pictures of pages, and what is wrong on them: errors, files that did not load, text running off the side.
//   node tools/shot.mjs '#convert'                  five views: English on a computer (light, dark), Arabic (computer, phone), Turkish (phone)
//   node tools/shot.mjs '#convert' '#graph' ar phone dark     only these: name languages (en tr ar), sizes (pc phone) and modes (light dark), or all
//   node tools/shot.mjs live '#convert'             the live site instead of the files here; staging for the test site
// More words: signed-in (a made-up account; nothing reaches the real one. The tools need it, or you see the sign-in page), plans (the paid plans on, as on the test site), full (the whole page, not one screen), sharp (twice the pixels, for a picture someone will see)
//   do="$('#b-example').click(); $('#b-run').click(); $('#t-forest').click()"   JavaScript (or a file of it) to run first; what it returns is printed
//   until="$('#forest-meta').textContent"   wait until this is true (here: R has drawn the forest plot, not the quick drawing)
//   only="#results"                only this part of the page
//   out=/tmp/somewhere             where the pictures go; sheet.png has all of them together
import fs from 'node:fs';
import path from 'node:path';
import { LIVE, STAGING, loadPlaywright, serve } from './shared.mjs';

const words = process.argv.slice(2), opts = {}, pages = [], named = new Set();
const KNOWN = ['en', 'tr', 'ar', 'pc', 'phone', 'light', 'dark', 'all', 'live', 'staging', 'signed-in', 'plans', 'full', 'sharp'];
for (const w of words) {
  const m = w.match(/^(do|until|only|out)=([\s\S]*)$/);
  if (m) opts[m[1]] = m[2]; else if (w.startsWith('#')) pages.push(w); else if (KNOWN.includes(w)) named.add(w);
  else { console.error(`What is "${w}"? Pages start with #. Words: ${KNOWN.join(' ')}, do= until= only= out=`); process.exit(2); }
}
if (!pages.length) pages.push('#home');
const pick = (list, first) => (named.has('all') ? list : list.filter(x => named.has(x)).length ? list.filter(x => named.has(x)) : [first]);
const some = ['en', 'tr', 'ar', 'pc', 'phone', 'light', 'dark', 'all'].some(w => named.has(w));
const views = some ? pick(['en', 'tr', 'ar'], 'en').flatMap(l => pick(['pc', 'phone'], 'pc').flatMap(s => pick(['light', 'dark'], 'light').map(m => [l, s, m])))
  : [['en', 'pc', 'light'], ['en', 'pc', 'dark'], ['ar', 'pc', 'light'], ['ar', 'phone', 'dark'], ['tr', 'phone', 'light']];
const SIZE = { pc: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } }, out = opts.out || '/tmp/pooled-shots';
fs.mkdirSync(out, { recursive: true });

// The code is given as an expression or as statements; $ finds one element.
const Async = (async () => {}).constructor;
const wrap = code => { const src = fs.existsSync(code) ? fs.readFileSync(code, 'utf8') : code; let body = `return (${src}\n)`; try { new Async(body); } catch { body = src; } return `(async () => { const $ = s => document.querySelector(s); ${body}\n})()`; };
const id = '11111111-1111-4111-8111-111111111111', b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), at = Math.floor(Date.now() / 1000) + 36000;
const user = { id, aud: 'authenticated', email: 'ada@example.com', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: id, exp: at })}.eA`, refresh_token: 'r', token_type: 'bearer', expires_in: 36000, expires_at: at, user };

const away = named.has('live') ? LIVE : named.has('staging') ? STAGING : '', site = away ? { base: away, close() {} } : await serve();
const proxy = process.env.HTTPS_PROXY && { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' };
const browser = await loadPlaywright().chromium.launch(proxy ? { proxy } : {});
let bad = 0; const shots = [];

const look = async (hash, [lang, size, mode]) => {
  const name = `${hash.slice(1).replace(/[^\w-]+/g, '-')}-${lang}-${size}-${mode}`, wrong = [], file = path.join(out, `${name}.png`);
  const context = await browser.newContext({ viewport: SIZE[size], colorScheme: mode, hasTouch: size === 'phone', isMobile: size === 'phone', deviceScaleFactor: named.has('sharp') ? 2 : 1 });
  // The account service is answered here, so a picture never touches anyone's account.
  await context.route(/\.supabase\.co\//, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: r.request().url().includes('/auth/v1/user') ? JSON.stringify(user) : '[]' }));
  if (named.has('signed-in')) await context.addInitScript(s => localStorage.setItem('pooled.auth', s), JSON.stringify(session));
  const page = await context.newPage(); let said;
  page.on('pageerror', e => wrong.push(`error: ${e.message}`));
  page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && wrong.push(`console: ${m.text()}`));
  // On localhost Pooled first looks for its own copy of R, then takes the public one.
  page.on('response', r => r.status() >= 400 && !/localhost:\d+\/(webr|repo)\//.test(r.url()) && wrong.push(`${r.status()}: ${r.url()}`));
  page.on('requestfailed', r => !/ERR_ABORTED/.test(r.failure()?.errorText) && wrong.push(`did not load: ${r.url()}`));
  try {
    await page.goto(`${site.base}/?lang=${lang}${away ? `&x=${Date.now()}` : ''}${named.has('plans') ? '&plans' : ''}${hash}`);
    await page.evaluate(() => document.fonts.ready.then(() => 1)); await page.waitForTimeout(700);
    if (opts.do) said = await page.evaluate(wrap(opts.do));
    if (opts.until) for (const t0 = Date.now(), test = wrap(opts.until); !(await page.evaluate(test).catch(() => false)); await page.waitForTimeout(250)) if (Date.now() - t0 > 90e3) throw new Error('waited 90 seconds for until=');
    if (opts.do || opts.until) await page.waitForTimeout(500);
    const wide = await page.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth <= w ? '' : [...document.querySelectorAll('body *')].map(e => [e, e.getBoundingClientRect()]).map(([e, b]) => [e, b.width && (document.documentElement.dir === 'rtl' ? -b.left : b.right - w)]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e]) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : e.classList[0] ? `.${e.classList[0]}` : '')).join(', ') || 'something'; });
    if (wide) wrong.push(`runs off the side: ${wide}`);
    if (opts.only && !(await page.locator(opts.only).first().isVisible())) throw new Error(`only=${opts.only} is not on the screen (a closed tab?)`);
    if (opts.only) await page.locator(opts.only).first().screenshot({ path: file }); else await page.screenshot({ path: file, fullPage: named.has('full') });
    shots.push([name, file, size]);
  } catch (e) { wrong.push(e.message.split('\n')[0]); }
  if (wrong.length) bad++;
  console.log(`${wrong.length ? '✗' : '✓'} ${hash} ${lang} ${size} ${mode}${said === undefined ? '' : `  → ${JSON.stringify(said).slice(0, 600)}`}`);
  for (const w of [...new Set(wrong)].slice(0, 5)) console.log(`    ${w.slice(0, 250)}`);
  await context.close();
};

const queue = pages.flatMap(p => views.map(v => [p, v])), order = queue.map(([p, v]) => `${p.slice(1).replace(/[^\w-]+/g, '-')}-${v.join('-')}`);
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => { while (queue.length) await look(...queue.shift()); }));
shots.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
if (shots.length > 1) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 600 } });
  await page.setContent(`<body style="margin:12px;display:flex;flex-wrap:wrap;gap:12px;background:#888;font:15px sans-serif">${shots.map(([n, f]) => `<figure style="margin:0"><figcaption>${n}</figcaption><img style="max-height:560px;max-width:860px" src="data:image/png;base64,${fs.readFileSync(f, 'base64')}"></figure>`).join('')}`);
  await page.waitForTimeout(200); await page.screenshot({ path: path.join(out, 'sheet.png'), fullPage: true });
}
await browser.close(); site.close();
console.log(shots.length > 1 ? `All together: ${out}/sheet.png. One by one: ${out}/<page>-<language>-<size>-<mode>.png` : shots.length ? shots[0][1] : 'No picture was made.');
process.exit(bad ? 1 : 0);
