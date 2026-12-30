// The Statistics page's table: what it holds, and the spreadsheet it is typed in. Nothing here is saved or sent.
//
// A table is never changed in place: every edit makes a new one that shares the columns it did not touch, so undo only keeps the old
// ones, and a column is worked out again only when it changed.
// { cols: [{ name, cells, from, note, type, labels, order, missing, keep, extra, made, fault }], n, named, out, filters, off }
//   cells: texts, short of the empty end. from: its name in the file. note: a description. type, labels, order, missing, extra: see
//   column() in stats.js. keep: answers that nobody has are shown too. n: rows on the screen. out: numbers of the rows left out.
//   given: the person named this column, so a name of its own stays when a table without names is pasted. of: the example this table came from (stats-page.js).
//   made, fault, filters: columns worked out from others, and filters (stats-calc.js). off: the rows that the filters leave out.
import { column, hasNames, onlyOnce, isBlank } from './stats.js';
import { parseTable } from './table.js';
import { derive, height, renamed, typed } from './stats-calc.js';

const ROWS = 20, COLS = 5, MOST = 300, STEPS = 50;
const lasts = new WeakMap(), last = cells => { if (!lasts.has(cells)) lasts.set(cells, cells.findLastIndex(Boolean) + 1); return lasts.get(cells); };   // rows up to the last one that is not empty
const clean = v => String(v ?? '').replace(/\0/g, '').replace(/\s+/g, ' ').trim();

export const empty = nameOf => ({ cols: Array.from({ length: COLS }, (_, i) => ({ name: nameOf(i), cells: [] })), n: ROWS, named: false, out: new Set() });
// There is always one empty row and one empty column after the last, to type on.
function tidy(s, nameOf) {
  const end = s.cols.at(-1), cols = (!end || end.made || last(end.cells)) && s.cols.length < MOST ? [...s.cols, { name: onlyOnce(nameOf(s.cols.length), new Set(s.cols.map(c => c.name))), cells: [] }] : s.cols;
  return { ...s, cols, n: Math.max(ROWS, height(s) + 1), of: height(s) ? s.of : undefined };
}
export function fromRows(rows, nameOf, head) {
  const full = rows.map(r => r.map(clean)).filter(r => r.some(Boolean)), named = head ?? hasNames(full), first = named ? full[0] : [], body = named ? full.slice(1) : full, width = Math.min(MOST, full.reduce((n, r) => Math.max(n, r.length), 0)), used = new Set(), cols = [];
  for (let i = 0; i < width; i++) { const cells = body.map(r => r[i] ?? ''); if (first[i] || cells.some(Boolean)) cols.push({ name: onlyOnce(first[i] || nameOf(cols.length), used), cells, ...(first[i] && { from: first[i] }) }); }
  return tidy({ cols, n: 0, named, out: new Set() }, nameOf);
}
// The first row becomes the names of the columns, or goes back to being a row.
export function promote(s, on, nameOf) {
  if (on === s.named || !height(s)) return s; const used = new Set(), by = on ? -1 : 1;
  const cols = s.cols.map((c, i) => { if (c.made) return { ...c, name: onlyOnce(c.name, used) }; const { from, ...rest } = c, top = c.cells[0]; return on ? { ...rest, name: onlyOnce(top || (c.given ? c.name : nameOf(i)), used), cells: c.cells.slice(1), ...(top && { from: top }) } : { ...rest, name: onlyOnce(nameOf(i), used), cells: last(c.cells) || from ? [from ?? '', ...c.cells] : [] }; });
  return tidy({ ...s, cols, named: on, out: new Set([...s.out].map(r => r + by).filter(r => r >= 0)) }, nameOf);
}
// A block of cells, with its top left corner at row r and column c.
export function put(s, r, c, block, nameOf) {
  const cols = [...s.cols], wide = Math.min(MOST - c, block.reduce((n, x) => Math.max(n, x.length), 0)), used = new Set(cols.map(x => x.name));
  while (cols.length < c + wide) cols.push({ name: onlyOnce(nameOf(cols.length), used), cells: [] });
  for (let j = 0; j < wide; j++) { if (cols[c + j].made) continue; const old = cols[c + j].cells, cells = Array.from({ length: Math.max(old.length, r + block.length) }, (_, i) => old[i] ?? ''); block.forEach((row, i) => { cells[r + i] = clean(row[j]); }); cols[c + j] = { ...cols[c + j], cells }; }
  return tidy({ ...s, cols }, nameOf);
}
export const setColumn = (s, i, what) => { const x = what.name ? renamed(s, s.cols[i].name, what.name) : s; return { ...x, cols: x.cols.map((c, j) => (j === i ? { ...c, ...what, ...(what.name && { given: true }) } : c)) }; };
// A new column stands after the last one that is in use.
export function addColumn(s, col, nameOf) { const i = s.cols.findLastIndex(c => c.made || last(c.cells)) + 1, used = new Set(s.cols.slice(0, i).map(c => c.name)), mine = { cells: [], ...col, name: onlyOnce(col.name, used) }; return tidy({ ...s, cols: [...s.cols.slice(0, i), mine, ...s.cols.slice(i).map(c => ({ ...c, name: onlyOnce(c.name, used) }))] }, nameOf); }
// Rows taken away for good; what was left out below them moves up with its row.
export function dropRows(s, list, nameOf) {
  const gone = new Set(list), up = r => r - list.filter(x => x < r).length;
  return tidy({ ...s, cols: s.cols.map(c => ({ ...c, cells: c.cells.filter((_, r) => !gone.has(r)) })), out: new Set([...s.out].filter(r => !gone.has(r)).map(up)) }, nameOf);
}
export const dropColumns = (s, list, nameOf) => { const cols = s.cols.filter((_, i) => !list.includes(i)); return cols.some(c => !c.made) ? tidy({ ...s, cols }, nameOf) : empty(nameOf); };
// A newer file of the same study: its columns keep the names, kinds, labels and order given before, found by their name in the file.
export function carry(old, s, nameOf) {
  const by = new Map(old.cols.filter(c => c.made || last(c.cells)).map(c => [c.from ?? c.name, c])), used = new Set();
  const now = { ...s, filters: old.filters, cols: s.cols.map(c => { const o = by.get(c.name); if (!o || o.made) return { ...c, name: onlyOnce(c.name, used) }; const { cells, from, ...kept } = o; return { ...c, ...kept, name: onlyOnce(o.name, used) }; }) };
  return old.cols.filter(c => c.made && !now.cols.some(x => x.name === c.name)).reduce((x, c) => addColumn(x, c, nameOf), now);
}
// Text from a spreadsheet, a CSV file or a page → rows of cells. Without tabs, commas part the cells only when every line has as many of them,
// and a list of numbers such as 3,14 is one column.
export function cellsOf(text) {
  const s = text.replace(/\r\n?/g, '\n').replace(/\n+$/, ''), lines = s.split('\n').filter(l => l.trim()); if (s.includes('\t')) return parseTable(s, { all: true, sep: '\t' });
  const even = sep => { const n = lines.map(l => parseTable(l, { all: true, sep })[0]?.length ?? 0); return n[0] > 1 && n.every(x => x === n[0]); }, sep = lines.length < 2 ? '\0' : even(';') ? ';' : !lines.every(l => /^\s*[-+−]?\d+,\d+\s*$/.test(l)) && even(',') ? ',' : '\0';
  return parseTable(s, { all: true, sep });
}

// The table as the tests read it: without empty rows, the rows left out and columns with nothing in them. at: the column's place on the sheet.
const known = new WeakMap(); let seen = [];
export function columnsOf(s) {
  const n = height(s), rows = []; let out = 0, off = 0;
  for (let r = 0; r < n; r++) if (s.cols.some(c => c.cells[r])) { if (s.out.has(r)) out++; else if (s.off?.has(r)) off++; else rows.push(r); }
  if (rows.length === seen.length && rows.every((r, i) => r === seen[i])) { /* the same rows as last time: what is known still holds */ } else seen = rows;
  const cols = s.cols.flatMap((c, at) => {
    if (!last(c.cells)) return []; const k = known.get(c); if (k?.rows === seen) { k.col.at = at; return [k.col]; }
    const extra = c.keep ? [...new Set([...c.cells.filter(x => !isBlank(x) && !(c.missing || []).includes(x)), ...(c.extra || [])])] : [], all = out || off ? typed(c, n) : null, col = column(c.name, seen.map(r => c.cells[r] ?? ''), { ...c, ...(all && { type: all.type }), extra });
    Object.assign(col, { at }, all && { auto: all.auto, personal: all.personal, answers: all.levels.length });   // leaving rows out does not change what kind of column it is
    known.set(c, { rows: seen, col }); return [col];
  });
  return { cols, n: rows.length, out, off };
}

// ---- the spreadsheet on the page
export const SIGN = { number: '#', ordinal: '≡', group: '●', id: 'ID' }, KINDS = { number: 'Continuous', ordinal: 'Ordinal', group: 'Nominal', id: 'ID' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NUM = 54;   // width of the row numbers

// box: an empty element. fresh(): the sheet shows an example, which a pasted table replaces. changed(table, before): after every edit. head(i, button): a column's name was pressed. leave(): the way out for the keyboard. whole(rows): a table with all the names of this one was pasted. locked(): something was pasted over a worked-out column.
export function initSheet({ box, t, rtl, changed, fresh, whole, locked, head, leave }) {
  const nameOf = i => t('Col {n}', { n: i + 1 }), T = (s, v) => esc(t(s, v));
  let now = empty(nameOf), past = [], next = [], at = { r: 0, c: 0 }, to = { r: 0, c: 0 }, typing = false, dirty = false, wide = [], start = [], view = columnsOf(now), drag = false;
  box.innerHTML = `<div class="sh-all" role="grid" aria-multiselectable="true"><div class="sh-head" role="row"></div><div class="sh-rows" role="rowgroup"></div><input class="sh-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></div>`;
  const all = box.firstElementChild, [top, rows, inp] = all.children, small = matchMedia('(max-width:899px)'), H = () => (small.matches ? 44 : 30), HEAD = () => (small.matches ? 46 : 38);
  const one = () => at.r === to.r && at.c === to.c, cell = (r, c) => now.cols[c]?.cells[r] ?? '', range = () => ({ r1: Math.min(at.r, to.r), r2: Math.max(at.r, to.r), c1: Math.min(at.c, to.c), c2: Math.max(at.c, to.c) });

  function measure() {
    wide = now.cols.map(c => { let m = c.name.length + 4; for (let r = 0; r < 60; r++) m = Math.max(m, (c.cells[r] || '').length); return Math.round(Math.min(230, Math.max(84, m * 7.9 + 18))); });
    let x = NUM; start = wide.map(w => (x += w) - w); all.style.width = `${x}px`; all.style.height = `${HEAD() + now.n * H()}px`; all.style.setProperty('--h', `${H()}px`); all.style.setProperty('--hd', `${HEAD()}px`); all.ariaRowCount = now.n + 1; all.ariaColCount = now.cols.length + 1;
  }
  function paintHead() {
    const by = new Map(view.cols.map(c => [c.at, c]));
    top.innerHTML = `<div class="sh-n" role="columnheader"><span class="sr">${T('Row')}</span></div>${now.cols.map((c, i) => { const v = by.get(i), kind = v?.type, watch = v?.auto && (v.personal || kind === 'id'); return `<div role="columnheader" style="width:${wide[i]}px"><button type="button" data-col="${i}" title="${esc(c.note || c.made?.calc || c.name)}"${v ? ` aria-label="${esc(c.name)}, ${T(KINDS[kind])}${watch ? `, ${T('may show who a person is')}` : ''}"` : ''}>${v ? `<i class="sh-k" data-k="${kind}" aria-hidden="true">${SIGN[kind]}</i>` : ''}${c.made ? '<i class="sh-fx" aria-hidden="true">ƒ</i>' : ''}<bdi>${esc(c.name)}</bdi>${watch ? '<i class="sh-dot"></i>' : ''}</button></div>`; }).join('')}`;
  }
  // Only the rows that can be seen, and a few above and below, are on the page.
  function paint() {
    const h = H(), a = Math.max(0, Math.floor(box.scrollTop / h) - 6), b = Math.min(now.n, a + Math.ceil((box.clientHeight || 600) / h) + 12), g = range(), many = g.r1 !== g.r2 || g.c1 !== g.c2, sieve = now.filters?.some(f => f.on), bad = new Map(view.cols.filter(c => c.bad.length).map(c => [c.at, new Set(c.bad)])); let html = '';
    for (let r = a; r < b; r++) {
      const out = now.out.has(r), off = now.off?.has(r), full = now.cols.some(c => c.cells[r]);
      html += `<div class="sh-row${out || (off && full) ? ' out' : ''}" role="row" aria-rowindex="${r + 2}" style="top:${HEAD() + r * h}px"><div class="sh-n" role="rowheader">${full ? `<button type="button" data-out="${r}" aria-pressed="${out}" title="${T(out ? 'Use this row again' : 'Leave this row out')}"><span>${r + 1}</span>${sieve && !out ? `<i class="sh-sieve"${off ? ' data-off' : ''} title="${T(off ? 'Left out by a filter' : 'Passes the filters')}">${off ? '×' : '✓'}</i>` : ''}<svg viewBox="0 0 16 16" aria-hidden="true">${out ? '<path d="M3 8.5l3.5 3.5L13 4.5"/>' : '<circle cx="8" cy="8" r="6"/><path d="M4 12l8-8"/>'}</svg><span class="sr">${T(out ? 'Use this row again' : 'Leave this row out')}</span></button>` : r + 1}</div>${now.cols.map((c, j) => { const v = c.made?.calc !== undefined && c.cells[r] ? String(+(+c.cells[r]).toPrecision(6)) : c.cells[r] || '', on = many && r >= g.r1 && r <= g.r2 && j >= g.c1 && j <= g.c2; return `<div role="gridcell" data-r="${r}" data-c="${j}" style="width:${wide[j]}px" class="${on ? 'on' : ''}${c.made ? ' made' : ''}${v && bad.get(j)?.has(v) ? ' bad' : ''}"><bdi>${esc(v.length > 80 ? v.slice(0, 80) : v)}</bdi></div>`; }).join('')}</div>`;
    }
    rows.innerHTML = html;
    Object.assign(inp.style, { top: `${HEAD() + at.r * h}px`, insetInlineStart: `${start[at.c]}px`, width: `${wide[at.c]}px` }); inp.ariaLabel = t('{name}, row {n}', { name: now.cols[at.c].name, n: at.r + 1 }); inp.classList.toggle('out', now.out.has(at.r) || !!now.off?.has(at.r)); inp.readOnly = !!now.cols[at.c].made;
  }
  const redraw = () => { measure(); paintHead(); paint(); };
  const fill = () => { if (!dirty) { const v = cell(at.r, at.c); inp.value = now.cols[at.c].made?.calc !== undefined && v ? String(+(+v).toPrecision(6)) : v; if (document.activeElement === inp && !typing) inp.select(); } };

  function set(x) { const s = now = derive(x); view = columnsOf(s); const r = Math.min(at.r, s.n - 1), c = Math.min(at.c, s.cols.length - 1); if (r !== at.r || c !== at.c) at = to = { r, c }; to = { r: Math.min(to.r, s.n - 1), c: Math.min(to.c, s.cols.length - 1) }; typing = dirty = false; redraw(); fill(); }
  function commit(s) { if (s === now) return; const was = now; past.push(was); if (past.length > STEPS) past.shift(); next = []; set(s); changed(now, was); }
  function step(from, onto) { typing = dirty = false; if (!from.length) return fill(); const was = now; onto.push(was); set(from.pop()); changed(now, was); }
  const undo = () => step(past, next), redo = () => step(next, past);
  // What is being typed goes into the table.
  function keep() { const v = clean(inp.value), was = dirty; typing = dirty = false; if (was && v !== cell(at.r, at.c)) commit(put(now, at.r, at.c, [[v]], nameOf)); }

  function see() {
    const h = H(), left = Math.abs(box.scrollLeft), room = box.clientWidth - NUM, tall = box.clientHeight - HEAD();
    if (to.r * h < box.scrollTop) box.scrollTop = to.r * h; else if ((to.r + 1) * h > box.scrollTop + tall) box.scrollTop = (to.r + 1) * h - tall + 2; 
    const X = start[to.c] - NUM, W = wide[to.c], go = X < left ? X : X + W > left + room ? X + W - room + 2 : left; if (go !== left) box.scrollLeft = rtl() ? -go : go;
  }
  function move(r, c, more) {
    keep(); const p = { r: Math.max(0, Math.min(now.n - 1, r)), c: Math.max(0, Math.min(now.cols.length - 1, c)) }; to = p; if (!more) at = p; see(); paint(); fill(); if (document.activeElement !== inp) { inp.focus({ preventScroll: true }); inp.select(); }
  }
  // Tab goes along the row, through empty columns too, and after the last column to the next row.
  function tab(by) {
    keep(); const c = at.c + by; if (c >= 0 && c < now.cols.length) return move(at.r, c), true;
    const r = at.r + by; return r >= 0 && r < now.n && (move(r, by > 0 ? 0 : now.cols.length - 1), true);
  }
  function wipe() { const g = range(); commit(put(now, g.r1, g.c1, Array.from({ length: g.r2 - g.r1 + 1 }, () => Array(g.c2 - g.c1 + 1).fill('')), nameOf)); }
  const leaveOut = list => { const out = new Set(now.out), back = list.every(r => out.has(r)); for (const r of list) if (back) out.delete(r); else out.add(r); commit({ ...now, out }); };

  // Into an empty sheet the text goes as a table of its own; into a table it goes where the cursor is.
  function paste(text) {
    const block = cellsOf(text); if (!block.some(r => r.some(Boolean))) return false; const g = range();
    if ((!height(now) && (hasNames(block) || !now.cols.some(c => c.given))) || (fresh() && block.flat().length > 1)) { at = to = { r: 0, c: 0 }; commit(fromRows(block, nameOf)); box.scrollTop = 0; }
    else if (block.length > 1 && now.named && now.cols.every(c => c.made || !last(c.cells) || block[0].includes(c.from ?? c.name) || block[0].includes(c.name))) whole(block);   // the same table again, corrected in Excel
    else if (now.cols.slice(g.c1, g.c1 + Math.max(...block.map(r => r.length))).some(c => c.made)) locked();
    else if (block.length === 1 && block[0].length === 1) commit(put(now, g.r1, g.c1, Array.from({ length: g.r2 - g.r1 + 1 }, () => Array(g.c2 - g.c1 + 1).fill(block[0][0])), nameOf));
    else {
      // A corrected table with its names, pasted over the first row: the names go to the names.
      const names = now.named && g.r1 === 0 && hasNames(block) && block[0].some((x, j) => now.cols.some(c => (c.from ?? c.name) === x) || (now.cols[g.c1 + j] && !last(now.cols[g.c1 + j].cells))), body = names ? block.slice(1) : block; let s = put(now, g.r1, g.c1, body, nameOf);
      if (names) { const used = new Set(s.cols.filter((_, j) => j < g.c1 || j >= g.c1 + block[0].length).map(c => c.name)); s = { ...s, cols: s.cols.map((c, j) => { const x = block[0][j - g.c1]; return x && (c.from ?? c.name) !== x ? { name: onlyOnce(x, used), from: x, cells: c.cells } : c; }) }; }
      at = { r: g.r1, c: g.c1 }; to = at; commit(s); to = { r: Math.min(now.n - 1, g.r1 + body.length - 1), c: Math.min(now.cols.length - 1, g.c1 + block[0].length - 1) }; paint();
    }
    return true;
  }
  function copyOut(e, cut) { if (typing || dirty) return; const g = range(), q = v => (/["\t\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v); e.preventDefault(); e.clipboardData.setData('text/plain', Array.from({ length: g.r2 - g.r1 + 1 }, (_, i) => Array.from({ length: g.c2 - g.c1 + 1 }, (_, j) => q(cell(g.r1 + i, g.c1 + j))).join('\t')).join('\n')); if (cut) wipe(); }

  inp.addEventListener('input', () => { dirty = true; });
  inp.addEventListener('blur', keep);
  inp.addEventListener('copy', e => copyOut(e)); inp.addEventListener('cut', e => copyOut(e, true));
  inp.addEventListener('paste', e => { const s = e.clipboardData.getData('text/plain'); if (typing && !/[\t\n]/.test(s.trim())) return; e.preventDefault(); typing = dirty = false; paste(s); fill(); });
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return; const k = e.key, ctrl = e.ctrlKey || e.metaKey, more = e.shiftKey, done = () => e.preventDefault();
    if (ctrl && !e.altKey) {
      const c = k.toLowerCase();
      if (c === 'z' || c === 'y') { done(); if (dirty) { dirty = typing = false; return fill(); } return c === 'y' || more ? redo() : undo(); }
      if (c === 'a' && !typing) { done(); at = { r: 0, c: 0 }; to = { r: Math.max(0, height(now) - 1), c: Math.max(0, now.cols.findLastIndex(x => last(x.cells))) }; paint(); return fill(); }
      if (k === 'Home') { done(); return move(0, 0, more); } if (k === 'End') { done(); return move(Math.max(0, height(now) - 1), Math.max(0, now.cols.findLastIndex(x => last(x.cells))), more); }
      return;
    }
    if (e.altKey) return;
    if (k === 'Enter') { done(); return move(at.r + (more ? -1 : 1), at.c); }
    if (k === 'Tab') { if (tab(more ? -1 : 1)) done(); return; }
    if (k === 'Escape') { done(); e.stopPropagation(); if (dirty || typing) { dirty = typing = false; return fill(); } if (!one()) { to = at; return paint(); } return leave(); }
    if (k === 'F2') { done(); typing = true; return inp.setSelectionRange(inp.value.length, inp.value.length); }
    if ((k === 'Delete' || k === 'Backspace') && !typing && !dirty) { done(); return wipe(); }
    if (typing) return; const p = more ? to : at, side = rtl() ? -1 : 1, page = Math.max(1, Math.floor((box.clientHeight - HEAD()) / H()) - 1);
    const go = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -side], ArrowRight: [0, side], PageUp: [-page, 0], PageDown: [page, 0] }[k]; if (go) { done(); return move(p.r + go[0], p.c + go[1], more); }
    if (k === 'Home' || k === 'End') { done(); move(p.r, k === 'Home' ? 0 : Math.max(0, now.cols.findLastIndex(x => last(x.cells))), more); }
  });
  const under = e => { const d = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-r]'); return d && box.contains(d) ? { r: +d.dataset.r, c: +d.dataset.c } : null; };
  all.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button) return; const d = e.target.closest('[data-r]'); if (e.target === inp) { if (!typing && !dirty) { e.preventDefault(); inp.focus(); inp.select(); drag = true; if (!e.shiftKey && !one()) { to = at; paint(); } } return; }
    if (d) { e.preventDefault(); drag = true; move(+d.dataset.r, +d.dataset.c, e.shiftKey); }
  });
  all.addEventListener('mousedown', e => { if (e.target === inp && !typing && !dirty) e.preventDefault(); });
  box.addEventListener('pointermove', e => { if (!drag) return; if (!(e.buttons & 1)) { drag = false; return; } const p = under(e); if (p && (p.r !== to.r || p.c !== to.c)) { to = p; paint(); } });
  addEventListener('pointerup', () => { drag = false; });
  all.addEventListener('dblclick', e => { if (e.target === inp || e.target.closest('[data-r]')) { typing = true; inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } });
  all.addEventListener('click', e => {
    const b = e.target.closest('button'); if (b?.dataset.col !== undefined) { keep(); return head(+b.dataset.col, b); }
    if (b?.dataset.out !== undefined) { const r = +b.dataset.out; keep(); leaveOut([r]); return rows.querySelector(`[data-out="${r}"]`)?.focus({ preventScroll: true }); }
    if (e.pointerType === 'mouse') return; if (e.target === inp) { typing = true; return; } const d = e.target.closest('[data-r]'); if (d) move(+d.dataset.r, +d.dataset.c);
  });
  let frame = 0; const soon = () => { frame ||= requestAnimationFrame(() => { frame = 0; paint(); }); };
  box.addEventListener('scroll', soon, { passive: true });
  let sized = 0; new ResizeObserver(() => { sized ||= requestAnimationFrame(() => { sized = 0; if (box.clientHeight) redraw(); }); }).observe(box);   // in the next frame: drawing here could change the size again, which browsers report as an error
  redraw();

  return {
    get table() { return now; }, get view() { return view; }, get filled() { return height(now) > 0; }, get undoable() { return past.length > 0; }, get redoable() { return next.length > 0; }, nameOf,
    held: () => ({ now, past, next }), hold(x) { ({ past, next } = x); at = to = { r: 0, c: 0 }; set(x.now); },   // everything, with the steps of undo, while a tour uses the sheet
    load(s) { past = []; next = []; at = to = { r: 0, c: 0 }; box.scrollTop = 0; set(s); }, commit, undo, redo, paste, keep, redraw() { redraw(); fill(); },
    outSelected() { keep(); const g = range(), l = []; for (let r = g.r1; r <= g.r2; r++) if (now.cols.some(c => c.cells[r])) l.push(r); if (l.length) leaveOut(l); },
    deleteSelected() { keep(); const g = range(), l = []; for (let r = g.r1; r <= Math.min(g.r2, height(now) - 1); r++) l.push(r); if (l.length) commit(dropRows(now, l, nameOf)); return l.length; },
    focus() { inp.focus({ preventScroll: true }); inp.select(); }, show(c) { at = to = { r: at.r, c }; see(); paint(); fill(); }, headOf: i => top.querySelector(`[data-col="${i}"]`),
  };
}
