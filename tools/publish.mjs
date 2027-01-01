// Puts the committed work on the live site, with the checks that every publish needs.
//   node tools/publish.mjs       checks only: what would go live, and whether it is ready
//   node tools/publish.mjs staging   puts it on the test site, joined with what others are trying there, and waits until that serves it. Needs no yes. Takes 2 to 4 minutes
//   node tools/publish.mjs go    the same checks, then pushes to main and waits until the live site serves these files
// A push to main is live at once: "go" only after the owner of the site has said yes.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { root, git, LIVE, STAGING, filesNow, passedFile } from './shared.mjs';

const word = process.argv[2], go = word === 'go', stop = why => { console.log(`✗ ${why}`); process.exit(1); };
if (word && !['go', 'staging'].includes(word)) stop(`What is "${word}"? Nothing, "staging" or "go"`);
const py = process.platform === 'win32' ? ['py', '-3'] : ['python3'];
const where = dir => (dir === root ? '' : ' with this work and the others\' on staging together');
const run = (dir, cmd, ...args) => { const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8' }); if (r.status) stop(`${args.join(' ')} failed${where(dir)}:\n${r.stdout}${r.stderr}`); };
const build = dir => { run(dir, ...py, 'tools/build_i18n.py'); run(dir, process.execPath, 'tools/guides/build-learn.mjs'); };
const test = dir => {
  console.log('… running the quick tests (about a minute)');
  const t = spawnSync(process.execPath, [path.join(dir, 'tools/test.mjs')], { encoding: 'utf8' });
  if (t.status) stop(`The quick tests failed${where(dir)}:\n${(t.stdout + t.stderr).split('\n').filter(l => !l.startsWith('✓')).join('\n')}`);
  console.log('✓ the quick tests passed');
};
// Waits until the site serves the files of this commit, `times` looks in a row: for a minute after a push some of Cloudflare's servers still give the old ones.
// curl, not fetch: it uses the proxy of a cloud thread by itself.
const serves = async (site, files, commit, times) => {
  const blob = f => execFileSync('git', ['show', `${commit}:${f}`], { cwd: root, maxBuffer: 1e8 });
  const same = f => { const r = spawnSync('curl', ['-sfL', '-m', '30', `${site}/${encodeURI(f)}?x=${Date.now()}`], { maxBuffer: 1e8 }); return r.status === 0 && r.stdout.equals(blob(f)); };
  const all = files.filter(f => !/(^|\/)[._]/.test(f));   // GitHub Pages does not serve files whose names start with a dot; _headers is Cloudflare's
  for (let t0 = Date.now(), seen = 0, left = all; ; await new Promise(ok => setTimeout(ok, 5000))) {
    left = (left.length ? left : all).filter(f => !same(f));
    seen = left.length ? 0 : seen + 1;
    if (seen >= times) return;
    if (Date.now() - t0 > 5 * 60e3) stop(`Pushed, but after 5 minutes ${site} still has other copies of: ${left.slice(0, 8).join(', ') || 'some files, now and then'}\n  The job that copies them: https://github.com/pooled-app/pooled-app.github.io/actions`);
  }
};
git(['fetch', '-q', 'origin', 'main']);
const main = git(['rev-parse', 'origin/main']), commits = git(['log', '--format=%x20 %h %s', '--no-merges', 'origin/main..HEAD']);
const files = git(['diff', '--name-only', '--diff-filter=d', 'origin/main...HEAD']).split('\n').filter(Boolean);
if (!commits) stop(git(['status', '--porcelain']) ? 'Nothing is committed yet' : 'Nothing new: main has all of this already');
console.log(`Would go live:\n  ${commits}\n  ${files.length} files: ${files.slice(0, 12).join(', ')}${files.length > 12 ? ' …' : ''}`);

if (git(['status', '--porcelain'])) stop('Some changes are not committed: git status');
if (git(['merge-base', 'origin/main', 'HEAD']) !== main) stop(`main has moved on:\n  ${git(['log', '--format=%x20 %h %s', '--no-merges', 'HEAD..origin/main'])}\n  Run: git merge origin/main && ${py.join(' ')} tools/build_i18n.py   (when only assets/i18n/*.js clash, that rebuild is the answer), commit, and start again`);
build(root);
if (git(['status', '--porcelain'])) stop('The translations or the pages of the notes were not built. They are now: commit assets/i18n, tr, ar and learn, and start again');
const notes = spawnSync(process.execPath, ['tools/validate/learn-check.mjs'], { cwd: root, encoding: 'utf8' }); if (notes.status) stop(notes.stdout + notes.stderr);
console.log('✓ committed, on top of main, translations built');

if (word === 'staging') {
  // In a folder of its own, so this one stays as it is.
  git(['fetch', '-q', 'origin', 'staging']);
  const dir = path.join(os.tmpdir(), `pooled-staging-${process.pid}`), at = (...a) => git(['-C', dir, ...a]), before = git(['rev-parse', 'origin/staging']), name = git(['branch', '--show-current']) || git(['rev-parse', '--short', 'HEAD']);
  const tidy = () => spawnSync('git', ['worktree', 'remove', '--force', dir], { cwd: root });
  process.on('exit', tidy);
  git(['worktree', 'add', '-q', '--detach', dir, before]);
  const merge = spawnSync('git', ['merge', '-q', '--no-ff', '--no-commit', git(['rev-parse', 'HEAD'])], { cwd: dir, encoding: 'utf8' });
  const clash = at('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean), byHand = clash.filter(f => !/^(assets\/i18n\/.*\.js|(tr|ar)\/index\.html|((tr|ar)\/)?learn\/.*)$/.test(f));
  if (byHand.length) stop(`Others are trying changes to the same lines on staging: ${byHand.join(', ')}\n  Join them by hand: git worktree add /tmp/staging --detach origin/staging && cd /tmp/staging && git merge ${name}\n  then commit, git push origin HEAD:staging, and start this again. Do not merge staging into your branch: that would publish their work too`);
  if (merge.status && !clash.length) stop(merge.stdout + merge.stderr);
  if (clash.length) at('checkout', '--theirs', '--', ...clash);   // files that are built: whole again, then built anew
  build(dir); at('add', '-A');
  if (at('status', '--porcelain') || fs.existsSync(at('rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD'))) at('commit', '-q', '-m', `Merge ${name} into staging`);
  const commit = at('rev-parse', 'HEAD');
  if (commit === before) console.log('✓ staging has all of this already');
  else {
    console.log(`✓ joined with staging${clash.length ? ` (built anew: ${clash.join(', ')})` : ''}`);
    test(dir);
    if (spawnSync('git', ['push', '-q', 'origin', `${commit}:refs/heads/staging`], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }).status) stop('Not pushed. If staging moved on meanwhile, start this again');
    console.log(`✓ pushed ${commit.slice(0, 7)} to staging`);
  }
  tidy();
  await serves(STAGING, files.filter(f => spawnSync('git', ['cat-file', '-e', `${commit}:${f}`], { cwd: root }).status === 0), commit, 4);
  console.log(`✓ on the test site: ${STAGING}. Now look at the page you changed: node tools/shot.mjs staging '#…'`);
  process.exit(0);
}

if (fs.existsSync(passedFile()) && fs.readFileSync(passedFile(), 'utf8') === filesNow()) console.log('✓ the quick tests passed on exactly these files');
else test(root);
if (!go) { console.log('Ready. On the test site first: node tools/publish.mjs staging. After a yes: node tools/publish.mjs go'); process.exit(0); }

const branch = git(['branch', '--show-current']);
if (branch && branch !== 'main') git(['push', '-q', '-u', 'origin', branch]);
git(['push', '-q', 'origin', 'HEAD:main']);   // refused if main moved meanwhile, never forced
console.log(`✓ pushed ${git(['rev-parse', '--short', 'HEAD'])} to main`);
await serves(LIVE, files, 'HEAD', 1);
console.log(`✓ live: the site serves exactly these files. Now look at the page you changed: node tools/shot.mjs live '#…'`);
