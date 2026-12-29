// What is free and what is paid. While PLANS (config.js) is off, as on the live site, everything is free and nothing here shows.
// The saving limits are enforced by the database (supabase/plans.sql). The rest runs in the visitor's own browser, so these
// locks are only a polite no: never put anything behind them that must stay secret.
import { PLANS } from './config.js';
import { t } from './i18n.js';

const KEPT = 'pooled.plan';     // the plan last read, so that a page knows it at once and also without a connection
const NAMES = ['free', 'student', 'researcher'];   // each plan has everything of the one before it
let pro = false, bought = 0, until = 0;     // pro: Researcher given by hand, without an end. bought: the plan paid for, up to the moment until

const level = () => (pro ? 2 : until > Date.now() ? bought : 0);
export const planName = () => NAMES[level()];
export const paid = (least = 1) => !PLANS || level() >= least;
export const onPlan = [];     // called when the plan has become another one
let shown = -1;
const show = () => { const c = document.documentElement.classList; c.toggle('plan-free', !paid()); c.toggle('plan-student', PLANS && level() === 1); if (shown !== level()) { shown = level(); onPlan.forEach(fn => fn()); } };

// row: { plan, paid_plan, paid_until } from the profiles table, or null for a visitor.
export function setPlan(uid, row) {
  pro = row?.plan === 'pro'; bought = Math.max(1, NAMES.indexOf(row?.paid_plan)); until = Date.parse(row?.paid_until) || 0; show();
  try { if (row) localStorage.setItem(KEPT, JSON.stringify({ uid, plan: row.plan, paid_plan: row.paid_plan, paid_until: row.paid_until })); else localStorage.removeItem(KEPT); } catch { /* read again next time */ }
}
export function recallPlan(uid) {
  let k = null; try { k = JSON.parse(localStorage.getItem(KEPT)); } catch { /* none kept */ }
  if (k?.uid === uid) setPlan(uid, k); else { pro = false; bought = until = 0; show(); }
}

// Why a plot cannot be saved this way without paying, or '' when it can.
export const plotNeeds = ({ fmt, dpi }) => (fmt !== 'png' ? 'files' : dpi > 300 ? 'dpi' : '');

// The paid parts, each with what is free instead. Those in TOP need the Researcher plan, the rest open with either plan:
// to move a part from one plan to the other, change TOP and nothing else.
const TOP = ['network', 'dta', 'tsa', 'stats'];
const WHY = {
  files: 'PNG files are free up to 300 dpi.',
  dpi: 'PNG files are free up to 300 dpi: choose it above the buttons.',
  network: 'Its example is open to everyone.',
  dta: 'Its example is open to everyone.',
  tsa: 'Its example is open to everyone.',
  stats: 'Its example is open to everyone.',
  advanced: 'Its example is open to everyone.',
  compare: 'The guided tour shows how it works.',
  figure: 'The guided tour shows how it works.',
  many: 'Converting one study at a time is free.',
  trace: 'Clicking each drop or drawing the line yourself is free.',
  patients: 'The hazard ratio and its CSV file are free.',
};
const least = what => (TOP.includes(what) ? 2 : 1);
export const has = what => paid(least(what));
export const why = what => `${t(least(what) > 1 ? 'This comes with the Researcher plan.' : 'This comes with the Student and Researcher plans.')} ${t(WHY[what])}`;
// Goes into the tag of a button that needs a paid plan. site.css writes the word behind its label while the plan is too low.
export const paidMark = what => ` data-paid="${t('Paid')}"${least(what) > 1 ? ' data-top' : ''}`;
// true when the person may go on. Otherwise a window says what is paid and what is free instead.
export function allow(what) {
  if (!what || has(what)) return true;
  tell(t('This is part of a paid plan'), why(what)); return false;
}
// One window for both: a message, or a question when ok (the name of the button) is given. → was ok pressed?
export function tell(title, text, ok = '') {
  const d = document.getElementById('dlg-pro'), $ = id => document.getElementById(id);
  $('pro-h').textContent = title; $('pro-p').textContent = text; $('pro-ok').textContent = ok; $('pro-ok').hidden = !ok; $('pro-no').textContent = ok ? t('Cancel') : t('Close');
  d.returnValue = ''; d.showModal(); $('pro-no').focus();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true }));
}
show();
