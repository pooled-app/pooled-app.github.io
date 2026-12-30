// The Statistics page: columns worked out from other columns, and filters. No page code here.
// A column that is worked out has made: { calc: a formula } | { of: a column, cuts: [18, 65], names: [three names] } | { of, map: { answer: new answer } }.
// Its cells are filled in after every edit (derive), so the sheet, undo and the tests treat it as any other column.
import { column, isBlank } from './stats.js';

const pad = (c, h) => Array.from({ length: h }, (_, r) => c.cells[r] ?? ''), known = new WeakMap();
// A column with a value for every row of the sheet, the rows left out included.
export function typed(c, h) { const k = known.get(c); if (k?.h === h) return k.col; const col = column(c.name, pad(c, h), { ...c, extra: [] }); known.set(c, { h, col }); return col; }
export const height = s => s.cols.reduce((n, c) => (c.made ? n : Math.max(n, c.cells.findLastIndex(Boolean) + 1)), 0);

// ---- formulas
const each = f => l => (l.includes(null) ? null : f(...l)), F = {
  MEAN: each((...l) => l.reduce((a, b) => a + b, 0) / l.length), SUM: each((...l) => l.reduce((a, b) => a + b, 0)), MIN: each(Math.min), MAX: each(Math.max),
  LOG10: each(Math.log10), LN: each(Math.log), SQRT: each(Math.sqrt), ABS: each(Math.abs), ROUND: each((x, d = 0) => Number(`${Math.round(`${x}e${d}`)}e${-d}`)),
};
export const FUNCTIONS = [...Object.keys(F), 'Z'], ONE = ['LOG10', 'LN', 'SQRT', 'ABS', 'Z'];
class Fault extends Error { constructor(text, v) { super(text); this.v = v; } }
// → [{ k: 'num' | 'col' | 'fn' | 'op' | 'gap', v, text }]. A name with spaces stands in [brackets]; brackets may be left out where the name is clear.
function tokens(s, names) {
  const out = [], long = [...names].sort((a, b) => b.length - a.length), low = x => x.toLowerCase(); let i = 0;
  while (i < s.length) {
    const rest = s.slice(i), was = i, put = (k, v, n) => { out.push({ k, v, text: s.slice(i, i + n) }); i += n; };
    const gap = /^\s+/.exec(rest)?.[0]; if (gap) { put('gap', ' ', gap.length); continue; }
    if (rest[0] === '[') { const n = long.find(x => low(rest).startsWith(low(`[${x}]`))); if (n === undefined) throw new Fault('No column is called “{name}”.', { name: /^\[([^\]]*)/.exec(rest)[1] }); put('col', n, n.length + 2); continue; }
    const num = /^(\d+([.,]\d+)?|\.\d+)(e[-+]?\d+)?(?![\p{L}_])/iu.exec(rest)?.[0]; if (num && !long.some(x => x.length > num.length && low(rest).startsWith(low(x)))) { put('num', Number(num.replace(',', '.')), num.length); continue; }
    const fn = /^([a-z]+[0-9]*)\s*\(/i.exec(rest)?.[1]; if (fn && FUNCTIONS.includes(fn.toUpperCase())) { put('fn', fn.toUpperCase(), fn.length); continue; }
    const n = long.find(x => low(rest).startsWith(low(x)) && !(/[\p{L}\p{N}_]$/u.test(x) && /^[\p{L}\p{N}_]/u.test(rest.slice(x.length)))); if (n !== undefined) { put('col', n, n.length); continue; }
    const op = { '×': '*', '÷': '/', '−': '-', '–': '-', '،': ',', ';': ',', '؛': ',' }[rest[0]] || rest[0]; if ('+-*/^(),'.includes(op)) { put('op', op, 1); continue; }
    const word = /^[\p{L}\p{N}_.]+/u.exec(rest)?.[0] || rest[0]; if (i === was) throw new Fault(word.length > 1 ? 'No column is called “{name}”.' : '“{name}” does not belong in a formula.', { name: word });
  }
  return out;
}
export const refs = (s, names) => tokens(s, names).filter(x => x.k === 'col').map(x => x.v);
// The formula as it is kept, with every column in brackets and, after a column got another name, with that name.
export const written = (s, names, from, to) => tokens(s, names).map(x => (x.k === 'col' ? `[${x.v === from ? to : x.v}]` : x.k === 'fn' ? x.v : x.text)).join('').trim();
// numsOf(name) → the numbers of a column. used: the rows that Z takes its mean and SD from. → row => a number or null
function compile(s, names, numsOf, used) {
  const l = tokens(s, names).filter(x => x.k !== 'gap'); let i = 0; const is = v => l[i]?.k === 'op' && l[i].v === v, need = v => { if (!is(v)) throw new Fault(l[i] ? 'Something is missing before “{name}”.' : 'The formula is not finished.', { name: l[i]?.text }); i++; };
  const two = (next, ops) => () => { let a = next(); while (l[i]?.k === 'op' && ops[l[i].v]) { const f = ops[l[i++].v], x = a, y = next(); a = r => { const p = x(r), q = y(r); return p === null || q === null ? null : f(p, q); }; } return a; };
  const minus = () => { if (is('-')) { i++; const a = minus(); return r => { const x = a(r); return x === null ? null : -x; }; } if (is('+')) { i++; return minus(); } return power(); };
  const power = () => { const a = atom(); if (!is('^')) return a; i++; const b = minus(); return r => { const x = a(r), y = b(r); return x === null || y === null ? null : x ** y; }; };
  const times = two(minus, { '*': (a, b) => a * b, '/': (a, b) => a / b }), plus = two(times, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  function atom() {
    const x = l[i++]; if (!x) throw new Fault('The formula is not finished.'); if (x.k === 'num') return () => x.v; if (x.k === 'col') { const n = numsOf(x.v); return r => n[r]; }
    if (x.k === 'op' && x.v === '(') { const a = plus(); need(')'); return a; } if (x.k !== 'fn') throw new Fault('Something is missing before “{name}”.', { name: x.text });
    need('('); const args = [plus()]; while (is(',')) { i++; args.push(plus()); } need(')'); if ((ONE.includes(x.v) && args.length > 1) || (x.v === 'ROUND' && args.length > 2)) throw new Fault('{name} takes one column or number.', { name: x.v });
    if (x.v !== 'Z') return r => F[x.v](args.map(a => a(r)));
    const v = used.map(args[0]).filter(n => n !== null && Number.isFinite(n)), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); return r => { const n = args[0](r); return n === null ? null : (n - m) / sd; };
  }
  const f = plus(); if (l[i]) throw new Fault('Something is missing before “{name}”.', { name: l[i].text }); return r => { const x = f(r); return x === null || !Number.isFinite(x) ? null : Number(x.toPrecision(12)); };
}

// ---- grouping: the cut points say where a new group begins
export const cutNames = (cuts, t) => (cuts.length ? [`< ${cuts[0]}`, ...cuts.slice(1).map((c, i) => t('{a} to < {b}', { a: cuts[i], b: c })), `≥ ${cuts.at(-1)}`] : []);

// The cells of one worked-out column, from a table whose other columns are ready.
export function cellsFor(made, s) {
  const h = height(s), names = s.cols.map(c => c.name), rows = Array.from({ length: h }, (_, r) => r), there = rows.map(r => s.cols.some(c => !c.made && c.cells[r])), get = n => { const c = s.cols.find(x => x.name === n); if (!c) throw new Fault('No column is called “{name}”.', { name: n }); return typed(c, h); };
  if (made.calc !== undefined) { const f = compile(made.calc, names, n => get(n).nums, rows.filter(r => there[r] && !s.out.has(r))); return rows.map(r => { const x = there[r] ? f(r) : null; return x === null ? '' : String(x); }); }
  const c = get(made.of); if (made.cuts) return c.nums.map(x => (x === null ? '' : made.names[made.cuts.filter(k => x >= k).length])); return c.cells.map((x, r) => (isBlank(x) ? '' : made.map[c.raw[r]] ?? x));
}
const needs = (made, names) => { if (made.of !== undefined) return [made.of]; try { return refs(made.calc, names); } catch { return []; } };

// ---- filters: { col, op, v, on }, all of those that are on have to be true. A row without a value there is left out.
const TRUE = { '=': (a, b) => a === b, '≠': (a, b) => a !== b, '<': (a, b) => a < b, '≤': (a, b) => a <= b, '>': (a, b) => a > b, '≥': (a, b) => a >= b };
export const OPS = Object.keys(TRUE);
export function filtered(s, filters = s.filters || []) {
  const h = height(s), off = new Set(); for (const f of filters) { const c = f.on && s.cols.find(x => x.name === f.col); if (!c) continue; const x = typed(c, h), num = x.type === 'number', v = num ? Number(f.v) : f.v; for (let r = 0; r < h; r++) { const a = num ? x.nums[r] : x.cells[r]; if (a === null || isBlank(a) || !TRUE[f.op](a, v)) off.add(r); } }
  return off;
}
export const filterText = f => `${f.col} ${f.op} ${f.v}`;

// After every edit: the worked-out columns, each after those it is made of, and then the filters. A column whose values stay the same stays the same object.
export function derive(s) {
  const made = s.cols.filter(c => c.made); if (!made.length && !s.filters?.length) return s.off?.size ? { ...s, off: new Set() } : s;
  const names = s.cols.map(c => c.name), state = new Map(); let now = { ...s, cols: [...s.cols] };
  const work = i => {
    const c = now.cols[i]; if (!c.made || state.get(i) === 'done') return; let cells = [], fault; state.set(i, 'busy');
    try { for (const n of needs(c.made, names)) { const j = names.indexOf(n); if (j < 0) continue; if (state.get(j) === 'busy') throw new Fault('This column is made of itself.'); work(j); } cells = cellsFor(c.made, now); } catch (e) { if (!(e instanceof Fault)) throw e; fault = [e.message, e.v]; }
    state.set(i, 'done'); const same = cells.length === c.cells.length && cells.every((x, r) => x === c.cells[r]); if (!same || String(fault) !== String(c.fault)) now.cols[i] = { ...c, cells: same ? c.cells : cells, fault };
  };
  now.cols.forEach((_, i) => work(i)); if (now.cols.every((c, i) => c === s.cols[i])) now = { ...now, cols: s.cols }; return { ...now, off: filtered(now) };
}
// A column got another name: the formulas and filters that use it follow.
export function renamed(s, from, to) {
  if (from === to) return s; const names = s.cols.map(c => c.name);
  return { ...s, cols: s.cols.map(c => { if (!c.made) return c; if (c.made.of === from) return { ...c, made: { ...c.made, of: to } }; if (!needs(c.made, names).includes(from)) return c; return { ...c, made: { calc: written(c.made.calc, names, from, to) } }; }), ...(s.filters && { filters: s.filters.map(f => (f.col === from ? { ...f, col: to } : f)) }) };
}
// How a column was made, in words that need no translation: for the R script.
export const recipe = c => (c.made.calc ?? (c.made.cuts ? c.made.names.map((n, i) => `${n}: ${[`${c.made.of} < ${c.made.cuts[0]}`, ...c.made.cuts.map((k, j) => `${c.made.of} >= ${k}${c.made.cuts[j + 1] === undefined ? '' : ` and < ${c.made.cuts[j + 1]}`}`)][i]}`).join('; ') : `${c.made.of}: ${Object.entries(c.made.map).map(([a, b]) => `${a} = ${b}`).join('; ')}`));
