// May R start by itself, before anyone asks for it? Only where nobody notices: R is a 23 MB download and takes about 200 MB of
// memory. On a weak computer pages would move half as fast while it starts, and on a slow line the film and other files would wait.
// Everyone else starts it by going to Analyze, Statistics or a start button. On a phone it waits for that the first time; after
// that R is kept in the browser (sw.js), and nothing is downloaded any more.
import { START_FILE, R_FILE } from './engine.js';

const isKept = async () => { try { return !!(await caches.match(R_FILE) && await caches.match(START_FILE)); } catch { return false; } };

// Does this line give 1 MB in half a second (16 Mbit/s)? A slow one is left after that half second, and not asked again in this tab.
// The speed of small files says nothing. The range also keeps sw.js out, which would fetch the whole file.
export async function fastLine(get = fetch) {
  const KEY = 'pooled.line', MB = 1e6, stop = new AbortController(); let timer = setTimeout(() => stop.abort(), 5000);
  try { if (sessionStorage.getItem(KEY) === 'slow') return false; } catch { /* asked every time */ }
  try {
    const res = await get(START_FILE, { headers: { Range: `bytes=0-${MB + 1e5}` }, cache: 'no-store', priority: 'low', signal: stop.signal });
    if (!res.ok) return false;
    const body = res.body.getReader(); let n = -1;
    for (;;) {
      const { done, value } = await body.read();
      if (done || n >= MB) return true;
      if (n < 0) { n = 0; clearTimeout(timer); timer = setTimeout(() => stop.abort(), 500); } else n += value.length;   // the clock starts with the first piece
    }
  } catch { try { sessionStorage.setItem(KEY, 'slow'); } catch { /* asked again */ } return false; } finally { clearTimeout(timer); stop.abort(); }
}

export const strong = (nav = navigator) => (nav.hardwareConcurrency ?? 4) >= 4 && (nav.deviceMemory ?? 4) >= 4;
export async function mayStart({ nav = navigator, touch = matchMedia('(hover: none) and (pointer: coarse)').matches, kept = isKept, fast = fastLine } = {}) {
  if (!strong(nav)) return false;
  if (await kept()) return true;
  return !touch && !nav.connection?.saveData && !/2g|3g/.test(nav.connection?.effectiveType) && fast();
}

// sw.js keeps R only once it looks after this page, a moment after the first visit has loaded.
export const keeperReady = () => { const sw = navigator.serviceWorker; return !sw || sw.controller ? undefined : new Promise(r => { sw.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 4000); }); };
