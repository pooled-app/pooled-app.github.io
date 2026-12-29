// Counts pages opened, the steps of starting R, and downloads, so that we know which tools people use. Live site only.
// It sends the few words below to the counting service itself, so no outside script runs in the page. Never sent: anything
// typed, file names, the account, or the address as it stands (after a sign-in it can hold a key). The privacy notice says all this.
import { LIVE, COUNT_URL, COUNT_ID } from './config.js';

const KEY = 'pooled.count';   // 'off' = this person does not want to be counted
const chosenOff = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
const asksNotTo = nav => nav.globalPrivacyControl === true || nav.doNotTrack === '1';   // a setting some browsers have
export const mayCount = (nav = navigator, live = LIVE) => live && !!COUNT_URL && !!COUNT_ID && !nav.webdriver && !asksNotTo(nav) && !chosenOff();

// The service makes a visitor's code from the network address, the browser and this word. A new word each week (Sunday, UTC)
// means people coming back are known within a week, and as someone new after it.
export const week = (now = new Date()) => { const d = new Date(now); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); };
// Where a visit came from: the name of another site, or the page of ours (a guide). Never the full address of another site.
export const cameFrom = (from, here = location.origin) => { try { const u = new URL(from); return u.origin === here ? u.pathname : u.origin; } catch { return ''; } };

let page = null, from = cameFrom(document.referrer);
export const message = (name, data) => ({ type: 'event', payload: {
  website: COUNT_ID, hostname: location.hostname, url: `/${page ?? ''}`, referrer: from, language: document.documentElement.lang, salt: week(), ...(name && { name, data }),
} });
function send(name, data) {
  if (!mayCount()) return;
  fetch(COUNT_URL, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', body: JSON.stringify(message(name, data)),
    headers: { 'Content-Type': 'application/json', 'x-umami-website-id': COUNT_ID, 'x-umami-hostname': location.hostname } }).catch(() => {});   // counting must never get in anyone's way
}

// at: one of our own names, such as convert/hr, and '' for Home. The same page twice in a row is one. Only the first page says where the visit came from.
export function countPage(at) { if (at === page) return; if (page !== null) from = ''; page = at; send(); }
export const countDownload = file => send('download', { type: file.split('.').pop().toLowerCase(), page });

// R: which step each start reached. The last step anyone reached is where they left, or where it failed.
const STEPS = { 1: 'R 1 download', 2: 'R 2 packages', 3: 'R 3 meta' };
export function engineCounter(tell = send, clock = () => performance.now()) {
  let last = '', t0 = 0;
  return ({ phase, step }) => {
    const name = phase === 'loading' ? STEPS[step] : phase === 'ready' ? 'R 4 ready' : phase === 'error' ? 'R failed' : '';
    if (!name || name === last) return;
    if (name === STEPS[1]) t0 = clock();
    last = name; tell(name, phase === 'ready' ? { seconds: Math.round((clock() - t0) / 1000) } : phase === 'error' ? { step } : undefined);
  };
}

// The switch in the privacy notice.
const box = document.getElementById('count-me');
if (box) {
  box.disabled = asksNotTo(navigator); box.checked = !box.disabled && !chosenOff();
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch { /* storage unavailable */ } });
}
