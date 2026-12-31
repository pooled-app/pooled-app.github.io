// Runs Pooled's test pages in a hidden browser and prints one line per page, plus only the checks that failed.
//   node tools/test.mjs                  the quick pages (no R)
//   node tools/test.mjs convert extract  only these pages
//   node tools/test.mjs "plots?cdn"      a page with options
// Needs Playwright: npm i -g playwright, or set PLAYWRIGHT to its folder.
import fs from 'node:fs';
import path from 'node:path';
import { root, loadPlaywright, serve, filesNow, passedFile } from './shared.mjs';

const quick = ['tour', 'graph', 'pages', 'results', 'projects', 'owner', 'article', 'articles', 'checks', 'compare', 'irr', 'convert', 'convert-page', 'count', 'dta', 'extract', 'feedback', 'many-rows', 'own', 'paper', 'patients', 'pdf', 'plans', 'reader', 'sheets', 'stats', 'account', 'sign-in'];   // the slow ones first, so none is left to the end
const args = process.argv.slice(2), pages = args.length ? args : quick;
const minutes = Number(process.env.MINUTES || 10), atOnce = Number(process.env.AT_ONCE || 4), showFails = 10;

const { base, close } = await serve();
const cut = s => String(s).replace(/\s+/g, ' ').slice(0, +process.env.CUT || 200);
let bad = 0;
const before = args.length ? '' : filesNow();

const run = async (browser, name) => {
  const [file, query = ''] = name.split('?'), t0 = Date.now(), errors = [];
  const where = file === 'all' ? 'tests.html' : `tests/${file}.html`;
  if (!fs.existsSync(path.join(root, where))) { bad++; return console.log(`✗ ${name}: there is no ${where}`); }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await context.newPage();
  page.on('pageerror', e => errors.push(cut(e.message)));
  let sum = '', fails = [];
  try {
    await page.goto(`${base}/${where}${query && '?' + query}`);
    // tests.html counts up as it goes and says DONE at the end; convert.html?r has a second line for the methods that run in R.
    await page.waitForFunction(() => {
      const text = id => document.getElementById(id)?.textContent || '', sum = text('sum'), r = text('r');
      return /\d+ passed, \d+ failed/.test(sum) && (/DONE/.test(sum) || !/failed of \d/.test(sum)) && (!/^R methods/.test(r) || /DONE|open with/.test(r));
    }, null, { timeout: minutes * 60e3 });
  } catch { errors.unshift(`did not finish in ${minutes} minutes`); }
  sum = await page.evaluate(() => ['sum', 'r'].map(id => document.getElementById(id)?.textContent || '').filter(t => /\d+ passed/.test(t)).join(' ')).catch(() => '');
  fails = await page.evaluate(() => [...(window.convertR?.fails ?? []), ...(window.pageResult?.fails ?? [...document.querySelectorAll('#t tr')].filter(r => r.querySelector('td') && r.cells[r.cells.length - 1].textContent.trim() !== 'pass').map(r => [...r.cells].map(c => c.textContent)))].map(f => [].concat(f).join(' | '))).catch(() => []);
  const failed = sum ? [...sum.matchAll(/(\d+) failed/g)].reduce((n, m) => n + Number(m[1]), 0) : 1, ok = !failed && !/did not finish/.test(errors[0] || '');
  if (!ok) bad++;
  console.log(`${ok ? '✓' : '✗'} ${name}: ${cut(sum) || 'no result'} (${Math.round((Date.now() - t0) / 1000)} s)`);
  if (!ok) { for (const e of errors.slice(0, 3)) console.log(`    error: ${e}`); for (const f of fails.slice(0, showFails)) console.log(`    ${cut(f)}`); if (fails.length > showFails) console.log(`    … and ${fails.length - showFails} more`); }
  await context.close();
};

const browser = await loadPlaywright().chromium.launch(), queue = [...pages];
await Promise.all(Array.from({ length: Math.min(atOnce, queue.length) }, async () => { while (queue.length) await run(browser, queue.shift()); }));
await browser.close(); close();
if (before && !bad && before === filesNow()) fs.writeFileSync(passedFile(), before);   // publish.mjs reads it, so the same files are not tested twice
process.exit(bad ? 1 : 0);
