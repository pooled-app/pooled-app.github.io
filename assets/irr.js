// How well people agree on one column: the calculations behind "Agreement for each column" on the Extraction Comparison page.
// No page code here, and no R. tests/irr.html compares every number with the R packages irr, psych and irrCAC.
//
// An item is one value of the sheet, such as the risk of bias of one study. rows: [[what each person said], …], '' or null for nothing said.
// Only items with an answer from two people or more count. levels: the categories; for ordered ones, in their order.
//   kappa(rows, { levels, weights }) → Cohen's kappa of two people. weights: 'none', 'linear' (Cicchetti-Allison) or 'quadratic' (Fleiss-Cohen).
//   alpha(rows, { levels, ordered }) → Krippendorff's alpha, for any number of people and with answers missing.
//   icc(rows) → ICC(2,1), absolute agreement, one person (Shrout and Fleiss; its interval as in McGraw and Wong 1996).
//   wilson(k, n) → [lower, upper] of a share.
import { betai } from './preview.js';

const Z = 1.959963984540054, sum = l => l.reduce((a, b) => a + b, 0), said = x => x !== '' && x !== null && x !== undefined;
export function wilson(k, n, z = Z) { return score(k / n, n, z); }
function score(p, n, z = Z) { const d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z / d * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, c - h), Math.min(1, c + h)]; }

// The interval of an agreement corrected for chance, (p - e) / (1 - e): Wilson's interval of the agreement p, turned the same way. The usual
// large-sample interval holds the true kappa in only 55 to 90% of small reviews, and has no width at all when two people agree fully.
// v: how much the items vary in what they add to the result. Part agreement (ordered categories) varies less than all or nothing, so it counts as more items,
// but never as more than cap times their number, or a few items would look certain. In 105 simulated settings with 10 to 100 items it held the
// true value in 93% or more. For alpha it was 90% in the worst of 96 settings with three and four people, and 96% on average.
function chanceInterval(p, e, v, n, cap) {
  const m = v > 1e-12 ? Math.min(cap, Math.max(1, p * (1 - p) / v)) : 1;
  return score(p, n * m).map(x => Math.max(-1, (x - e) / (1 - e)));
}
const CAP = { none: 1, linear: 2, quadratic: 3 };
const WEIGHT = { none: (i, j) => +(i === j), linear: (i, j, m) => 1 - Math.abs(i - j) / m, quadratic: (i, j, m) => 1 - ((i - j) / m) ** 2 };

export function kappa(rows, { levels, weights = 'none' }) {
  const at = new Map(levels.map((l, i) => [l, i])), K = levels.length, items = rows.filter(r => r.slice(0, 2).every(said)).map(r => r.slice(0, 2).map(x => at.get(x))), n = items.length;
  const table = levels.map(() => Array(K).fill(0)); for (const [i, j] of items) table[i][j]++;
  const same = sum(table.map((r, i) => r[i])), out = { n, same, levels, table, weights, k: null, lo: null, hi: null, ac1: null }; if (!n) return out;
  const a = table.map(r => sum(r) / n), b = levels.map((_, j) => sum(table.map(r => r[j])) / n), mid = a.map((x, i) => (x + b[i]) / 2), w = WEIGHT[weights], m = Math.max(1, K - 1), used = mid.filter(Boolean).length;
  out.top = Math.max(...mid);   // how much of all answers fall in one category
  if (used < 2) return out;   // everyone gave the one same answer, so there is nothing to correct for
  const near = items.map(([i, j]) => w(i, j, m)), po = sum(near) / n, pe = sum(a.map((x, i) => sum(b.map((y, j) => x * y * w(i, j, m))))), pg = sum(mid.map(x => x * (1 - x))) / (K - 1), k = (po - pe) / (1 - pe);
  const ofA = levels.map((_, i) => sum(b.map((y, j) => y * w(i, j, m)))), ofB = levels.map((_, j) => sum(a.map((x, i) => x * w(i, j, m)))), adds = items.map(([i, j]) => w(i, j, m) - (ofA[i] + ofB[j]) * (1 - k)), mean = sum(adds) / n, [lo, hi] = chanceInterval(po, pe, sum(adds.map(x => (x - mean) ** 2)) / Math.max(1, n - 1), n, CAP[weights]);
  return { ...out, k, lo, hi, ac1: (same / n - pg) / (1 - pg) };
}

export function alpha(rows, { levels, ordered = false }) {
  const at = new Map(levels.map((l, i) => [l, i])), K = levels.length, items = rows.map(r => r.filter(said).map(x => at.get(x))).filter(r => r.length > 1), n = items.length, out = { n, k: null, lo: null, hi: null }; if (!n) return out;
  const count = Array(K).fill(0); for (const r of items) for (const c of r) count[c]++; const all = sum(count); if (count.filter(Boolean).length < 2) return out;
  const far = (c, d) => { if (c === d) return 0; if (!ordered) return 1; const [p, q] = c < d ? [c, d] : [d, c]; return (sum(count.slice(p, q + 1)) - (count[c] + count[d]) / 2) ** 2; }, most = Math.max(...count.flatMap((x, c) => count.map((y, d) => (x && y ? far(c, d) : 0))));
  const off = r => { let s = 0; r.forEach((c, i) => r.forEach((d, j) => { if (i !== j) s += far(c, d); })); return s / (r.length * (r.length - 1)) / most; };
  const e = sum(count.map((x, c) => sum(count.map((y, d) => x * y * far(c, d))))) / (all * (all - 1)) / most, near = items.map(r => 1 - off(r)), D = sum(items.map((r, i) => r.length * (1 - near[i]))) / all, [lo, hi] = chanceInterval(1 - D, 1 - e, sum(items.map((r, i) => r.length * (near[i] - 1 + D) ** 2)) / all, n, 2);   // each item counts by how many answered, as in alpha itself
  return { n, k: 1 - D / e, lo, hi };
}

// Two people or more; only items everyone gave a number for.
export function icc(rows) {
  const l = rows.filter(r => r.every(x => Number.isFinite(x))), n = l.length, k = l[0]?.length || 0; if (n < 3 || k < 2) return { n, k: null, lo: null, hi: null };
  const g = sum(l.map(sum)) / (n * k), row = l.map(r => sum(r) / k), col = l[0].map((_, j) => sum(l.map(r => r[j])) / n), total = sum(l.map(r => sum(r.map(x => (x - g) ** 2)))), ssr = k * sum(row.map(x => (x - g) ** 2)), ssc = n * sum(col.map(x => (x - g) ** 2));
  const r = ssr / (n - 1), c = ssc / (k - 1), e = Math.max(0, (total - ssr - ssc) / ((n - 1) * (k - 1))); if (!(r > 0) && !(e > 0) && !(c > 0)) return { n, k: null, lo: null, hi: null };
  const v = (r - e) / (r + (k - 1) * e + k / n * (c - e)); if (total - ssr <= 1e-12 * total) return { n, k: 1, lo: 1, hi: 1 };
  const x = k * v / (n * (1 - v)), y = 1 + k * v * (n - 1) / (n * (1 - v)), df = (x * c + y * e) ** 2 / ((x * c) ** 2 / (k - 1) + (y * e) ** 2 / ((n - 1) * (k - 1))), F1 = fUpper(0.025, n - 1, df), F2 = fUpper(0.025, df, n - 1);
  return { n, k: v, lo: n * (r - F1 * e) / (F1 * (k * c + (k * n - k - n) * e) + n * r), hi: n * (F2 * r - e) / (k * c + (k * n - k - n) * e + n * F2 * r) };
}
// The value an F with these degrees of freedom exceeds with this chance.
function fUpper(p, d1, d2) { let lo = 0, hi = 1; const above = f => betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * f)); while (above(hi) > p && hi < 1e12) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (above(m) > p) lo = m; else hi = m; } return (lo + hi) / 2; }
