// Puts the committed work on the live site, with the checks that every publish needs.
//   node tools/publish.mjs       checks only: what would go live, and whether it is ready
//   node tools/publish.mjs go    the same checks, then pushes to main and waits until the live site serves these files
// A push to main is live at once: "go" only after the owner of the site has said yes.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { root, git, LIVE, filesNow, passedFile } from './shared.mjs';

const go = process.argv[2] === 'go', stop = why => { console.log(`✗ ${why}`); process.exit(1); };
git(['fetch', '-q', 'origin', 'main']);
const main = git(['rev-parse', 'origin/main']), commits = git(['log', '--format=%x20 %h %s', '--no-merges', 'origin/main..HEAD']);
const files = git(['diff', '--name-only', '--diff-filter=d', 'origin/main...HEAD']).split('\n').filter(Boolean);
if (!commits) stop(git(['status', '--porcelain']) ? 'Nothing is committed yet' : 'Nothing new: main has all of this already');
console.log(`Would go live:\n  ${commits}\n  ${files.length} files: ${files.slice(0, 12).join(', ')}${files.length > 12 ? ' …' : ''}`);

if (git(['status', '--porcelain'])) stop('Some changes are not committed: git status');
if (git(['merge-base', 'origin/main', 'HEAD']) !== main) stop(`main has moved on:\n  ${git(['log', '--format=%x20 %h %s', '--no-merges', 'HEAD..origin/main'])}\n  Run: git merge origin/main && ${process.platform === 'win32' ? 'py -3' : 'python3'} tools/build_i18n.py   (when only assets/i18n/*.js clash, that rebuild is the answer), commit, and start again`);
execFileSync(...(process.platform === 'win32' ? ['py', ['-3', 'tools/build_i18n.py']] : ['python3', ['tools/build_i18n.py']]), { cwd: root, stdio: 'pipe' });
execFileSync(process.execPath, ['tools/guides/build-learn.mjs'], { cwd: root, stdio: 'pipe' });
if (git(['status', '--porcelain'])) stop('The translations or the pages of the notes were not built. They are now: commit assets/i18n, tr, ar and learn, and start again');
const notes = spawnSync(process.execPath, ['tools/validate/learn-check.mjs'], { cwd: root, encoding: 'utf8' }); if (notes.status) stop(notes.stdout + notes.stderr);
console.log('✓ committed, on top of main, translations built');
if (fs.existsSync(passedFile()) && fs.readFileSync(passedFile(), 'utf8') === filesNow()) console.log('✓ the quick tests passed on exactly these files');
else {
  console.log('… running the quick tests (about a minute)');
  const t = spawnSync(process.execPath, [path.join(root, 'tools/test.mjs')], { encoding: 'utf8' });
  if (t.status) stop(`The quick tests failed:\n${(t.stdout + t.stderr).split('\n').filter(l => !l.startsWith('✓')).join('\n')}`);
  console.log('✓ the quick tests passed');
}
if (!go) { console.log('Ready. After a yes: node tools/publish.mjs go'); process.exit(0); }

const branch = git(['branch', '--show-current']);
if (branch && branch !== 'main') git(['push', '-q', '-u', 'origin', branch]);
git(['push', '-q', 'origin', 'HEAD:main']);   // refused if main moved meanwhile, never forced
console.log(`✓ pushed ${git(['rev-parse', '--short', 'HEAD'])} to main`);
// curl, not fetch: it uses the proxy of a cloud thread by itself.
const isLive = f => { const r = spawnSync('curl', ['-sfL', '-m', '30', `${LIVE}/${encodeURI(f)}?x=${Date.now()}`], { maxBuffer: 1e8 }); return r.status === 0 && r.stdout.equals(git1(f)); };
const git1 = f => execFileSync('git', ['show', `HEAD:${f}`], { cwd: root, maxBuffer: 1e8 });
let left = files.filter(f => !/(^|\/)[._]/.test(f));   // GitHub Pages does not serve files whose names start with a dot; _headers is Cloudflare's
for (const t0 = Date.now(); (left = left.filter(f => !isLive(f))).length; await new Promise(ok => setTimeout(ok, 5000))) if (Date.now() - t0 > 5 * 60e3) stop(`Pushed, but after 5 minutes the live site still has other copies of: ${left.slice(0, 8).join(', ')}`);
console.log(`✓ live: the site serves exactly these files. Now look at the page you changed: node tools/shot.mjs live '#…'`);
