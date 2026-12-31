// Counts pages opened, whether R started, and downloads, so that we know which tools people use. Live site only.
// It sends the few words below to the counting service itself, so no outside script runs in the page. Never sent: anything
// typed, file names, the account, or the address as it stands (after a sign-in it can hold a key).
import { LIVE, COUNT_URL, COUNT_ID } from './config.js';

// Opening the site once with ?count=off leaves this browser out from then on (for the owner's own visits); ?count=on takes it back.
const KEY = 'pooled.count', asked = new URLSearchParams(location.search).get('count');
try { if (asked === 'off') localStorage.setItem(KEY, 'off'); else if (asked === 'on') localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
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
// Signing in: that a page asked for it, and that someone did, or opened an account. Never who.
export const countSignIn = (what, page) => send(what, page && { page });
export const countDownload = file => send('download', { type: file.split('.').pop().toLowerCase(), page });

// R: that it was ready and after how long, or at which step it failed. It starts by itself on many computers (auto-start.js), so its
// steps say nothing about what someone wants, and are not sent.
export function engineCounter(tell = send, clock = () => performance.now()) {
  let last = '', t0 = 0;
  return ({ phase, step }) => {
    if (phase === 'loading' && last !== phase) t0 = clock();
    if (phase === last) return;
    last = phase;
    if (phase === 'ready') tell('R 4 ready', { seconds: Math.round((clock() - t0) / 1000) }); else if (phase === 'error') tell('R failed', { step });
  };
}
