// Where things are, so nobody has to read a big file to find a place in it. Made from the files each time, so it is never out of date.
//   node tools/map.mjs                  the big files, and what each one is
//   node tools/map.mjs app.js           its parts: line numbers, size, and the functions in each
//   node tools/map.mjs "forest plot"    every part, function and README line with those words
import fs from 'node:fs';
import path from 'node:path';
import { root, git } from './shared.mjs';

const BIG = 40e3, made = /^assets\/(i18n|r|vendor)\/|^assets\/ggforest\.js|^tests\/(convert|graph|pdf)\/|^(tr|ar)\/|^sitemap/;
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const files = git(['ls-files', '-co', '--exclude-standard']).split('\n').filter(f => /\.(js|mjs|css|html|txt|md|py|R|sql|ts)$/.test(f) && !made.test(f) && fs.existsSync(path.join(root, f)));
const readme = read('README.md').split('\n').filter(l => l.startsWith('| `')).map(l => l.split(' | ')).map(([a, b]) => [a.slice(2), b.replace(/ \|$/, '')]);
const about = f => readme.find(([names]) => names.includes(`\`${f}\``))?.[1] || read(f).split('\n', 12).map(l => l.match(/^(?:\/\/|#+|<title>) ?([^!-].{15,})/)?.[1].replace(/<.*/, '')).find(Boolean) || '';

// What starts a part of each kind of file, and what is worth naming inside it.
const strip = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const heads = {
  js: l => l.match(/^\s*\/\/\s*-{2,}\s*(.+?)[\s-]*$/)?.[1],
  css: l => l.match(/^\/\*[\s=-]*(.+?)[\s=-]*(\*\/|$)/)?.[1],
  html: l => l.match(/^\s*\/\/\s*-{2,}\s*(.+?)[\s-]*$/)?.[1] || l.match(/^<section class="view" data-view="(\w+)"/)?.[1]?.replace(/^/, '#') || l.match(/^<(dialog id="[\w-]+"|header|footer|script)/)?.[1],
  txt: l => l.match(/^# (.+)/)?.[1], md: l => l.match(/^#+ (.+)/)?.[1], py: l => l.match(/^# -{2,}\s*(.+?)[\s-]*$/)?.[1], R: l => l.match(/^#+ ?-{2,}\s*(.+?)[\s-]*$/)?.[1], sql: l => l.match(/^-- ?-{2,}\s*(.+?)[\s-]*$/)?.[1],
};
const code = l => l.match(/^(?: {2})?(?:export )?(?:default )?(?:async )?function\*? (\w+)/)?.[1] || l.match(/^(?: {2})?(?:export )?const (\w+) = (?:async )?(?:\([^=]*\)|\w+) =>/)?.[1] || l.match(/^export (?:const|let|class) (\w+)/)?.[1];
const names = {
  js: code, html: l => code(l) || l.match(/^await step\((['"`])(.+?)\1/)?.[2] || strip(l.match(/<h[2-4]\b.*?<\/h[2-4]>/)?.[0] || ''), css: () => '', txt: () => '', md: () => '',
  py: l => l.match(/^(?:def|class) (\w+)/)?.[1], R: l => l.match(/^([\w.]+) *<- *function/)?.[1], sql: l => l.match(/^create (?:or replace )?(?:function|table|policy)(?: if not exists)? ("[^"]+"|[\w.]+)/i)?.[1],
};
const parts = f => {
  const kind = path.extname(f).slice(1).replace(/^(mjs|ts)$/, 'js'), lines = read(f).split('\n'), out = [{ title: '(start)', from: 1, size: 0, names: [] }];
  lines.forEach((l, i) => {
    const title = heads[kind](l), name = title ? '' : names[kind](l);
    if (title) out.push({ title, from: i + 1, size: 0, names: [] });
    const now = out[out.length - 1]; now.size += Buffer.byteLength(l) + 1; now.to = i + 1; if (name) now.names.push([name, i + 1]);
  });
  return out.filter(p => p.to && (p.size > 200 || p.names.length || p.title !== '(start)'));
};
const kb = n => `${(n / 1000).toFixed(n < 9950 ? 1 : 0)} KB`;

const ask = process.argv.slice(2).join(' ').trim(), low = ask.toLowerCase();
const file = files.find(f => f.toLowerCase() === low) || files.find(f => f.toLowerCase() === `assets/${low}`) || files.find(f => path.basename(f).toLowerCase() === low);
if (!ask) {
  for (const [f, n] of files.map(f => [f, fs.statSync(path.join(root, f)).size]).filter(x => x[1] > BIG).sort((a, b) => b[1] - a[1])) console.log(`${f}  ${kb(n)}  ${cut(about(f), 110)}`);
  console.log('\nFor the parts of one: node tools/map.mjs app.js. To find something: node tools/map.mjs "forest plot"');
} else if (file) {
  console.log(`${file}  ${cut(about(file), 200)}`);
  for (const p of parts(file)) console.log(`${p.from}-${p.to}  ${kb(p.size)}  ${cut(p.title, 100)}${p.names.length ? `: ${p.names.map(([n, at]) => `${cut(n, 60)} ${at}`).join(', ')}` : ''}`);
} else {
  const words = low.split(/\s+/), has = s => words.every(w => s.toLowerCase().includes(w)), found = [];
  for (const [names, text] of readme) if (has(names + text)) found.push(`README  ${names}  ${cut(text, 160)}`);
  for (const f of files) for (const p of parts(f)) {
    if (has(p.title)) found.push(`${f}:${p.from}-${p.to}  ${cut(p.title, 100)}`);
    for (const [n, at] of p.names) if (has(n)) found.push(`${f}:${at}  ${n}`);
  }
  console.log(found.slice(0, 40).join('\n') || `Nothing is called "${ask}". Search the text itself: grep -rn`);
  if (found.length > 40) console.log(`… and ${found.length - 40} more: add a word`);
}
