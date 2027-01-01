// What the commands in this folder share: Playwright, a small web server for this folder, and a fingerprint of the files as they are now.
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const LIVE = 'https://pooled-app.github.io';
export const STAGING = 'https://staging.pooled-app.pages.dev';
export const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 1e9 }).trim();

export const loadPlaywright = () => {
  const places = [process.env.PLAYWRIGHT, root, '/opt/node-tools', () => execSync('npm root -g').toString().trim()];
  for (const p of places) {
    try { const dir = typeof p === 'function' ? p() : p; if (dir) return createRequire(path.join(dir, 'x.js'))('playwright'); } catch { /* try the next place */ }
  }
  console.error('Playwright is missing: npm i -g playwright && npx playwright install chromium'); process.exit(2);
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.wasm': 'application/wasm', '.pdf': 'application/pdf' };
export const serve = async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { base: `http://localhost:${server.address().port}`, close: () => server.close() };
};

// The files as they are now, committed or not: the same code as the commit they become. README.md and CLAUDE.md are left out: no test reads them. test.mjs notes it when every quick page passed.
export const filesNow = () => {
  const index = path.join(os.tmpdir(), `pooled-index-${process.pid}`), env = { GIT_INDEX_FILE: index };
  try { git(['read-tree', 'HEAD'], env); git(['add', '-A'], env); git(['rm', '-rq', '--cached', '--ignore-unmatch', '*.md'], env); return git(['write-tree'], env); } finally { fs.rmSync(index, { force: true }); }
};
export const passedFile = () => path.resolve(root, git(['rev-parse', '--git-path', 'pooled-tests-passed']));
