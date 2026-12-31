// Checks the Learn notes without a browser, in a few seconds. tools/publish.mjs runs it before every publish.
//   node tools/validate/learn-check.mjs [folder of the reference library]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { TRY, PATHS } from '../../assets/learn.js';
import { SOURCES, ALIASES, RELATED, TOUR } from '../../assets/learn-more.js';
import { SCENARIOS } from '../../assets/scenarios.js';
import { TESTS } from '../../assets/stats.js';
import { TOURS } from '../../assets/tours.js';

const root = path.resolve(import.meta.dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), bad = [], SITE = 'https://pooled-app.github.io/';
const index = read('index.html'), articles = read('assets/learn-articles.html'), toc = [...index.matchAll(/<li><a href="#learn\/([^"]+)" data-to="([^"]+)">/g)], ids = toc.map(m => m[2]), known = new Set(ids);
const words = Object.fromEntries(await Promise.all(['tr', 'ar'].map(async l => [l, (await import(`../../assets/i18n/${l}.js`)).default])));

// 1. Every note: in the contents, with sources, other names, related notes, and buttons that lead somewhere.
const arts = [...articles.matchAll(/<article id="([^"]+)">([\s\S]*?)<\/article>/g)];
if (arts.map(a => a[1]).join() !== ids.join()) bad.push('the contents in index.html and the notes differ, or stand in another order');
if (toc.some(m => m[1] !== m[2])) bad.push('a line of the contents leads to another note');
for (const id of ids) {
  if (!SOURCES[id]?.length) bad.push(`${id}: no sources`); if (!ALIASES[id]) bad.push(`${id}: no other names for the search`);
  if ((RELATED[id] || '').split(' ').filter(x => known.has(x) && x !== id).length !== 3) bad.push(`${id}: needs three related notes`);
  const [kind, to] = TRY[id] || [];
  if (kind === 'stats' ? Object.keys(to).some(x => !TESTS.some(y => y.id === x)) : kind === 'convert' || kind === 'page' ? !to : kind && !SCENARIOS[kind]) bad.push(`${id}: its button leads nowhere`);
  if (TOUR[id] && !TOURS[TOUR[id]]) bad.push(`${id}: no tour called ${TOUR[id]}`);
}
for (const [name, o] of Object.entries({ TRY, SOURCES, ALIASES, RELATED, TOUR })) for (const id of Object.keys(o)) if (!known.has(id)) bad.push(`${name}: no note called ${id}`);
for (const id of PATHS.flatMap(p => p[2].split(' '))) if (!known.has(id)) bad.push(`a reading path names ${id}`);

// 2. Links to notes from anywhere on the site.
const code = [...fs.readdirSync(path.join(root, 'assets')).filter(f => /\.(js|html)$/.test(f)).map(f => `assets/${f}`), 'index.html', 'tools/guides/text.py', ...fs.readdirSync(path.join(root, 'tools/i18n')).map(f => `tools/i18n/${f}`)];
for (const f of code) for (const m of read(f).matchAll(/data-note="([\w-]+)"|#learn\/([\w-]+)/g)) if (!known.has(m[1] || m[2]) && m[2] !== 'all') bad.push(`${f}: a link to ${m[1] || m[2]}`);

// 3. Wording, and a translation of every text.
for (const [, id, html] of arts) {
  if (id !== 'wording' && /statistically significant|is significant\b|become significant/i.test(html)) bad.push(`${id}: says "significant" (see the note wording)`);
  for (const [, , x] of html.matchAll(/<(h2|p)[^>]*>([\s\S]*?)<\/\1>/g)) for (const l of ['tr', 'ar']) if (!words[l][x.replace(/\s+/g, ' ').trim()]) bad.push(`${id}: no ${l} for "${x.trim().slice(0, 50)}"`);
}

// 4. The pages for search engines: up to date, and each address of the sitemap there, naming itself and its two other languages.
const built = spawnSync(process.execPath, ['tools/guides/build-learn.mjs', '--check'], { cwd: root, encoding: 'utf8' }); if (built.status) bad.push(`${(built.stdout + built.stderr).trim()}\n  Run: node tools/guides/build-learn.mjs`);
const map = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
if (map.length !== new Set(map).size || ids.some(id => ['', 'tr/', 'ar/'].some(d => !map.includes(`${SITE}${d}learn/${id}/`)))) bad.push('sitemap.xml: a note is missing or named twice');
for (const url of map) {
  const at = url.slice(SITE.length), file = `${at}index.html`; if (!fs.existsSync(path.join(root, file))) { bad.push(`sitemap.xml: ${at} does not exist`); continue; }
  const s = read(file), [, lang = 'en', rest] = /^(?:(tr|ar)\/)?(.*)$/.exec(at), has = x => s.includes(x);
  if (!has(`<link rel="canonical" href="${url}">`) || !has(`<html lang="${lang}"`) || [['en', ''], ['tr', 'tr/'], ['ar', 'ar/'], ['x-default', '']].some(([l, d]) => !has(`hreflang="${l}" href="${SITE}${d}${rest}"`))) bad.push(`${file}: its address, language or hreflang is wrong`);
  if (at.includes('learn/')) {
    try { JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(s)[1]); } catch { bad.push(`${file}: its data for search engines cannot be read`); }
    for (const m of s.matchAll(/href="\/([^"?#]*)[^"]*"/g)) if (!fs.existsSync(path.join(root, m[1].endsWith('/') || !m[1] ? `${m[1]}index.html` : m[1]))) bad.push(`${file}: a link to /${m[1]}`);
  }
}

// 5. The versions of the R packages the site carries, against the reference library, which is not in this repository.
const lib = process.argv[2] && path.join(process.argv[2], 'r-packages.md');
if (lib && fs.existsSync(lib)) {
  const said = fs.readFileSync(lib, 'utf8'), own = Object.values((await import('../../assets/r/index.js')).default).find(o => typeof o.meta === 'string');
  for (const p of ['meta', 'netmeta', 'metafor', 'RTSA', 'lme4', 'estmeansd', 'metaBLUE']) if (!said.includes(`${p} ${own[p]}`)) bad.push(`r-packages.md does not name ${p} ${own[p]}, which the site carries`);
}

console.log(bad.length ? `✗ Learn notes:\n  ${bad.join('\n  ')}` : `✓ Learn: ${ids.length} notes and ${map.length} addresses in the sitemap`); process.exit(bad.length ? 1 : 0);
