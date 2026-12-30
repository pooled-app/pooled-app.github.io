// What the agreement of two or more people means, column by column: what kind of column it is, which number fits it, the likely reason for a
// difference, and the sentences for an article. No page code here; assets/agree-page.js shows it, irr.js calculates, tests/irr.html holds cases.
//
// A column is { id, name, leaf, rows }: rows holds, for every row at least two people have, { study, says: [what each person wrote] }; null for
// a person who does not have that row.
// statsOf(col, said, { rules }) → { type, n, same, lone, gaps, share, levels, … }: see the end of the function.
//   said: what a person chose for the column: { type, order: [levels], out: [levels], weights }.
// likely(u, r) → [words, values] for t(), or null: what may have gone wrong. A suggestion, never a decision.
import { alpha, icc, kappa } from './irr.js';
import { same } from './extract.js';
import { NOTES, equal, gapOf, isCount, num, rounded, wordOf } from './sheets.js';

export const TYPES = { category: 'Categories', ordered: 'Ordered levels', number: 'Numbers', text: 'Text' };
// Short reasons for a difference, to count them later.
export const KINDS = { slip: 'Typing slip', time: 'Wrong time point', outcome: 'Wrong outcome', arm: 'Wrong group', calc: 'Calculation', missed: 'Missed', judgement: 'Judgement', other: 'Another reason' };

// ---- what kind of column it is
// Scales whose order is known. Each level: the words for it.
const LOW = ['low', 'düşük', 'منخفض', 'منخفضة'], MID = ['moderate', 'orta', 'متوسط', 'متوسطة'], HIGH = ['high', 'yüksek', 'عالي', 'عالية', 'مرتفع', 'مرتفعة'];
const SCALES = [
  [LOW, ['some concerns', 'some concern', 'unclear', 'bazı endişeler', 'bazı kaygılar', 'belirsiz', 'بعض المخاوف', 'بعض القلق', 'غير واضح', 'غير واضحة'], HIGH],
  [['very low', 'çok düşük', 'منخفض جدا', 'منخفضة جدا'], LOW, MID, HIGH],
  [LOW, MID, ['serious', 'ciddi', 'خطير', 'خطيرة'], ['critical', 'kritik', 'حرج', 'حرجة']],
  [['poor', 'zayıf', 'ضعيف', 'ضعيفة'], ['fair', 'vasat', 'مقبول', 'مقبولة'], ['good', 'iyi', 'جيد', 'جيدة']],
  [['weak', 'zayıf', 'ضعيف', 'ضعيفة'], MID, ['strong', 'güçlü', 'قوي', 'قوية']],
  [['mild', 'hafif', 'خفيف', 'خفيفة'], MID, ['severe', 'şiddetli', 'شديد', 'شديدة']],
].map(s => s.map(l => l.map(wordOf)));
// Not a level between the others.
const NO_LEVEL = ['no information', 'no info', 'ni', 'bilgi yok', 'لا توجد معلومات', 'لا معلومات'].map(wordOf);
const bare = v => wordOf(v).replace(/ risk(?: of bias)?$| (?:quality|certainty|riskli|risk|yanlılık riski)$|^(?:خطر|خطورة) /u, '').replace(/ً/g, '');
const STARS = /(?:^| )(?:nos|newcastle|stars?|jadad|pedro|likert|rating|yıldız|yildiz|نجوم)(?: |$)/, NAMES = /(?:^| )(?:doi|pmid|pmcid|nct|url|link|id|quote|quotes|citation|reference|title|alıntı|اقتباس)(?: |$)/;
const keyOf = v => { const x = num(v); return x === null ? wordOf(v) : String(x); }, words = l => l.reduce((n, v) => n + v.length, 0) / l.length;
const scaleOf = keys => SCALES.find(s => keys.every(k => s.some(l => l.includes(k))));

function typeOf(name, values) {
  const n = ` ${same(name)} `; if (!values.length || NOTES.test(n) || NAMES.test(n)) return 'text';
  const nums = values.map(num), keys = new Set(values.map(keyOf)), whole = nums.every(x => Number.isInteger(x) && x >= 0 && x <= 10);
  if (nums.filter(x => x !== null).length >= 0.8 * values.length) return whole && STARS.test(n) ? 'ordered' : keys.size < 3 && [...keys].every(k => k === '0' || k === '1') && !isCount(name) ? 'category' : 'number';
  if (scaleOf([...new Set(values.map(bare))].filter(k => !NO_LEVEL.includes(k)))) return 'ordered';
  return words(values) <= 40 && keys.size <= Math.min(12, Math.max(3, values.length / 4)) ? 'category' : 'text';
}
// The categories of a column in their order, and which one each value is.
function levelsOf(values, ordered) {
  const as = new Map(), put = (k, v) => { if (!as.has(k)) as.set(k, String(v).trim()); }, plain = [...new Set(values.map(bare))].filter(k => !NO_LEVEL.includes(k)), scale = ordered && plain.length ? scaleOf(plain) : null;
  if (scale) {
    const at = v => scale.findIndex(l => l.includes(bare(v))), seen = values.map(at).filter(i => i >= 0), [a, z] = [Math.min(...seen), Math.max(...seen)], of = v => (at(v) < 0 ? keyOf(v) : `level ${at(v)}`);
    for (let i = a; i <= z; i++) put(`level ${i}`, values.find(v => at(v) === i) || scale[i][0]); for (const v of values) put(of(v), v);
    return { of, names: as, odd: [...as.keys()].filter(k => !k.startsWith('level ')) };
  }
  for (const v of values) put(keyOf(v), v); const nums = [...as.keys()].map(Number);
  if (ordered && nums.every(Number.isInteger)) { const [a, z] = [Math.min(...nums), Math.max(...nums)], all = new Map(); if (z - a <= 20) for (let i = a; i <= z; i++) all.set(String(i), String(i)); if (all.size) return { of: keyOf, names: all, odd: [] }; }
  return { of: keyOf, names: as, odd: ordered ? [...as.keys()].filter(k => NO_LEVEL.includes(k)) : [] };
}

// ---- the numbers for one column
export function statsOf(col, said = {}, { rules = {} } = {}) {
  const people = Math.max(2, ...col.rows.map(r => r.says.length)), none = v => { const g = gapOf(v); return g === 'empty' || (!!rules.blanks && !!g); }, says = col.rows.map(r => r.says.map(v => (v === null ? null : none(v) ? '' : v)));
  const real = says.flat().filter(v => v && !gapOf(v)), guess = typeOf(col.name, real), type = TYPES[said.type] ? said.type : guess, words = type === 'category' || type === 'ordered', L = words ? levelsOf(real, type === 'ordered') : null;
  const alike = (a, b) => equal(a, b) || (!!rules.round && !isCount(col.leaf || col.name) && rounded(a, b)) || (words && !gapOf(a) && !gapOf(b) && L.of(a) === L.of(b));
  let n = 0, agree = 0, gaps = 0, alias = null; const lone = Array(people).fill(0), items = [];
  says.forEach((l, i) => {
    const here = l.filter(v => v !== null), full = here.filter(Boolean); if (here.length < 2 || !full.length) return;
    if (full.length === here.length && full.every(gapOf) && full.every(v => gapOf(v) === gapOf(full[0]))) { gaps++; return; }   // all say there is nothing
    if (full.length === 1) { lone[l.findIndex(Boolean)]++; return; }
    const all = full.every(v => alike(v, full[0])); n++; if (all) { agree++; const odd = words && full.find(v => !equal(v, full[0])); if (odd) alias ??= [full[0], odd]; } items.push({ says: l, study: col.rows[i].study, all });
  });
  const out = { id: col.id, name: col.name, people, guess, type, n, same: agree, alias, lone, missed: lone.reduce((a, b) => a + b, 0), gaps, items: items.length, studies: new Set(items.map(x => x.study)).size, group: type === 'number' ? 'numbers' : 'words', kappa: null, alpha: null, numbers: null };
  if (words) {
    const order = said.order?.filter(k => L.names.has(k)) || [], left = [...L.names.keys()].filter(k => !order.includes(k)), all = [...order, ...left], off = said.out ? all.filter(k => said.out.includes(k)) : L.odd, levels = all.filter(k => !off.includes(k));
    const rows = items.map(x => x.says.map(v => (!v || gapOf(v) || !L.names.has(L.of(v)) || off.includes(L.of(v)) ? '' : L.of(v)))), weights = type === 'ordered' ? (said.weights === 'quadratic' ? 'quadratic' : 'linear') : 'none', at = l => levels.indexOf(l);
    Object.assign(out, { levels, off, names: L.names, weights, outOf: rows.filter(r => r.filter(Boolean).length < 2).length });
    if (levels.length) { if (people === 2) out.kappa = kappa(rows, { levels, weights }); else out.alpha = alpha(rows, { levels, ordered: type === 'ordered' }); }
    if (people > 2) out.pairs = pairs(people).map(([i, j]) => ({ i, j, ...kappa(rows.map(r => [r[i], r[j]]), { levels, weights }) }));
    if (type === 'ordered' && people === 2) out.near = rows.filter(r => r.every(Boolean) && Math.abs(at(r[0]) - at(r[1])) <= 1).length;
  } else {
    if (people > 2) out.pairs = pairs(people).map(([i, j]) => { const l = items.filter(x => x.says[i] && x.says[j]); return { i, j, n: l.length, same: l.filter(x => alike(x.says[i], x.says[j])).length, k: null }; });
    if (type === 'number') {
      const l = items.map(x => ({ ...x, v: x.says.map(v => (v ? num(v) : null)) })), full = l.filter(x => x.v.every(v => v !== null)), far = l.map(x => { const v = x.v.filter(y => y !== null); return { x, d: v.length > 1 ? Math.max(...v) - Math.min(...v) : 0 }; }).sort((a, b) => b.d - a.d)[0];
      out.numbers = { most: far?.d ? { d: Number(far.d.toPrecision(12)), study: far.x.study, says: far.x.says } : null, bias: people === 2 && full.length ? full.reduce((s, x) => s + x.v[0] - x.v[1], 0) / full.length : null, round: people === 2 && !isCount(col.leaf || col.name) ? l.filter(x => rounded(...x.says)).length : 0, icc: icc(full.map(x => x.v)) };
    }
  }
  return out;
}
const pairs = n => Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (_, j) => [i, i + 1 + j])).flat();
// The shared columns of two sheets, without the study's name. r: from compareSheets().
export const columnsOf = r => r.cols.filter(([a, b]) => a && b).slice(r.cols[0]?.[0] && r.cols[0][1] ? 1 : 0).map(([a, b]) => ({ id: a.id, name: a.name, leaf: a.leaf, bare: a.bare, rows: r.lines.filter(([x, y]) => x && y).map(([x, y]) => ({ study: x.study, says: [x.cells[a.id], y.cells[b.id]] })) }));

// How to name a kappa: from the lower end of its interval to the upper one (Landis and Koch 1977).
const WORDS = [[0, 'poor'], [0.2, 'slight'], [0.4, 'fair'], [0.6, 'moderate'], [0.8, 'substantial'], [Infinity, 'almost perfect']], wordFor = k => (k < 0 ? 'poor' : WORDS.slice(1).find(([top]) => Math.round(k * 100) / 100 <= top)[1]);
const span = (f, k) => [...new Set([f(k.lo), f(k.hi)])];
export const strength = k => span(wordFor, k), iccStrength = k => span(v => (v < 0.5 ? 'poor' : v < 0.75 ? 'moderate' : v <= 0.9 ? 'good' : 'excellent'), k);   // the second as in Koo and Li 2016

// ---- what may have gone wrong
const SPREAD = /(?:^| )(?:sd|se|sem|std|standard deviation|standard error|std dev|std error|ss|sh|standart sapma|standart hata|الانحراف المعياري|الخطأ المعياري)(?: |$)/, EVENTS = /(?:^| )(?:events?|cases|olay|olaylar|الأحداث|الاحداث)(?: |$)/, half = s => 0.5 * 10 ** -(/[.,](\d+)/.exec(s)?.[1] || '').length, digits = s => s.replace(/\D/g, '').replace(/^0+/, '');
const over = c => c.name.split(' · ').slice(0, -1).join(' · ');
export function likely(u, r) {
  if (u.type !== 'cell' || u.is === 'same' || !u.a || !u.b) return null; const [x, y] = r.lines[u.line], col = r.cols.find(c => c[0]?.id === u.col && c[1]), a = num(u.a), b = num(u.b), ga = gapOf(u.a), gb = gapOf(u.b);
  if (ga || gb) return ga && gb ? ['One says not reported, the other not applicable.'] : ['{x} found something here, and the other wrote “{v}”.', { x: ga ? 'B' : 'A', v: ga ? u.a : u.b }];
  if (a === null || b === null || a === b) return null; if (u.round) return ['The same number, rounded.'];
  const [p, q] = col, name = ` ${same(p.name)} `, twins = r.cols.filter(([m, n]) => m && n && m !== p), big = Math.max(a, b), small = Math.min(a, b), low = a < b ? 'A' : 'B', high = a < b ? 'B' : 'A', plainNum = v => String(Number(v.toPrecision(4)));
  const eq = (v, w) => v !== '' && num(v) !== null && num(v) === w;
  const turned = twins.filter(([m, n]) => eq(x.cells[m.id], b) && eq(y.cells[n.id], a)); if (turned.length && !turned.some(([m]) => m.leaf === p.leaf)) return ['Two columns may be swapped: “{col}” has these numbers the other way round.', { col: turned[0][0].name }];
  if (turned.length || r.lines.some(([m, n], i) => i !== u.line && m && n && m.study === x.study && eq(m.cells[p.id], b) && eq(n.cells[q.id], a))) return ['The two groups may be swapped: the other group has these numbers the other way round.'];
  const sizes = twins.filter(([m]) => isCount(m.leaf || m.name) && !EVENTS.test(` ${same(m.leaf || m.name)} `)).sort(([m], [n]) => (over(n) === over(p)) - (over(m) === over(p))).flatMap(([m, n]) => [x.cells[m.id], y.cells[n.id]]).map(num).filter(n => Number.isInteger(n) && n > 3);
  if (SPREAD.test(name) && small > 0) {
    const h = [half(low === 'A' ? u.a : u.b), half(low === 'A' ? u.b : u.a)], n = sizes.find(n => (big - h[1]) / (small + h[0]) <= Math.sqrt(n) && Math.sqrt(n) <= (big + h[1]) / Math.max(small - h[0], 1e-9)); if (n) return ['{x} may have the standard error: {s} × √{n} = {v}.', { x: low, s: plainNum(small), n, v: plainNum(small * Math.sqrt(n)) }];
    if (Math.abs(small * small - big) <= half(low === 'A' ? u.b : u.a) + small * 2 * half(low === 'A' ? u.a : u.b) && big !== small) return ['{x} may have the variance: {s}² = {v}.', { x: high, s: plainNum(small), v: plainNum(small * small) }];
  }
  if (EVENTS.test(name)) for (const [v, w, k] of [[a, b, 'A'], [b, a, 'B']]) { const n = sizes.find(n => v <= 100 && v !== w && w > 0 && Math.abs(v / 100 * n - w) < 0.5); if (n) return ['{x} may have a percentage: {v}% of {n} is {w}.', { x: k, v: plainNum(v), n, w: plainNum(v / 100 * n) }]; }
  if (a && b) { const k = Math.log10(Math.abs(a / b)); if (k && Math.abs(k - Math.round(k)) < 1e-9 && a * b > 0) return ['The decimal point may be in the wrong place.']; }
  if (a === -b) return ['The numbers are the same, but the sign is not.'];
  const [d, e] = [digits(u.a), digits(u.b)], off = [...d].map((c, i) => i).filter(i => d[i] !== e[i]); if (d.length === e.length && off.length === 2 && off[1] - off[0] === 1 && d[off[0]] === e[off[1]] && d[off[1]] === e[off[0]]) return ['Two digits may be swapped.'];
  const told = v => digits(v).length > 1; for (const [me, v, k, i, c] of [['B', u.b, b, 0, p], ['A', u.a, a, 1, q]]) if (told(v)) {
    const other = r.lines.find((l, j) => j !== u.line && l[i] && l[i].study === (i ? y : x).study && eq(l[i].cells[c.id], k)); if (other) { const at = r.tells.map(id => r.cols.find(c => c[0]?.id === id)).map(c => other[i].cells[c[i].id]).filter(Boolean).join(' · '); return [at ? '{x} may have read another row: {o} has {v} for {row}.' : '{x} may have read another row: {o} has {v} there.', { x: me, o: i ? 'B' : 'A', v, row: at }]; }
    const there = twins.find(l => eq((i ? y : x).cells[l[i].id], k)); if (there) return ['{x} may have read another column: {o} has {v} under {col}.', { x: me, o: i ? 'B' : 'A', v, col: there[i].name }];
  }
  return null;
}

// ---- the sentences for an article. o: { cols, counts, studies, left, total, ai: { name, version, dates } or null, show(share), t }
export const fixed = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace('-', '−');
export function articleText({ cols, counts: c, studies, left, total, ai, people = 2, show, t, rtl = false }) {
  const ltr = s => (rtl ? `\u2066${s}\u2069` : s), l = [], kap = x => x.kappa || x.alpha, ks = cols.filter(x => kap(x)?.k != null), nums = cols.filter(x => x.type === 'number' && x.n), all = nums.reduce((s, x) => [s[0] + x.same, s[1] + x.n], [0, 0]);
  const tool = ai && [ai.name || t('name of the tool'), ai.version && t('version {v}', { v: ai.version }), ai.dates && t('used {d}', { d: ai.dates })].filter(Boolean).join(', ');
  l.push(ai ? t('One person and an AI tool ({tool}) each extracted the data of {n} studies, in separate files.', { tool, n: studies }) : people > 2 ? t('The data were extracted by {p} people, each in a file of their own; {n} studies by at least two of them.', { p: people, n: studies }) : t('Two people extracted the data of {n} studies, each in a file of their own.', { n: studies }));
  if (c.both) l.push(t(ai ? 'Before any difference was settled, the person and the AI tool had the same value in {k} of {n} places that both had filled in ({p}).' : people > 2 ? 'Before any difference was settled, {k} of {n} values filled in by at least two people were the same for all of them ({p}).' : 'Before any difference was settled, {k} of {n} values that both had filled in were the same ({p}).', { k: c.same, n: c.both, p: show(c) }), c.lone ? t('Values filled in by only one of them: {n}.', { n: c.lone }) : '');
  if (all[1]) l.push(t('Of the numbers, {k} of {n} were identical ({p}).', { k: all[0], n: all[1], p: show({ same: all[0], both: all[1] }) }));
  const name = x => (x.alpha ? (x.type === 'ordered' ? 'Krippendorff’s alpha for ordered levels {k}, 95% CI {a} to {b}' : 'Krippendorff’s alpha {k}, 95% CI {a} to {b}') : { none: 'Cohen’s kappa {k}, 95% CI {a} to {b}', linear: 'linearly weighted kappa {k}, 95% CI {a} to {b}', quadratic: 'quadratically weighted kappa {k}, 95% CI {a} to {b}' }[x.weights]);
  for (const x of ks) { const k = kap(x); l.push(t('{column}: {s} of {n} the same ({p}); {kappa}.', { column: x.name, s: x.same, n: x.n, p: show({ same: x.same, both: x.n }), kappa: t(name(x), { k: ltr(fixed(k.k)), a: ltr(fixed(k.lo)), b: ltr(fixed(k.hi)) }) })); }
  if (ks.length) l.push(t(people > 2 ? 'The intervals of alpha are based on the Wilson score interval.' : 'The intervals of kappa are based on the Wilson score interval.'));
  if (total && !left) l.push(t('Every difference was settled before the analysis ({n} in all).', { n: total }));
  return l.filter(Boolean).join(' ');
}
