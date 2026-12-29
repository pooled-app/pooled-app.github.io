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
const show = () => { const c = document.documentElement.classList; c.toggle('plan-free', !paid()); c.toggle('plan-student', PLANS && level() === 1); };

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
export const plotNeeds = ({ fmt, dpi, net, tsa }) => net ? 'network' : tsa ? 'tsa' : fmt !== 'png' ? 'files' : dpi > 300 ? 'dpi' : '';

const TOP = ['network', 'tsa'];   // only in the Researcher plan; the rest is in both
const least = what => (TOP.includes(what) ? 2 : 1);
const WHY = {
  files: 'PDF, SVG and TIFF files come with the Student and Researcher plans. PNG files are free up to 300 dpi.',
  dpi: '600 dpi comes with the Student and Researcher plans. PNG files are free up to 300 dpi: choose it above the buttons.',
  network: 'Files of network figures come with the Researcher plan. The figures on the screen, the tables and the R script are free.',
  tsa: 'Files of this figure come with the Researcher plan. The figure on the screen and the R script are free.',
  many: 'Converting many studies at once comes with the Student and Researcher plans. One at a time is free.',
  trace: 'Following a line by its colour comes with the Student and Researcher plans. Clicking each drop or drawing the line yourself is free.',
  patients: 'The list of rebuilt patients comes with the Student and Researcher plans. The hazard ratio and its CSV file are free.',
};
// Goes into the tag of a button that needs a paid plan. site.css writes the word behind its label while the plan is too low.
export const paidMark = what => ` data-paid="${t('Paid')}"${least(what) > 1 ? ' data-top' : ''}`;
// true when the person may go on. Otherwise a window says what is paid and what is free instead.
export function allow(what) {
  if (!what || paid(least(what))) return true;
  tell(t('This is part of a paid plan'), t(WHY[what])); return false;
}
// One window for both: a message, or a question when ok (the name of the button) is given. → was ok pressed?
export function tell(title, text, ok = '') {
  const d = document.getElementById('dlg-pro'), $ = id => document.getElementById(id);
  $('pro-h').textContent = title; $('pro-p').textContent = text; $('pro-ok').textContent = ok; $('pro-ok').hidden = !ok; $('pro-no').textContent = ok ? t('Cancel') : t('Close');
  d.returnValue = ''; d.showModal(); $('pro-no').focus();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true }));
}
show();
