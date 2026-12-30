// Three to five people's sheets of the same review. One list grows sheet by sheet: the second is matched to the first, the third to what the two have
// together, and so on, with the rules of sheets.js. No page code here; assets/many-page.js shows it, and tests/sheets.html holds the cases.
//
// together(sheets, links, rules) → { sheet, lines: [[row of person 1, …]], cols: [{ id, name, leaf, has: [column of person 1, …] }], questions: [[], for person 2, …] }
//   sheet: the grown list, laid out like the first sheet. A row or column a person does not have is null. links: [{}, for person 2, …].
// valuesOf(all, { judge, rules }) → [{ id, line, col, study, arm, key, says, is, groups, most }], one for each value two people or more extracted.
//   is: 'same', 'missing' (nobody disagrees, but somebody left it empty), 'most' (more than half say the same) or 'different'. most: what they say.
//   judge: the person who settled the differences. Theirs is the agreed value, and it never counts as agreement.
import { agreedSheet, compareSheets, equal, gapOf, isCount, layout, rounded } from './sheets.js';

export function together(sheets, links = [], rules = {}) {
  let sheet = sheets[0], L = layout(sheet), lines = L.items.map(x => [x]), at = new Map(L.items.map((x, i) => [x.id, i])), cols = L.cols.map(c => ({ ...c, has: [c.id] })), tells = [], questions = [[]];
  sheets.slice(1).forEach((s, n) => {
    const k = n + 1, r = compareSheets(sheet, s, links[k] || {}, rules), pick = Object.fromEntries(r.units.map(u => [u.id, { pick: u.is === 'b' ? 'b' : 'a' }])), next = agreedSheet(sheet, s, links[k] || {}, pick, rules, r), width = Math.max(0, ...L.cols.map(c => c.id)) + 1, none = Array(k).fill(null);
    lines = r.lines.map(([x, y]) => [...(x ? lines[at.get(x.id)] : none), y]); cols = r.cols.map(([a, b]) => (a ? { ...cols.find(c => c.id === a.id), has: [...cols.find(c => c.id === a.id).has, b?.id ?? null] } : { ...b, id: width + r.only.b.indexOf(b), has: [...none, b.id] })).sort((a, b) => a.id - b.id);
    questions.push(r.questions); tells = r.tells; sheet = next; L = layout(sheet); at = new Map(r.lines.map((_, i) => [L.body + i, i]));
  });
  return { sheet, body: L.body, who: L.who, year: L.year, lines, cols, questions, tells };
}

export function valuesOf(all, { judge = null, rules = {} } = {}) {
  const none = v => { const g = gapOf(v); return g === 'empty' || (!!rules.blanks && !!g); }, L = layout(all.sheet), out = [];
  all.lines.forEach((row, line) => {
    const it = L.items.find(x => x.id === all.body + line), study = it?.study || '', arm = all.tells.map(id => it?.cells[id]).filter(Boolean).join(' · ');
    for (const c of all.cols) {
      if (c.id === all.who || c.id === all.year) continue; const says = row.map((x, i) => (x && c.has[i] !== null && c.has[i] !== undefined ? x.cells[c.has[i]] || '' : null)), voices = says.map((v, i) => (i === judge ? null : v)), here = voices.filter(v => v !== null); if (here.length < 2) continue;
      const full = here.filter(v => !none(v)); if (!full.length) continue; const alike = (a, b) => equal(a, b) || (!!rules.round && !isCount(c.leaf || c.name) && rounded(a, b)), groups = []; voices.forEach((v, i) => { if (v === null || none(v)) return; const g = groups.find(g => alike(g.v, v)); if (g) g.by.push(i); else groups.push({ v, by: [i] }); });
      groups.sort((a, b) => b.by.length - a.by.length); const most = groups[0].by.length * 2 > full.length ? groups[0] : null, gap = groups.length === 1 && full.length === here.length && !!gapOf(full[0]);
      out.push({ id: JSON.stringify([row.map(x => x?.id ?? null), c.has]), line, col: c.id, study, arm, key: c.name, bare: c.bare, says, is: groups.length > 1 ? (most ? 'most' : 'different') : full.length < here.length ? 'missing' : 'same', groups, most, ...(gap ? { gap } : {}) });
    }
  });
  return out;
}
// What was agreed: { ok, v }. c: { pick: 'p0' to 'p4' (the value of that person), 'own' with v, or 'none' }.
export function agreedValue(u, c = {}, judge = null) {
  if (u.is === 'same') return { ok: true, v: u.groups[0].v }; if (c.pick === 'none') return { ok: true, v: '' }; if (c.pick === 'own') { const v = String(c.v ?? '').trim(); return { ok: !!v, v }; }
  if (c.pick) return { ok: true, v: u.says[Number(c.pick.slice(1))] || '' }; const j = judge === null ? null : u.says[judge]; return j && gapOf(j) !== 'empty' ? { ok: true, v: j, judge: true } : { ok: false, v: '' };
}
export function agreedMany(all, values, choices, judge = null) {
  const rows = all.sheet.rows.map(r => [...r]); for (const u of values) if (u.is !== 'same') rows[all.body + u.line][u.col] = agreedValue(u, choices[u.id], judge).v;
  return { ...all.sheet, rows };
}
// The shared columns for agree.js: only the people who count, so without the judge.
export const manyColumns = (all, people) => all.cols.filter(c => c.id !== all.who && c.id !== all.year && people.filter(i => c.has[i] !== null && c.has[i] !== undefined).length > 1).map(c => ({ id: c.id, name: c.name, leaf: c.leaf, rows: all.lines.map((row, line) => ({ study: layout(all.sheet).items.find(x => x.id === all.body + line)?.study || '', says: people.map(i => (row[i] && c.has[i] !== null && c.has[i] !== undefined ? row[i].cells[c.has[i]] || '' : null)) })).filter(r => r.says.filter(v => v !== null).length > 1) }));
