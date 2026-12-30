// Whether what two people wrote differently changes the pooled result: the same analyses with the numbers of A, with those of B, and with each single
// difference on its own. The quick calculation of preview.js, with the settings Analyze starts with; no R. No page code here.
import { analyses, handOver } from './export.js';
import { previewFit } from './preview.js';
import { defaultsFor } from './scenarios.js';
import { agreedSheet, bookTable } from './sheets.js';

// jobs: [{ pair, w: { links }, r }] as on the page. How a value that only one has is taken: it is there for that person, and missing for the other.
const pickAs = (r, who) => Object.fromEntries(r.units.map(u => [u.id, { pick: u.is === who || u.is === 'differ' || u.is === 'same' ? who : 'none' }]));
const sheetOf = (j, picks, rules, name) => ({ ...agreedSheet(...j.pair, j.w.links, picks, rules, j.r), name: j.pair[0].name || name });
// { 'outcome|comparison': { label, comparison, sm, log, k, est, lower, upper, y, se } }: y and se are on the scale that is pooled.
export function pooled(book, { file, name, t }) {
  const out = {}, x = bookTable({ book, on: book.map(s => s.name) }, { name, file }); for (const a of analyses(x.p, { t })) {
    let f = null; try { const h = handOver(x.p, a, { t }); f = previewFit(h.scn, h.rows, { ...defaultsFor(h.scn), ...(h.sm ? { sm: h.sm } : {}) }); } catch { /* not a table that can be pooled */ } if (!f) continue;
    const p = f.pooled_random, log = f.log_scale, on = v => (log ? Math.log(v) : v); if (!Number.isFinite(on(p.est))) continue; out[`${a.label}|${a.comparison}`] = { label: a.label, comparison: a.comparison, scn: a.scn, sm: f.sm, log, none: f.null_effect, k: f.k, est: p.est, lower: p.lower, upper: p.upper, y: on(p.est), se: (on(p.upper) - on(p.lower)) / 3.92 };
  }
  return out;
}
const beside = (p, none) => p.lower > none || p.upper < none;   // the interval leaves "no effect" out
// → { rows: [{ label, comparison, sm, a, b, crosses }], each(u): how much one difference moves the result }, or null when nothing can be pooled.
export function impact(jobs, o, rules = {}) {
  const as = who => jobs.map(j => sheetOf(j, pickAs(j.r, who), rules, o.name)), mine = as('a'), theirs = as('b'), A = pooled(mine, o), B = pooled(theirs, o), keys = [...new Set([...Object.keys(A), ...Object.keys(B)])]; if (!keys.length) return null;
  const one = ['proportion', 'mean', 'rate'], rows = keys.map(k => { const a = A[k] || null, b = B[k] || null, x = a || b; return { key: k, label: x.label, comparison: x.comparison, sm: x.sm, log: x.log, a, b, crosses: !!(a && b && !one.includes(x.scn) && beside(a, x.none) !== beside(b, x.none)) }; });
  // One difference: the numbers of A with only this value from B. move is in standard errors of the result, so that outcomes can be compared.
  function each(j, u) {
    const i = jobs.indexOf(j), book = mine.map((s, n) => (n === i ? sheetOf(j, { ...pickAs(j.r, 'a'), [u.id]: { pick: u.is === 'a' ? 'none' : 'b' } }, rules, o.name) : s)), now = pooled(book, o); let most = null;
    for (const k of Object.keys(A)) if (now[k]) { const move = Math.abs(now[k].y - A[k].y) / A[k].se; if (move > 1e-9 && !(most?.move >= move)) most = { move, key: k, from: A[k], to: now[k] }; } return most;
  }
  return { rows, each };
}
