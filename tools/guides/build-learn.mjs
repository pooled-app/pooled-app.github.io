// Writes a page for every Learn note, and one with all of them, in three languages: learn/, tr/learn/, ar/learn/. Search
// engines do not see #learn/funnel as a page of its own. Everything comes from the site itself: the notes
// (assets/learn-articles.html), their pictures, sources and buttons (assets/learn*.js), translations (tools/i18n).
//   node tools/guides/build-learn.mjs           write them, then the other guide pages and sitemap.xml (build.py)
//   node tools/guides/build-learn.mjs --check   only say whether they are up to date
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { TRY, pictureOf } from '../../assets/learn.js';
import { SOURCES, HB, RELATED } from '../../assets/learn-more.js';
import { drawPictures } from '../../assets/learn-pictures.js';
import { drawStatsPictures } from '../../assets/learn-stats.js';
import { HERO } from '../../assets/scenarios.js';

const root = path.resolve(import.meta.dirname, '../..'), SITE = 'https://pooled-app.github.io', read = f => fs.readFileSync(path.join(root, f), 'utf8');
const LANGS = [['en', 'English', ''], ['tr', 'Türkçe', 'tr/'], ['ar', 'العربية', 'ar/']];
const WORDS = { en: {}, tr: (await import('../../assets/i18n/tr.js')).default, ar: (await import('../../assets/i18n/ar.js')).default };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0').replace(/\s+/g, ' ').trim();
const index = read('index.html'), guides = JSON.parse(read('tools/guides/notes.json'));

const groups = index.split('<div class="tg" ').slice(1).map(g => ({ title: /class="tg-h">(.*?)</.exec(g)[1], notes: [...g.matchAll(/data-to="([^"]+)"><span class="tn">(\d+)<.*?class="tt">(.*?)<\/span><span class="td">(.*?)<\/span>/g)].map(m => ({ id: m[1], n: m[2], name: m[3], line: m[4] })) }));
const notes = groups.flatMap(g => g.notes.map(n => ({ ...n, group: g.title }))), by = Object.fromEntries(notes.map(n => [n.id, n]));
for (const [, id, html] of read('assets/learn-articles.html').matchAll(/<article id="([^"]+)">([\s\S]*?)<\/article>/g)) by[id].html = html;

function page(code, { slug, title, desc, crumbs, body, ld }) {
  const [, , folder] = LANGS.find(l => l[0] === code), t = s => WORDS[code][s] ?? s, url = `${SITE}/${folder}${slug}`, home = folder ? `/${folder}` : '/?lang=en';
  const alternates = [...LANGS.map(([c, , d]) => [c, d]), ['x-default', '']].map(([c, d]) => `<link rel="alternate" hreflang="${c}" href="${SITE}/${d}${slug}">`).join('\n');
  const list = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(at ? { item: SITE + at } : {}) })) };
  const fonts = code === 'ar' ? 'IBM+Plex+Sans+Arabic:wght@400;500;600&amp;family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400&amp;family=Noto+Naskh+Arabic:wght@400;500' : 'IBM+Plex+Sans:wght@400;500;600&amp;family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400';
  return `<!DOCTYPE html>
<!-- Written by tools/guides/build-learn.mjs: do not edit by hand. -->
<html lang="${code}" dir="${code === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Pooled">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
${alternates}
<meta name="theme-color" content="#fbf9f5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121317" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${fonts}&amp;display=swap">
<link rel="stylesheet" href="/assets/guides/guide.css">
<link rel="stylesheet" href="/assets/guides/learn.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [ld(url), list] }).replace(/</g, '\\u003c')}</script>
<script>
/* Light or dark: apply the saved choice before the page draws, so it never flashes. */
(function () { try { var m = localStorage.getItem('pooled.mode'); if (m === 'light' || m === 'dark') document.documentElement.dataset.theme = m; } catch (e) {} })();
</script>
<script type="module" src="/assets/config.js"></script>
</head>
<body>
<header>
<a class="brand" href="${home}"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4l10 10-10 10L4 14z"/></svg>Pooled</a>
<nav aria-label="${esc(t('Language'))}">${LANGS.map(([c, name, d]) => `<a href="/${d}${slug}" lang="${c}" hreflang="${c}"${c === code ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
</header>
<main class="doc">
${body(t, home, folder)}
</main>
<footer><a href="${home}">${t('Pooled: free meta-analysis in your browser')}</a><a href="${home}#about">${t('How Pooled is checked')}</a></footer>
</body>
</html>
`;
}
const maker = { '@type': 'Organization', name: 'Pooled', url: `${SITE}/` };
// Whole sentences or words up to about 155 characters, which is what a search result shows.
const short = s => (s.length <= 155 ? s : `${s.slice(0, 154).replace(/\s+\S*$/, '').replace(/[,;:،]$/, '')}…`);

const files = {};
for (const [code, , folder] of LANGS) {
  const t = (s, vars = {}) => (WORDS[code][s] ?? s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? (code === 'ar' ? `\u2068${vars[k]}\u2069` : vars[k]) : m)), words = x => esc(t(x));
  const pictures = { ...drawPictures(HERO, words), ...drawStatsPictures(words) }, at = id => `/${folder}learn/${id}/`, link = id => `<a href="${at(id)}">${t(by[id].name)}</a>`;
  const top = [['Pooled', `/${folder}`], [plain(t('Learn')), `/${folder}learn/`]];
  notes.forEach((n, i) => {
    const parts = [...n.html.matchAll(/<(h2|p)( class="do")?>([\s\S]*?)<\/\1>/g)].map(([, tag, cls, x]) => ({ tag, cls: cls || '', x: t(x.replace(/\s+/g, ' ').trim()) })), head = parts.shift(), p = pictures[n.id];
    const [kind, to, name] = TRY[n.id] || [], home = folder ? `/${folder}` : '/?lang=en', btn = (hash, label) => `<a class="btn" href="${home}#${hash}">${esc(label)}</a>`;
    const tries = !kind ? '' : kind === 'page' ? btn(to, t('Open {page}', { page: t(name) })) : kind === 'stats' ? Object.entries(to).map(([k, x]) => btn(`stats/${k}`, t('Try it: {test}', { test: t(x) }))).join(' ') : kind === 'convert' ? btn(`convert/calc/${to}`, t('Try it in the calculator')) : btn(`analyze/${kind}/example`, t('Try it with published data'));
    const guide = Object.keys(guides).filter(g => guides[g].includes(n.id)).map(g => { const x = new RegExp(`href="/${g}/">(.*?)<`).exec(index)[1]; return `<p class="rel"><b>${t('Step-by-step guide')}</b> <a href="/${folder}${g}/">${t(x)}</a></p>`; }).join('');
    const step = (o, cls, word) => (o ? `<a class="${cls}" href="${at(o.id)}"><span>${t(word)}</span> ${t(o.name)}</a>` : '');
    const desc = short(`${plain(t(n.line))} ${plain(parts[0].x)}`), headline = plain(head.x);
    files[`${folder}learn/${n.id}/index.html`] = page(code, {
      slug: `learn/${n.id}/`, title: `${headline} · ${plain(t('Learn'))} · Pooled`, desc, crumbs: [...top, [plain(t(n.group)), `/${folder}learn/#${groups.findIndex(g => g.title === n.group) + 1}`], [headline]],
      ld: url => ({ '@type': 'Article', headline, description: desc, inLanguage: code, image: `${SITE}/og.png`, author: maker, publisher: maker, mainEntityOfPage: url, isPartOf: { '@type': 'CollectionPage', name: `${plain(t('Learn'))} · Pooled`, url: `${SITE}/${folder}learn/` } }),
      body: () => `<nav class="crumbs" aria-label="${esc(t('Contents'))}"><a href="/${folder}learn/">${t('Learn')}</a> <a href="/${folder}learn/#${groups.findIndex(g => g.title === n.group) + 1}">${t(n.group)}</a></nav>
<article>
<h1>${head.x}</h1>
<p class="lede">${t(n.line)}</p>
<figure class="lf" aria-label="${esc(p.title ? t(p.title) : plain(t(n.name)))}">${pictureOf(p, t, esc)}</figure>
${parts.map(x => `<${x.tag}${x.cls}>${x.x}</${x.tag}>`).join('\n')}
<p class="try">${tries}${tries ? ' ' : ''}<a href="${home}#learn/${n.id}">${t('Read this note in Pooled')}</a></p>
${tries ? `<p class="fine">${t(kind === 'convert' ? 'Free, with no account. Your data stays in your browser.' : 'Free, with a Pooled account. Your data stays in your browser.')}</p>\n` : ''}<p class="src"><b>${t('Sources')}</b> ${SOURCES[n.id].map(([a, b]) => (b.startsWith('http') ? `<a href="${b}"><bdi>${esc(a)}</bdi></a>` : `<a href="${HB}${a}">${esc(t('Cochrane Handbook, {x}', { x: b }))}</a>`)).join(' ')}</p>
<p class="rel"><b>${t('Related notes')}</b> ${RELATED[n.id].split(' ').map(link).join(' ')}</p>${guide}
</article>
<nav class="turn" aria-label="${esc(t('Previous and next note'))}">${step(notes[i - 1], 'back', 'Previous')}${step(notes[i + 1], 'on', 'Next')}</nav>`,
    });
  });
  const title = t('Meta-analysis and statistics in plain words'), desc = t('{n} short notes with pictures: forest plots, heterogeneity, funnel plots, networks, diagnostic accuracy, and everyday tests from the t test to Cox regression.', { n: notes.length });
  files[`${folder}learn/index.html`] = page(code, {
    slug: 'learn/', title: `${title} · Pooled`, desc, crumbs: top, ld: url => ({ '@type': 'CollectionPage', name: title, description: desc, inLanguage: code, url, publisher: maker }),
    body: (_, home) => `<h1>${title}</h1>
<p class="lede">${desc}</p>
<a class="btn" href="${home}#learn">${t('Search the notes in Pooled')}</a>
${groups.map((g, i) => `<h2 id="${i + 1}">${t(g.title)}</h2>\n<ul class="next">${g.notes.map(n => `<li><a href="${at(n.id)}">${t(n.name)}<small>${t(n.line)}</small></a></li>`).join('')}</ul>`).join('\n')}`,
  });
}
// The look of the pictures and of the notes: the same rules as on the site.
const css = read('assets/site.css').split('\n').filter(l => /^(\.doc (article )?)?\.(lf|do)\b/.test(l) || /^@media[^{]*\{\.lf\{/.test(l)).join('\n');
files['assets/guides/learn.css'] = `/* Written by tools/guides/build-learn.mjs: the first part is copied from site.css, the second stands in build-learn.mjs. */
:root{--r:6px;--rule-2:light-dark(#ebe6dc,#25272d);--acc-soft:light-dark(#f4e3e2,#3a2225)}
${css}
main.doc{max-width:900px}:root[lang=ar] .doc .do{font-style:normal}
.doc article>*{max-width:760px}.doc h1{font-size:clamp(32px,4.6vw,50px);max-width:24ch}.doc figure.lf{overflow:visible;background:var(--sheet)}.doc .lf li{margin:0}.doc .lf li::marker{content:none}.doc .lf p{max-width:none}
.crumbs{display:flex;flex-wrap:wrap;gap:4px 10px;margin-bottom:18px;font-size:15px;color:var(--mute)}.crumbs a{padding-block:6px}.crumbs a+a::before{content:"/";display:inline-block;margin-inline-end:10px;color:var(--rule)}
.doc .try{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:24px}.doc .try .btn{margin:0}
.src,.rel{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;font-size:15px;color:var(--mute)}.rel a,.src a{padding-block:5px}.src b,.rel b{font-weight:600}
.turn{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:36px;max-width:760px}.turn a{padding:14px 18px;border:1px solid var(--rule);border-radius:var(--r);font:500 19px/1.3 var(--serif);text-decoration:none}.turn a:hover{border-color:var(--acc)}.turn span{display:block;margin-bottom:4px;font:500 13px var(--sans);color:var(--mute)}.turn .on{text-align:end}
.next small{display:block;margin-top:3px;font:400 14.5px/1.4 var(--sans);color:var(--mute)}
`;

const old = Object.keys(files).filter(f => !fs.existsSync(path.join(root, f)) || read(f) !== files[f]);
const gone = ['learn', 'tr/learn', 'ar/learn'].flatMap(d => (fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d), { withFileTypes: true }).filter(x => x.isDirectory() && !by[x.name]).map(x => `${d}/${x.name}`) : []));
const py = process.platform === 'win32' ? ['py', ['-3']] : ['python3', []], guide = a => spawnSync(py[0], [...py[1], path.join(root, 'tools/guides/build.py'), ...a], { encoding: 'utf8' });
if (process.argv.includes('--check')) {
  const g = guide(['--check']), bad = [...old, ...gone.map(x => `${x} (no such note)`)]; if (g.status) bad.push(g.stderr.trim());
  if (bad.length) { console.log(`Not up to date: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ` and ${bad.length - 8} more` : ''}`); process.exit(1); }
} else {
  for (const f of old) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), files[f]); }
  const g = guide([]); if (g.status) { console.error(g.stderr); process.exit(1); }
  console.log(`${old.length} of ${Object.keys(files).length} files written${gone.length ? `. Not a note any more, remove by hand: ${gone.join(', ')}` : ''}\n${g.stdout.trim()}`);
}
