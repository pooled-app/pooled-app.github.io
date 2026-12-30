// Where in the tables of an article the numbers of a sheet stand: which table, row and group. For "Verify in articles" on the Compare page.
//
// Tables are read from the places of the letters on the page, and that goes wrong now and then (pdf-table.js reads about 8 of 10 cells right in
// papers it has not seen). So this only adds to what source-check.js found: it never says that a printed number is not there. It speaks up when
// the row is certain, because other numbers of the same result stand in it: "this number is under the other group", "SD and mean are the other
// way round", "in this place the table prints 4.8 ± 1.4".
import { findTables } from './pdf-table.js';
import { armKey, norm, readColumn, statsIn } from './pdf-results.js';
import { readSentences } from './pdf-prose.js';
import { armOf, isVersus, same } from './extract.js';
import { index } from './source-check.js';

// ---- the article: its tables, and the section each number of the text stands in
const spotOf = h => `${h.page}/${h.n.run}/${h.n.from}`;
export function tablesOf(art) {
  if (art.tables) return art.tables; let list = []; try { list = art.given || findTables(art.pages); } catch { /* the rest of the check does not need them */ }
  art.tables = list.map(t => ({ ...t, cols: t.cols.map(c => ({ ...c, ...readColumn(c.head) })) })); art.seats = new Map(); const on = new Map();
  art.tables.forEach((t, ti) => t.rows.forEach((r, ri) => r.cells.forEach((c, ci) => { if (c) { const p = r.page ?? t.page; on.set(p, [...(on.get(p) || []), { t: ti, r: ri, c: ci, box: c.box }]); } })));
  for (const [p, cells] of on) for (const n of art.pages[p].numbers) { const x = n.x + n.w / 2, y = n.y + n.h / 2, at = cells.find(({ box: b }) => x > b.x - 1 && x < b.x + b.w + 1 && y > b.y - 2 && y < b.y + b.h + 2); if (at) art.seats.set(`${p}/${n.run}/${n.from}`, at); }
  return art.tables;
}
// 'results', 'methods', … or 'end' for a list of references. '' when the article does not say.
const YEAR = /\b(?:19|20)\d\d\b|doi/i, WAY = p => (x, y) => `${p}/${Math.round(x)}/${Math.round(y)}`;
export function sectionsOf(art) {
  if (art.sections) return art.sections; art.sections = new Map(); let l = []; try { l = readSentences(art.pages, tablesOf(art)); } catch { /* as above */ }
  // After the references may come tables and appendices, so a part of the list is known by its years.
  l.forEach((s, i) => { const is = s.section !== 'end' ? s.section : [s, l[i + 1], l[i + 2]].some(q => q?.section === 'end' && YEAR.test(q.text)) ? 'end' : ''; if (is) for (const c of s.at) if (c) art.sections.set(WAY(c.page)(c.x, c.y), is); });
  return art.sections;
}
export const sectionOf = (art, h) => sectionsOf(art).get(WAY(h.page)(h.n.x, h.n.y)) || '';
// The article, ready to be searched: without the years, volumes and pages of its references.
// A cell of a table that was not read, "11.6 (6.0)", is no reference: that has words, or a volume and pages.
const CITING = /(?:\p{L}[^\p{L}]*){8}|\d\s*[;:(]\s*\d+[^±]*[:–-]\s*\w?\d|doi/iu;
export function articleIndex(pages) { const art = { pages }; tablesOf(art); sectionsOf(art); return Object.assign(art, index(pages, h => { const r = pages[h.page].runs[h.n.run].str; return !art.seats?.has(spotOf(h)) && CITING.test(r) && !/\bn\s*[=:]\s*$/i.test(r.slice(0, h.n.from)) && sectionOf(art, h) === 'end'; })); }

// ---- the sheet: what a column holds, by its heading, and the group it is about: "Drug · Mean", "sd.e". Both, for one column with "3.1 ± 1.2".
const edge = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), SD = edge('sd|s\\.d\\.|std\\.?(?:\\s?dev(?:iation)?\\.?)?|standard deviations?|ss|standart sapma|الانحراف المعياري|انحراف معياري'), MEAN = edge('means?|average|ortalama|المتوسط|متوسط'), SIZE = edge('n|total|sample size|toplam|العدد|المجموع|العدد الكلي');
export const kindOf = name => { let k = [['sd', SD], ['mean', MEAN]].filter(([, x]) => x.test(name)); if (!k.length) k = SIZE.test(name) ? [['n', SIZE]] : []; const rest = k.reduce((s, [, x]) => s.replace(x, ' '), name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); return { is: k.map(x => x[0]).join('+'), group: rest }; };
const COUNTS = new Set('event events responders responder cases case no number percent percentage median iqr se sem ci lower upper min max q1 q3 p value values score scores for in of the and at with group arm patients participants olay vaka için'.split(' ')), ARM = /^(?:study |trial |treatment )?(?:arms?|groups?|conditions?|allocation|treatments?|interventions?|kol|grup|tedavi|المجموعة|الذراع|العلاج)$/;
const words = s => norm(s).replace(/(?<!\p{L})cases? (?=group|arm)/gu, 'casegroup ').split(' ').filter(w => w && !COUNTS.has(w)), minus = (a, b) => a.filter(w => !b.includes(w)), versus = s => isVersus(s) || /^(?:c|ctrl|cont|plc|pbo)$/.test(s);
// "pain drug", "pain placebo" → drug and placebo are the groups. [] when the headings do not tell.
function labelsOf(heads) {
  const l = [...new Set(heads.map(h => h.join(' ')))].map(s => s.split(' ').filter(Boolean)), pairs = new Map();
  if (l.length === 2 && l.every(w => w.length) && !(minus(...l).length && minus(l[1], l[0]).length)) return l.map(w => w.join(' '));   // "metformin" and "metformin + drug"
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = minus(l[i], l[j]).join(' '), b = minus(l[j], l[i]).join(' '); if (!a || !b) continue; const k = [a, b].sort().join('|'), p = pairs.get(k) || { of: [a, b], n: 0, known: versus(a) || versus(b) || [a, b].some(x => armOf(x) !== null) }; p.n++; pairs.set(k, p); }
  const all = [...pairs.values()], sure = all.filter(p => p.known).sort((a, b) => b.n - a.n), best = sure[0] || (all.length === 1 ? all[0] : null); if (!best) return [];
  return [...new Set([...best.of, ...(sure[0] ? sure.filter(p => p.of.some(x => best.of.includes(x) && versus(x))).flatMap(p => p.of) : [])])];
}
// The numbers of a study in one sheet, put together by result: [{ topic, of: [{ cell, i, v, kind, label }] }]. cells: as checkRows() makes them.
export function resultsOf(cells) {
  const at = cells[0]?.r.cells.findIndex(c => ARM.test(same(c.name))) ?? -1, said = at < 0 ? [] : [...new Set(cells.map(x => same(x.r.cells[at]?.v || '')).filter(Boolean))], long = said.length > 1, kinds = new Map(cells.map(x => { const k = kindOf(x.c.name); return [x, { is: k.is, words: words(k.group) }]; }));
  const labels = long ? said : labelsOf([...kinds.values()].map(k => k.words)), split = labels.map(s => [s, s.split(' ')]).sort((a, b) => b[1].length - a[1].length), blocks = new Map(), rows = new Map();
  if (long) for (const x of cells) { const k = [x.r.cells[at].v, ...x.r.cells.filter((c, i) => i !== at && !/\d/.test(c.v)).map(c => c.v)].join('|'); rows.set(k, (rows.get(k) || new Set()).add(x.r)); }
  const twice = [...rows.values()].some(s => s.size > 1), idOf = new Map();
  for (const x of cells) {
    const k = kinds.get(x), label = long ? same(x.r.cells[at].v) : split.find(([, w]) => w.every(q => k.words.includes(q)))?.[0] || '', topic = long ? k.words : minus(k.words, label.split(' ')), text = x.r.cells.filter((c, i) => i !== at && !/\d/.test(c.v) && c.v.length < 80).map(c => c.v).join(' '); if (!idOf.has(x.r)) idOf.set(x.r, idOf.size);
    const key = JSON.stringify([topic.join(' '), long && !twice ? text : idOf.get(x.r)]), b = blocks.get(key) || { topic: [...new Set([...topic, ...words(text)])], of: [] }; blocks.set(key, b);
    x.numbers.forEach((n, i) => b.of.push({ cell: x, i, v: n.v, label, kind: k.is === 'sd+mean' ? (x.numbers.length < 2 ? '' : i ? 'sd' : 'mean') : k.is }));
  }
  return { labels, blocks: [...blocks.values()] };
}

// ---- both together
const like = (w, l) => l.some(x => x === w || (w.length > 3 && x.length > 3 && (x.startsWith(w) || w.startsWith(x))));
// Which group of the table each group of the sheet is, by their names. {} when that is not certain.
function byName(labels, arms) {
  const out = {}, free = () => arms.filter(a => !Object.values(out).includes(a)), one = (s, l) => { if (l.length === 1) out[s] = l[0]; };
  for (const s of labels) one(s, arms.filter(a => a.key === armKey(s))); for (const s of labels) if (!out[s]) { const w = words(s).filter(q => q.length > 2); if (w.length) one(s, free().filter(a => w.every(q => like(q, words(a.name))))); }
  for (const s of labels) if (!out[s] && versus(s) && labels.filter(versus).length === 1) one(s, free().filter(a => isVersus(a.name)));
  for (const s of labels) if (!out[s] && armOf(s) === 0) one(s, free().filter(a => armOf(a.name) === 0)); const open = labels.filter(s => !out[s]); if (labels.length === arms.length && open.length === 1) one(open[0], free());
  return labels.every(s => out[s]) && new Set(Object.values(out)).size === labels.length ? out : {};
}
// "69 of 128" where the article prints 53.9%, and the other way round. → Map(cell → { is, forms: [{ page, n, text }], share: { e, n, p } }).
// 'converted' when both groups fit a percentage with a decimal, side by side; one alone can be chance, so that is 'possible'.
const PCT = /^\s*%|^\s*\)?\s*(?:percent|per cent)/i;
export function sharesOf(cells, art) {
  const out = new Map(), seat = h => art.seats?.get(spotOf(h)), isPct = h => { const s = seat(h), t = s && art.tables[s.t]; return PCT.test(art.pages[h.page].runs[h.n.run].str.slice(h.n.to)) || (!!t && statsIn([t.rows[s.r].label, t.rows[s.r].section, t.cols[s.c].all].join(' ')).includes('pct')); };
  const list = art.shares ??= [...art.at].flatMap(([v, l]) => (v <= 100 ? l.filter(h => !h.unclear && isPct(h)).map(h => ({ v, h, d: (/[.,·](\d+)$/.exec(h.n.v)?.[1] || '').length })) : []));
  for (const b of resultsOf(cells).blocks) {
    const topic = b.topic.filter(w => w.length > 2), fits = [], sides = new Set(b.of.map(x => x.label));
    for (const s of sides) {
      const l = b.of.filter(x => x.label === s), n = l.find(x => x.kind === 'n')?.v[0], ev = l.filter(x => x.kind === '' && x.cell.numbers.length === 1), pct = ev.find(x => /%|percent|proportion|yüzde|نسبة/i.test(x.cell.c.name)), e = ev.find(x => x !== pct && Number.isInteger(x.v[0]));
      const p = pct && !Number.isInteger(pct.v[0]) && pct.v[0] < 1 ? 100 * pct.v[0] : e && n > 0 && e.v[0] <= n ? 100 * e.v[0] / n : null; if (p === null || !(p > 0 && p < 100)) continue;
      const near = list.filter(q => Math.abs(q.v - p) <= .5 * 10 ** -q.d + 1e-9).map(q => { const a = seat(q.h), r = a && art.tables[a.t].rows[a.r]; return { ...q, like: r && topic.length ? topic.filter(w => like(w, words(`${r.section} ${r.label}`))).length / topic.length : 0 }; }).sort((x, y) => y.like - x.like || y.d - x.d); if (near.length) fits.push({ x: pct && pct.v[0] < 1 ? pct : e, e: e?.v[0], n, p, near });
    }
    let both = null; if (fits.length > 1) for (const a of fits[0].near) { const at = seat(a.h), c = a.d && fits[1].near.find(c => { const to = seat(c.h); return c.d && c.h.page === a.h.page && c.h.n !== a.h.n && (at || to ? at && to && at.t === to.t && at.r === to.r && a.like >= .5 : Math.abs(c.h.y - a.h.y) < 4 * a.h.h); }); if (c) { both = [a, c]; break; } }
    fits.forEach((f, i) => { const q = both && i < 2 ? both[i] : f.near[0]; if (both ? i < 2 : q.d && q.like >= .5) out.set(f.x.cell, { is: both ? 'converted' : 'possible', forms: [{ page: q.h.page, n: q.h.n, text: `${q.h.n.v}%` }], share: { e: f.e, n: f.n, p: Number(f.p.toFixed(q.d)) } }); });
  }
  return out;
}
// The same number on the pages of the file: where the most of its row stands beside it. row: the numbers of that row. → a hit, or null
export function onPages(art, v, row) {
  let best = null, most = 0; const all = art.at.get(v) || [], near = h => { let k = 0; for (const x of row) if (x !== v && (art.at.get(x) || []).some(q => q.page === h.page && Math.abs(q.n.y - h.n.y) < 1.5 * h.n.h)) k++; return k; };
  for (const h of all) { const k = near(h) + (art.seats?.has(spotOf(h)) ? .5 : 0); if (k > most) { best = h; most = k; } } return most >= 1 || all.length === 1 ? best || all[0] : null;
}
const SPREAD = /^\D*?([-−–]?\d[\d.,·]*)\s*(±|\+\/?-|\()\s*(\d[\d.,·]*)\s*\)?\D*$/;
// → for the numbers it can place: Map(cell → [{ is, hit, table, row, col, prints, own }]), one for each number, null where nothing is certain. is:
// 'right' under its own group, 'swap' under another one, 'order' mean and SD changed over, 'row' in the row while the groups are not known, 'not' when
// the row is certain and has another number there (prints).
// only(page, y): whether a row may be used, when a person marked the place to look in.
export function checkTables(cells, art, only = () => true) {
  const tables = tablesOf(art), out = new Map(), { labels, blocks } = resultsOf(cells); if (!tables.length) return out;
  const armsOf = t => t.arms ??= [...t.cols.reduce((m, c, i) => { if (t.cols.some(c => c.kind === 'group' && c.arm) ? c.kind === 'group' && c.arm : c.n) { const k = c.arm ? armKey(c.arm) : `n=${c.n}`, a = m.get(k) || { key: k, name: c.arm || `n = ${c.n}`, cols: [], n: '' }; a.cols.push(i); a.n ||= c.n; m.set(k, a); } return m; }, new Map()).values()];
  for (const b of blocks) {
    const near = new Map(), topic = b.topic.filter(w => w.length > 2);
    b.of.forEach((x, i) => { if (x.kind === 'n') return; for (const v of new Set(x.v.map(Math.abs))) for (const h of art.at.get(v) || []) { const s = !h.unclear && art.seats.get(spotOf(h)); if (!s || !only(h)) continue; const k = `${s.t}/${s.r}`, e = near.get(k) || { t: s.t, r: s.r, got: [] }; e.got.push({ i, c: s.c, h, v }); near.set(k, e); } });
    const rows = [...near.values()].map(e => { const t = tables[e.t], r = t.rows[e.r], w = words(`${r.section} ${r.label}`), share = topic.length ? topic.filter(q => like(q, w)).length / topic.length : 0, own = words(r.label), mine = own.length ? own.filter(q => like(q, topic)).length / own.length : 0; return { ...e, share, mine, n: new Set(e.got.map(g => g.v)).size, score: new Set(e.got.map(g => g.v)).size + 1.5 * share + 1.5 * mine }; }).sort((x, y) => y.score - x.score);
    b.rows = rows.filter(e => e.score > rows[0].score - .01 && (e.n > 1 || (e.share >= .5 && e.mine >= .5)));
  }
  // The groups: by their names, or else by where most of the numbers stand.
  const votes = new Map(); for (const b of blocks) if (b.rows.length === 1) { const e = b.rows[0], arms = armsOf(tables[e.t]); b.of.forEach((x, i) => { if (!x.label) return; const l = arms.filter(a => e.got.some(g => g.i === i && a.cols.includes(g.c))); if (l.length === 1) { const k = votes.get(x.label) || new Map(); k.set(l[0].key, (k.get(l[0].key) || 0) + 1); votes.set(x.label, k); } }); }
  const most = {}; for (const [s, m] of votes) { const l = [...m].sort((a, b) => b[1] - a[1]), all = l.reduce((n, x) => n + x[1], 0); if (l[0][1] > 3 && l[0][1] >= .75 * all) most[s] = l[0][0]; }
  // Or by their size, when each group has one of its own: "(n = 201)" and "(n = 99)".
  const sizes = {}; for (const s of labels) { const l = [...new Set(blocks.flatMap(b => b.of).filter(x => x.label === s && x.kind === 'n').map(x => String(x.v[0])))]; if (l.length === 1) sizes[s] = l[0]; }
  const bySize = arms => { const o = {}; for (const s of labels) { const l = arms.filter(a => a.n && a.n === sizes[s]); if (l.length === 1) o[s] = l[0]; } return labels.length > 1 && arms.length === labels.length && labels.every(s => o[s]) && new Set(Object.values(o)).size === labels.length ? o : null; };
  const groupsOf = t => { if (t.said) return t.said; const arms = armsOf(t), names = labels.length > 1 && arms.length > 1 ? byName(labels, arms) : {}; if (labels.every(s => names[s])) return t.said = names; const size = bySize(arms); if (size) return t.said = size; const l = Object.fromEntries(labels.map(s => [s, arms.find(a => a.key === most[s])])); return t.said = labels.length > 1 && labels.every(s => l[s]) && new Set(Object.values(l)).size === labels.length ? l : {}; };
  for (const t of tables) delete t.said;
  for (const b of blocks) b.of.forEach((x, i) => {
    const put = y => { if (!out.has(x.cell)) out.set(x.cell, x.cell.numbers.map(() => null)); out.get(x.cell)[x.i] = y; };
    const tell = b.rows.map(e => {
      const t = tables[e.t], r = t.rows[e.r], arm = groupsOf(t)[x.label], base = c => ({ table: t.name, row: [r.section, r.label].filter((s, k, l) => s && s !== l[k - 1]).join(' · '), col: c === undefined ? '' : t.cols[c].all, page: r.page ?? t.page });
      if (x.kind === 'n') { if (!arm?.n) return null; const v = String(x.v[0]), other = armsOf(t).find(a => a !== arm && a.n === v); return v !== arm.n && other && Object.values(groupsOf(t)).includes(other) ? { is: 'swap', ...base(other.cols[0]), own: arm.name, prints: `n = ${arm.n}`, size: true } : null; }
      const mine = e.got.filter(g => g.i === i), others = new Set(e.got.filter(g => g.i !== i && !x.v.map(Math.abs).includes(g.v)).map(g => g.v)).size, sure = others > 1 || (others && e.share >= .5);
      const its = arm ? arm.cols.filter(c => /\d/.test(r.cells[c]?.text || '') && String(t.cols[c].stats) !== 'n' && !/\bn$/i.test(t.cols[c].all)) : [], ok = arm ? mine.filter(g => arm.cols.includes(g.c)) : mine;
      if (ok.length) {
        const g = ok[0], m = SPREAD.exec(r.cells[g.c].text), said = m && (m[2] !== '(' || statsIn([t.title, r.section, r.label, t.cols[g.c].all, t.notes].join(' ')).some(s => s === 'sd' || s === 'se') && !statsIn([r.label, t.cols[g.c].all].join(' ')).some(s => s === 'pct' || s === 'count')), num = s => Math.abs(Number(s.replace(/[−–]/, '-').replace(/·/g, '.').replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.')));
        const turned = said && num(m[1]) !== num(m[3]) && ((x.kind === 'sd' && num(m[1]) === g.v) || (x.kind === 'mean' && num(m[3]) === g.v)) && ok.length === 1; return { is: turned ? 'order' : arm ? 'right' : 'row', hit: g.h, ...base(g.c), prints: turned ? r.cells[g.c].text : '' };
      }
      const theirs = arm && mine.find(g => Object.values(groupsOf(t)).some(a => a !== arm && a.cols.includes(g.c))); if (theirs && sure) return { is: 'swap', hit: theirs.h, ...base(theirs.c), own: arm.name, prints: its.length === 1 ? r.cells[its[0]].text : '' };
      if (!arm || !sure) return null; const beside = its.filter(c => (r.cells[c].text.match(/\d+(?:[.,·]\d+)*/g) || []).length > 1 && e.got.some(g => g.c === c && b.of[g.i].label === x.label)), c = beside.length === 1 ? beside[0] : its.length === 1 && !e.got.some(g => g.c === its[0]) ? its[0] : undefined; if (c === undefined) return null;
      const box = r.cells[c].box, page = r.page ?? t.page, n = art.pages[page].numbers.find(n => { const s = art.seats.get(`${page}/${n.run}/${n.from}`); return s && s.t === e.t && s.r === e.r && s.c === c; }); return box && n ? { is: 'not', hit: { page, n }, ...base(c), prints: r.cells[c].text, near: beside.length === 1 || e.share >= .6 } : null;
    }).filter(Boolean);
    const best = ['right', 'row', 'order', 'swap', 'not'].map(k => tell.find(y => y.is === k)).find(Boolean); if (best && (best.is !== 'not' || tell.length === 1)) put(best);
  });
  return out;
}
