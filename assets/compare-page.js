// Extraction Comparison: two people's files or tables side by side. Choose them, say which names are the same, settle each
// difference, and take the agreed one. Everything stays in this browser, and neither file is changed. Two sheets are compared
// column by column (sheets.js). As soon as one side is a Pooled table, both are compared as tables (compare.js).
// A side is { title, book: [sheet], on: [names] } for a file, or { title, table, on: [outcome ids] } for a Pooled table; on: what is chosen to compare.
// Two files make one comparison, a job, for each pair of sheets, with choices of its own under st.work. Two tables are one job, with st.links and st.choices.
// st.rules: when two cells count as the same (sheets.js). st.more: the files of a third to fifth person; then many-page.js shows what follows the files.
import { compare, agreed, part, unsettled, settled, ownWrong } from './compare.js';
import { tableFile, readTable, sizeOf, grid, WHY } from './table-file.js';
import { today, same } from './extract.js';
import { readFile, WHY as FILE_WHY } from './xlsx.js';
import { TELLS_BY, NOTES, agreedSheet, bookTable, compareSheets, corrected, differences, gapOf, layout, letter, num, pairBooks } from './sheets.js';
import { KINDS, columnsOf, likely } from './agree.js';
import { initAgree } from './agree-page.js';
import { initSample, drawn } from './sample-page.js';
import { impact } from './impact.js';
import { initMany } from './many-page.js';
import { parseTable } from './table.js';
import { workbook } from './export.js';
import { initArticles } from './articles.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LABEL = { mean: 'Mean', sd: 'SD', n: 'n', event: 'Events', lower: 'Lower 95% CI', upper: 'Upper 95% CI', min: 'Lowest possible score', max: 'Highest possible score', raw: 'As printed' }, STEP = 200, ROWS = 100, SEE = 200, HERE = 'My Pooled table', XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NO_ROOM = 'This browser has no room to keep the comparison. Finish it before you close the page.', ASKS = { arm: 'Arm', outcome: 'Outcome', study: 'Study', row: 'Time point', column: 'Column' }, fresh = () => ({ sides: [null, null], links: {}, choices: {}, work: {}, same: {}, rules: {}, more: [] }), base = s => s.replace(/\.\w+$/, '');

// How often the two agree, in percent. 100 only when nothing differs.
const share = c => (c.same < c.both ? Math.min(99.9, Math.round(1000 * c.same / c.both) / 10) : 100);
// Two people's sheets of published trials, for the Example button and the tour. Two numbers in the second are changed on purpose.
export async function exampleSides(t) {
  const { EXAMPLE } = await import('./extract-page.js'), [a, b] = [0, 1].map(() => parseTable(EXAMPLE[0])), row = name => b.find(r => r[0] === name);
  a[0][1] = b[0][1] = 'Time'; row('Lahdensuo 1996')[4] = '65'; row('Neri 1996')[6] = '1.4';
  return [['First person', a], ['Second person', b]].map(([who, rows]) => ({ title: t(who), book: [{ name: '', rows, merges: [], blanks: 0 }], on: [''] }));
}

// save(name, data, type): download a file. at: the address of the extraction table. lang(): the language of the page. table(): { read(), replace(p) }, the extraction table. projects(): { list(), table(id) } when signed in, else null. analyses(): { list(), sheet(id) }, the same for saved analyses.
// account: { signIn(i), when(date) }, or none where there are no accounts. signIn opens the sign-in window; after it, app.js starts this page again for the
// account and calls choose(i) for the side being filled. Without i, it is for opening the agreed table.
export function initCompare({ host, t, toast, go, save, store, table, projects, analyses = async () => null, account = null, graph = null, at: home = 'data', lang = () => document.documentElement.lang }) {
  const T = (s, v) => esc(t(s, v)), B = s => `<bdi${/\p{L}/u.test(s) ? '' : ' dir="ltr"'}>${esc(s)}</bdi>`, $ = s => host.querySelector(s);
  const keyOf = (x, y) => JSON.stringify([x.name, y.name]);
  let st = fresh(), errors = ['', ''], pick = [null, null], see = [null, null], shown = STEP, asking = false, all = false, r = null, jobs = [], cur = null, seen = [null, null], fold = [null, null], room = true, view = 'diff', rows = ROWS, sel = null, note = '', only = 'all', order = 'table', effect = null, tab = 'settle', panel = null, away = false;
  // tab: which of the four parts is shown. panel: what is open under the bar: 0 or 1 (a file), 'more' or 'rules'. away: the card was closed by hand.
  const paste = [null, null];   // what is typed in "Paste a table", while it is open
  try { const old = store.read(); if (Array.isArray(old?.sides)) { st = { ...fresh(), ...old }; st.sides = [0, 1].map(i => { const s = old.sides[i]; if (!s) return null; const book = s.book || (s.sheet && [s.sheet]), title = String(s.title), ai = s.ai && typeof s.ai === 'object' ? { ai: s.ai } : {}; if (book) return { title, ...ai, book: book.map(x => ({ ...x, name: String(x.name ?? ''), rows: x.rows.map(r => r.map(String)) })), on: s.on || [String(book[0].name ?? '')] }; const table = readTable(s.table); return { title, ...ai, table, on: s.on || table.outcomes.map(o => o.id) }; }); if (old.sides.every(s => s?.sheet)) { st.work = { [keyOf(st.sides[0].book[0], st.sides[1].book[0])]: { links: st.links, choices: st.choices } }; st.links = {}; st.choices = {}; } } } catch { st = fresh(); }
  // With no room for a whole file, only its chosen sheets are kept.
  const keep = () => { const put = few => store.write({ ...st, sides: st.sides.map(s => s && (s.book ? { ...s, book: few ? s.book.filter(x => s.on.includes(x.name)) : s.book } : { ...s, table: tableFile(s.table) })), more: st.more.map(s => (few ? { ...s, book: s.book.filter(x => x.name === s.at) } : s)) }); room = true; try { put(); } catch { try { put(true); } catch { room = false; } } const el = $('.cp-save'); if (el) el.textContent = room ? '' : t(NO_ROOM); };
  // The names of the files can be hidden while two people settle, so that nobody is believed for who they are. The files Pooled writes have them.
  const named = i => st.sides[i].title.trim() || t('Table {n}', { n: i + 1 }), full1 = i => (st.sides.every(Boolean) && named(0) === named(1) ? `${named(i)} (${'AB'[i]})` : named(i)), person = i => t('Person {x}', { x: 'ABCDE'[i] }), title = i => (st.hide ? person(i) : full1(i));
  const sheets = () => st.sides.every(s => s?.book), W = () => jobs.find(j => j.key === cur)?.w || st, colName = c => (c.bare ? t('Column {x}', { x: letter(c.id) }) : c.name);
  // A sheet next to a Pooled table is read the way a pasted one is. null: there is nothing in it Pooled can use.
  const made = new WeakMap(), asTable = (s, name) => { const key = JSON.stringify([name, s.on]), old = made.get(s.book); if (old?.key === key) return old.is; const is = bookTable(s, { name, file: base(s.title) }); made.set(s.book, { key, is }); return is; };
  // A sheet that does not name its outcome takes the name of the only one in the other table, or that of its file.
  const loneOf = i => { const q = st.sides[1 - i], o = q?.table?.outcomes.filter(o => q.on.includes(o.id)); return o?.length === 1 ? o[0].name : ''; }, readBook = i => { const s = st.sides[i]; return asTable(s, (s.book.length === 1 && loneOf(i)) || base(s.title)); };
  const tableOf = i => {
    const s = st.sides[i]; if (s.table) return part(s.table, s.on, s.on.length === s.table.outcomes.length); const lone = loneOf(i), x = readBook(i); if (x.none.length === s.on.length) return null;
    const p = part(x.p, s.on.flatMap(n => x.ids[n] || []), x.details); return lone && p.outcomes.length === 1 ? { ...p, outcomes: [{ ...p.outcomes[0], name: s.book.length === 1 ? p.outcomes[0].name : lone }] } : p;
  };
  const units = () => [...r.units, ...r.others].filter(u => u.is !== 'same'), left = (j = null) => (j ? [j] : jobs).reduce((n, j) => n + unsettled(j.r, j.w.choices).length, 0), open = () => r.questions.filter(q => q.open).length, asks = j => j.r.questions.filter(q => q.open).length, total = j => [...j.r.units, ...j.r.others].filter(u => u.is !== 'same').length;

  // ---- which sheets of a file, or outcomes of a table, are compared
  const partsOf = s => (s.book ? s.book.map(x => ({ key: x.name, name: x.name || s.title, about: x.hidden ? T('Hidden in Excel') : '', hidden: x.hidden })) : s.table.outcomes.map(o => { const n = new Set(s.table.rows.filter(r => r.outcome === o.id).map(r => r.study)).size; return { key: o.id, name: o.name, file: o.file || '', about: T(n === 1 ? '1 study' : '{n} studies', { n }) }; }));
  const some = s => !partsOf(s).length || !!s.on.length, chosen = s => s.book.filter(x => s.on.includes(x.name)), bySheet = s => !!s.book || s.table.outcomes.every(o => o.file);
  // At first all of them, but not those the other side has and left out.
  function firstOn(s, i) {
    const l = partsOf(s), seen = l.filter(x => !x.hidden), q = st.sides[1 - i], out = q ? partsOf(q).filter(x => !q.on.includes(x.key)).map(x => same(x.name)) : [], hit = seen.filter(x => !out.includes(same(x.name)));
    return (hit.length ? hit : seen.length ? seen : l).map(x => x.key);
  }
  function partsHTML(s, id) {
    const l = partsOf(s), files = [...new Set(l.map(x => x.file || ''))], n = s.on.length, one = (x, i) => `<li><label class="cp-pick"><input type="checkbox" id="${id}-s${i}" data-part="${esc(x.key)}"${s.on.includes(x.key) ? ' checked' : ''}><span>${B(x.name)}${x.about ? `<small>${x.about}</small>` : ''}</span></label></li>`; if (l.length < 2) return '';
    return `<label class="cp-pick cp-all"><input type="checkbox" id="${id}-all" data-all${n === l.length ? ' checked' : ''}><span>${T(bySheet(s) ? 'All sheets' : 'All outcomes')}</span></label>${files.map(f => `${files.length > 1 ? `<h3>${f ? B(f) : T('Other outcomes')}</h3>` : ''}<ul class="cp-parts">${l.map((x, i) => ((x.file || '') === f ? one(x, i) : '')).join('')}</ul>`).join('')}${n ? '' : `<p class="cv-err" role="alert">${T(bySheet(s) ? 'Choose at least one sheet.' : 'Choose at least one outcome.')}</p>`}`;
  }
  const partsName = s => `${T(bySheet(s) ? 'Sheets to compare' : 'Outcomes to compare')} <span class="cp-who">(${T('{k} of {n}', { k: s.on.length, n: partsOf(s).length })})</span>`;
  const unfolded = () => !st.sides.every(s => s && some(s)), foldHTML = (i, id) => { const s = st.sides[i]; return partsOf(s).length < 2 ? '' : `<details class="cv-why" data-fold${fold[i] ?? unfolded() ? ' open' : ''}><summary>${partsName(s)}</summary>${partsHTML(s, id)}</details>`; };
  function tick(i, el) {
    const s = pick[i]?.got || st.sides[i], l = partsOf(s).map(x => x.key); s.on = el.matches('[data-all]') ? (el.checked ? l : []) : l.filter(k => (k === el.dataset.part ? el.checked : s.on.includes(k))); if (!pick[i]) { fold[i] = true; asking = false; note = ''; keep(); } draw(`#${el.id}`);
  }
  // The sheet of a file that is shown: the one being compared, or one chosen to look at.
  const shownOf = i => { const s = st.sides[i], l = chosen(s), j = sheets() && jobs.find(j => j.key === cur); return j ? j.pair[i] : l.find(x => x.name === seen[i]) || l[0]; };

  // ---- the rows of one table or sheet, to look at
  const HEAD = { study: 'Study', outcome: 'Outcome', time: 'Time point' };
  function rowsOf(s) {
    if (s.table) { const g = grid(part(s.table, s.on, s.on.length === s.table.outcomes.length), t); return { rows: g.rows, cols: g.cols.map(c => [c.over || '', c.kind === 'num' ? (c.name === 'est' ? g.sm || t('Ratio') : t(LABEL[c.name])) : c.kind === 'info' ? c.name : t(HEAD[c.kind])]) }; }
    const L = layout(s.sheet), cols = [...L.cols].sort((a, b) => (b.id === L.who) - (a.id === L.who)); return { rows: L.items.map(r => cols.map(c => r.cells[c.id])), cols: cols.map(c => { const l = colName(c).split(' · '), end = l.pop(); return [l.join(' · '), end]; }) };
  }
  function rowsHTML(s) {
    const g = rowsOf(s), n = g.rows.length, cell = v => `<span class="cp-t">${v ? B(v) : ''}</span>`;
    return `<div class="cp-see" tabindex="0" role="region" aria-label="${T('Rows of {name}', { name: s.title })}"><table class="cp-grid"><thead><tr>${g.cols.map(([over, name], i) => `<th scope="col"${i ? '' : ' class="cp-first"'}>${over ? `<small>${B(over)}</small>` : ''}${B(name)}</th>`).join('')}</tr></thead><tbody>${
      g.rows.slice(0, SEE).map(r => `<tr>${r.map((v, i) => (i ? `<td>${cell(v)}</td>` : `<th scope="row" class="cp-first">${v ? cell(v) : T('No study name')}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>${n > SEE ? `<p class="hint">${T('The first {k} of {n} rows are shown.', { k: SEE, n })}</p>` : ''}`;
  }
  // The same rows for the check against the articles: each with its side, its study with the year, and its other cells.
  const checked = i => {
    const s = st.sides[i], side = 'AB'[i]; if (!s || !some(s)) return []; if (s.table) { const g = rowsOf(s); return g.rows.map(r => ({ side, sheet: '', study: r[0], cells: r.slice(1).map((v, k) => ({ name: g.cols[k + 1].filter(Boolean).join(' · '), v: v || '' })) })); }
    const l = chosen(s); return l.flatMap(x => { const L = layout(x), cols = L.cols.filter(c => c.id !== L.who && c.id !== L.year); return L.items.map(r => ({ side, sheet: l.length > 1 ? x.name : '', study: r.study, cells: cols.map(c => ({ name: colName(c), v: r.cells[c.id] || '' })) })); });
  };
  const articles = initArticles({ host, t, T, B, save, today, graph, names: { all: () => (st.names ??= {}), keep }, draw: to => draw(to), rows: () => { const l = [...checked(0), ...checked(1)]; return st.sides.every(Boolean) ? l : l.map(r => ({ ...r, side: '' })); } });
  // A Pooled table can hold only the names of the studies, before anyone has typed a result.
  const bareNote = s => (s.table && !sizeOf(s.table).numbers ? `<p class="cv-note warn">${T('This table has no results yet, only its studies. Add results to it, or choose another table.')} <a href="#${home}">${T('Open My Data')}</a></p>` : '');
  // Two sheets are shown as one table further down, so there each one is folded away.
  const seeHTML = i => { const s = st.sides[i].book ? { sheet: shownOf(i) } : st.sides[i], open = see[i] ?? !sheets(); return `<details class="cv-why cp-look" data-look${open ? ' open' : ''}><summary>${T('The table')}</summary>${rowsHTML({ ...s, title: title(i) })}</details>`; };

  // ---- choosing a Pooled table: the one in this browser, or one saved to the account
  function pickHTML(i, id) {
    const P = pick[i], row = (key, name, about) => `<li><label class="cp-pick"><input type="radio" name="${id}-p" data-tbl="${esc(key)}"${P.at === key ? ' checked' : ''}><span>${name}${about ? `<small>${about}</small>` : ''}</span></label></li>`;
    const studies = n => T(n === 1 ? '1 study' : '{n} studies', { n }), day = x => (account?.when && x.updated_at ? B(account.when(x.updated_at)) : ''), join = l => l.filter(Boolean).join(' · '), group = (h, l) => (l.length ? `<h3>${T(h)}</h3><ul>${l.join('')}</ul>` : '');
    const here = P.here ? [row('here', T('The table in this browser'), studies(P.here.studies.length))] : [], saved = [...P.projects, ...P.analyses].length;
    return `<div class="cp-choose" role="group" aria-label="${T('Choose a Pooled table')}"><h2>${T('Choose a Pooled table')}</h2><div class="cp-tables">${here.length ? `<ul>${here.join('')}</ul>` : ''}${
      group('Projects in your account', P.projects.map(x => row(`p/${x.id}`, B(x.title), join([x.studies != null && studies(x.studies), day(x)]))))}${group('Analyses in your account', P.analyses.map(x => row(`a/${x.id}`, B(x.title), join([x.k != null && studies(x.k), day(x)]))))}</div>${
      P.wait ? `<p role="status"><span class="spin" aria-hidden="true"></span>${T('Loading your saved tables…')}</p>` : P.lost ? `<p class="cv-err" role="alert">${T('Your saved tables could not be loaded. Check your connection and try again.')}</p><button class="btn sm" type="button" data-act="pick-again">${T('Try again')}</button>` : P.out ? `<p class="hint">${T('Sign in to choose from the tables saved to your account.')}</p><button class="btn sm" type="button" data-act="sign-in">${T('Sign in')}</button>` : !saved && account ? `<p class="hint">${T('Nothing is saved to your account yet.')}</p>` : ''}${
      !here.length && !P.wait && !P.out ? `<p class="hint">${T('The table in this browser is empty.')}</p>` : ''}${P.busy ? `<p role="status"><span class="spin" aria-hidden="true"></span>${T('Opening…')}</p>` : ''}${P.got ? `${partsOf(P.got).length > 1 ? `<fieldset class="cp-which"><legend>${partsName(P.got)}</legend>${partsHTML(P.got, id)}</fieldset>` : ''}${rowsHTML(P.got.book ? { title: P.got.title, sheet: P.got.book[0] } : P.got)}${bareNote(P.got)}` : ''}<p class="cv-err" role="alert">${esc(P.err)}</p><div class="tools"><button class="btn primary" type="button" data-act="use-it"${P.got && some(P.got) ? '' : ' disabled'}>${T('Use this table')}</button><button class="btn quiet" type="button" data-act="pick-no">${T('Cancel')}</button></div></div>`;
  }
  // The list, then the first table in it, so that there is something to look at. What arrives after the list was closed is dropped.
  async function choose(i) {
    const P = pick[i] = { at: '', here: null, projects: [], analyses: [], wait: true, lost: false, out: false, got: null, busy: false, err: '' }, on = () => pick[i] === P;
    errors[i] = ''; try { const p = (await table()).read(); if (full(p)) P.here = p; } catch { /* the saved ones can still be chosen */ } if (!on()) return;
    draw(`[data-side="${i}"] ${P.here ? '[data-tbl="here"]' : '[data-act="pick-no"]'}`); if (P.here) await look(i, 'here'); if (!on()) return;
    try { const [x, y] = await Promise.all([projects(), analyses()]); P.out = !!account && !x && !y; [P.projects, P.analyses] = await Promise.all([x?.list() ?? [], y?.list() ?? []]); } catch { P.lost = true; }
    P.wait = false; if (on()) draw();
  }
  async function look(i, key) {
    const P = pick[i], on = () => pick[i] === P && P.at === key, id = key.slice(2); Object.assign(P, { at: key, got: null, err: '', busy: true }); draw(`[data-side="${i}"] [data-tbl="${CSS.escape(key)}"]`);
    try {
      const x = [...P.projects, ...P.analyses].find(q => q.id === id), got = key === 'here' ? { title: t(HERE), table: P.here } : key[0] === 'p' ? { title: x.title, table: await (await projects()).table(id) } : { title: x.title, sheet: await (await analyses()).sheet(id) };
      if (!on()) return; if (got.sheet && got.sheet.rows.length < 2) throw { why: 'none' }; P.got = got.sheet ? { title: got.title, book: [got.sheet], on: [got.sheet.name] } : got; P.got.on ??= firstOn({ ...got, on: [] }, i);
    } catch (e) { if (!on()) return; P.err = e?.why === 'none' ? t('This analysis has no studies in its table.') : t(WHY[e?.why] || 'This could not be opened. Check your connection and try again.'); }
    P.busy = false; draw();
  }

  // ---- choosing the two tables
  const TAG = i => `<b class="cp-tag" aria-hidden="true">${'AB'[i]}</b>`;
  function sheetHTML(i, id) {
    const s = st.sides[i], x = shownOf(i), L = x && layout(x), l = chosen(s), blanks = l.reduce((n, x) => n + (x.blanks || 0), 0), none = st.sides[1 - i]?.table ? readBook(i).none : [];
    return `<div class="cp-card">${TAG(i)}<div><b class="cp-name">${B(st.hide ? person(i) : s.title)}</b>${x?.name && s.book.length < 2 && !s.title.startsWith(x.name) ? `<small>${T('Sheet')}: ${B(x.name)}</small>` : ''}</div><button class="btn sm quiet" type="button" data-act="other">${T('Change')}</button></div>${foldHTML(i, id)}${none.length && none.length < l.length ? `<p class="cv-note warn">${T('Pooled finds no results it knows in these sheets, so they are not compared: {l}', { l: none.join(', ') })}</p>` : ''}${
      l.length > 1 && !(sheets() && jobs.length) ? `<div class="f"><label for="${id}-k">${T('Sheet shown below')}</label><select id="${id}-k" data-sheet>${l.map(k => `<option${k === x ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}</select></div>` : ''}${
      blanks ? `<p class="cv-note warn">${T('Formulas in this file without a saved result: {n}. Their cells look empty here. Open the file in Excel, save it, then open it again.', { n: blanks })}</p>` : ''}${!x ? '' : `${seeHTML(i)}<details class="cv-why" data-how${how[i] ? ' open' : ''}><summary>${T('How this sheet is read')}</summary><div class="cv-row"><div class="f"><label for="${id}-b">${T('First row with a study')}</label><input id="${id}-b" type="number" inputmode="numeric" min="2" max="${x.rows.length}" data-body value="${L.body + 1}"></div><div class="f"><label for="${id}-w">${T('Column with the study names')}</label><select id="${id}-w" data-who>${L.cols.map(c => `<option value="${c.id}"${c.id === L.who ? ' selected' : ''}>${esc(colName(c))}</option>`).join('')}</select></div></div></details>`}${aiHTML(s, id)}`;
  }
  const aiHTML = (s, id) => { const a = s.ai || {}, f = (k, label) => `<div class="f"><label for="${id}-ai-${k}">${T(label)}</label><input id="${id}-ai-${k}" type="text" maxlength="80" autocomplete="off" data-ai="${k}" value="${esc(a[k])}"></div>`; return `<label class="cp-pick cp-ai"><input type="checkbox" id="${id}-ai" data-ai="on"${a.on ? ' checked' : ''}><span>${T('An AI tool filled in this file')}</span></label>${a.on ? `<div class="cv-row">${f('name', 'Tool')}${f('version', 'Version')}${f('dates', 'Dates of use')}</div><p class="hint">${T('Journals ask for these. The text for your article then speaks of agreement with an AI tool, not of two people.')}</p>` : ''}`; };
  const how = [false, false]; let hand = false, asked = false;
  const sideHTML = i => {
    const s = st.sides[i], id = `cp-${i}`;
    return `<section class="cp-side" data-side="${i}" aria-labelledby="${id}-h"${ready() && panel !== i ? ' hidden' : ''}><h2 id="${id}-h"${s ? ' class="sr"' : ''}>${T(i ? 'The other person’s file' : 'Your file')}</h2>${pick[i] ? pickHTML(i, id) : s?.book ? sheetHTML(i, id) : s ? `<div class="cp-card">${TAG(i)}<div><b class="cp-name">${B(title(i))}</b></div><button class="btn sm quiet" type="button" data-act="other">${T('Change')}</button></div><div class="f"><label for="${id}-t">${T('Name of this table')}</label><input id="${id}-t" type="text" data-title maxlength="80" autocomplete="off" value="${esc(s.title)}"></div>${foldHTML(i, id)}${bareNote(s)}${some(s) ? seeHTML(i) : ''}`
      : paste[i] !== null ? `<div class="cp-choose"><div class="f"><label for="${id}-x">${T('Copy the cells in Excel or Google Sheets, headings too, and paste them here')}</label><textarea id="${id}-x" rows="7" data-paste spellcheck="false" dir="auto">${esc(paste[i])}</textarea></div><div class="tools"><button class="btn primary" type="button" data-act="paste-use">${T('Use this table')}</button><button class="btn quiet" type="button" data-act="paste-no">${T('Cancel')}</button></div></div>`
      : `<div class="cp-drop"><div class="tools"><label class="btn primary cp-file">${T('Open a file')}<input class="sr" type="file" accept=".xlsx,.xlsm,.csv,.tsv,.txt,.json"></label><button class="btn" type="button" data-act="paste">${T('Paste a table')}</button><button class="btn" type="button" data-act="here">${T('Use my Pooled table')}</button></div><p class="hint">${T('Excel or CSV. You can also drop the file here.')}</p></div>`}<p class="cv-err" role="alert">${esc(errors[i])}</p></section>`;
  };

  // ---- names that may be the same
  const nth = (name, n) => `${name || t(sheets() ? 'No name' : 'No time point')}${n ? ` (${n})` : ''}`;
  const askHTML = (q, i) => `<li><div class="f"><label for="cp-q${i}">${T(q.kind === 'row' && sheets() ? 'Row' : ASKS[q.kind])}: ${B(nth(q.a, q.n))}${q.where ? ` <span>${B(q.where)}</span>` : ''}</label><select id="cp-q${i}" data-ask="${esc(q.id)}"><option value="">${T('Choose')}</option>${[...q.options].sort((x, y) => q.likely.includes(y.id) - q.likely.includes(x.id)).map(o => `<option value="${esc(o.id)}"${o.id === q.answer ? ' selected' : ''}>${esc(nth(o.name, o.n))}</option>`).join('')}<option value="-"${q.answer === '-' ? ' selected' : ''}>${T('Not in the other table')}</option></select></div></li>`;
  // Sheets whose names are not the same, asked from the file with fewer sheets. What is left over is not compared, and that is said.
  function matchHTML() {
    if (!sheets() || !st.sides.every(some)) return ''; const l = st.sides.map(chosen), i = l[0].length <= l[1].length ? 0 : 1, q = l[1 - i], pairs = jobs.map(j => j.pair), mate = x => pairs.find(p => p[i] === x)?.[1 - i], free = q.filter(y => !pairs.some(p => p[1 - i] === y)), ask = l[i].length > 1 || q.length > 1 ? l[i].filter(x => st.same[`${i}/${x.name}`] || (!mate(x) && free.length)) : [];
    return !ask.length ? '' : `<section class="cp-names" aria-labelledby="cp-m"><h2 id="cp-m">${T('Match the sheets')}</h2><p class="hint">${T('These sheets in {a} have no sheet of the same name in {b}. Choose what each one is there.', { a: title(i), b: title(1 - i) })}</p><ul class="cp-asks">${ask.map((x, k) => `<li><div class="f"><label for="cp-m${k}">${T('Sheet')}: ${B(x.name || title(i))}</label><select id="cp-m${k}" data-mate="${esc(`${i}/${x.name}`)}"><option value="">${T('Choose')}</option>${q.filter(y => y === mate(x) || free.includes(y)).map(y => `<option value="${esc(`=${y.name}`)}"${y === mate(x) ? ' selected' : ''}>${esc(y.name || title(1 - i))}</option>`).join('')}<option value="-"${st.same[`${i}/${x.name}`] === '-' ? ' selected' : ''}>${T('Not in the other file')}</option></select></div></li>`).join('')}</ul></section>`;
  }
  const apartHTML = () => (sheets() && st.sides.every(some) ? [0, 1].map(i => [i, chosen(st.sides[i]).filter(x => !jobs.some(j => j.pair[i] === x)).map(x => x.name || title(i))]).filter(([, l]) => l.length).map(([i, l]) => `<p class="cv-note warn">${T('Sheets in {x} without a match, so not compared and not in the agreed file: {l}', { x: 'AB'[i], l: l.join(', ') })}</p>`).join('') : '');
  // One button for each pair of sheets, with what is left to do in it.
  const jobName = j => { const [x, y] = j.pair.map((s, i) => s.name || title(i)); return same(x) === same(y) ? x : `${x} / ${y}`; }, jobSays = j => (asks(j) ? t('Names to match: {n}', { n: asks(j) }) : left(j) ? t('To settle: {n}', { n: left(j) }) : total(j) ? `✓ ${t('settled')}` : `✓ ${t('Nothing differs.')}`);
  function jobsHTML() {
    if (jobs.length < 2) return ''; const c = { both: 0, same: 0 }; for (const { r } of jobs) for (const k in c) c[k] += r.counts[k];
    return `<section class="cp-all-jobs" aria-labelledby="cp-j"><h2 id="cp-j">${T('Agreement')}</h2>${c.both ? `<p class="cp-sum"><b>${T('{k} of {n} values that both files have are the same ({p}).', { k: c.same, n: c.both, p: pct(c) })}</b></p>` : ''}<div class="cp-jobs" role="group" aria-label="${T('Sheet')}">${jobs.map(j => `<button type="button" data-job="${esc(j.key)}" aria-pressed="${j.key === cur}">${B(jobName(j))}<small>${esc(jobSays(j))}</small></button>`).join('')}</div></section>`;
  }
  function goJob(key) { cur = key; sel = null; shown = STEP; rows = ROWS; }
  const mustAsk = () => r.questions.filter(q => q.open || (q.answer && q.likely.length));
  function namesHTML() {
    const must = mustAsk(), n = open(); if (!must.length) return ''; const body = `<ul class="cp-asks">${must.map(askHTML).join('')}</ul>`;
    return `<section class="cp-names" aria-labelledby="cp-n"><h2 id="cp-n">${T('Match the names')}</h2>${n ? `<p class="hint">${T('These names in {a} have no exact match in {b}. Choose what each one is there.', { a: title(0), b: title(1) })}</p>${body}<p class="cv-note warn">${T('Still to match: {n}. Their numbers count as missing from the other table until you choose.', { n })}</p>` : `<details class="cv-why" data-asked${asked ? ' open' : ''}><summary>${T('Names you matched: {n}', { n: must.length })}</summary>${body}</details>`}</section>`;
  }
  // Names and columns only one side has. They can be matched by hand, and seldom are, so they are kept with the settings.
  function restHTML() {
    const from = mustAsk().length, rest = r.questions.filter(q => !mustAsk().includes(q)), byHand = sheets() ? rest.filter(q => q.kind === 'column') : [], others = rest.filter(q => !byHand.includes(q)), fold = (l, attr, on, label, from) => (l.length ? `<details class="cv-why"${on ? ' open' : ''} ${attr}><summary>${label}</summary><ul class="cp-asks">${l.map((q, i) => askHTML(q, from + i)).join('')}</ul></details>` : '');
    return fold(byHand, 'data-hand', hand, T('Match columns by hand: {n} only in A', { n: byHand.length }), from) + fold(others, 'data-rest', all, T(sheets() ? 'Names only in A: {n}' : 'Names only in the first table: {n}', { n: others.length }), from + byHand.length);
  }

  // ---- the differences
  const from = s => { const at = s && [s.page && t('p. {n}', { n: s.page }), s.place].filter(Boolean).join(', '); return s && (at || s.quote || s.how) ? `<small>${[at && B(at), s.quote && `“${B(s.quote)}”`, s.how && B(s.how)].filter(Boolean).join('<br>')}</small>` : `<small>${T('No source recorded')}</small>`; };
  const nameOf = u => (u.type === 'num' && u.key === 'est' ? u.sm : LABEL[u.key] && u.type !== 'info' ? t(LABEL[u.key]) : u.type === 'row' ? t('Row') : u.type === 'cell' && !u.key ? t('Column {x}', { x: letter(u.at) }) : u.key);
  const unitHTML = (u, i, more = '') => {
    const row = u.type === 'row';
    const c = W().choices[u.id] || {}, about = [u.study || (['num', 'cell', 'row'].includes(u.type) ? t('No study name') : ''), u.outcome, u.time, u.vs ? t('{e} vs {c}', { e: u.arm, c: u.vs }) : u.arm].filter(Boolean), bad = c.pick === 'own' && ownWrong(u, c.v);
    const pick = (v, label, small = '') => `<label class="cp-pick"><input type="radio" name="cp-u${i}" value="${v}"${c.pick === v ? ' checked' : ''}><span>${label}${small}</span></label>`;
    const side = (k, n) => (u[k] ? pick(k, row ? `${T('Keep this row')} <span class="cp-who">${B(title(n))}</span>` : `<b${gapOf(u[k]) ? ' class="cp-gap"' : ''}>${B((k === 'a' ? u.sayA : u.sayB) || u[k])}</b> <span class="cp-who">${B(title(n))}</span>`, (u.type === 'num' ? from(k === 'a' ? u.srcA : u.srcB) : '') + (row ? '' : articles.say(u.study, nameOf(u), u[k]))) : '');
    return `<fieldset class="cp-unit${settled(u, c) ? ' ok' : ''}" data-unit="${esc(u.id)}"><legend><b>${B(nameOf(u))}</b> ${about.map(B).join(' · ')}</legend><div class="cp-picks">${side('a', 0)}${side('b', 1)}${row || u.key === 'raw' ? '' : pick('own', T('Another value'))}${pick('none', T('Leave it out'))}</div>${hintsHTML(u)}<div class="cv-row"><div class="f cp-own"${c.pick === 'own' ? '' : ' hidden'}><label for="cp-v${i}">${T('Agreed value')}</label><input id="cp-v${i}" type="text" data-own autocomplete="off"${['info', 'cell'].includes(u.type) ? '' : ' dir="ltr"'} value="${esc(c.v)}"><span class="cv-err" role="status">${bad ? T(...bad) : ''}</span></div>${
      ['cell', 'row'].includes(u.type) ? `<div class="f"><label for="cp-r${i}">${T('What went wrong (optional)')}</label><select id="cp-r${i}" data-kind><option value="">${T('Not said')}</option>${Object.entries(KINDS).map(([k, w]) => `<option value="${k}"${c.kind === k ? ' selected' : ''}>${T(w)}</option>`).join('')}</select></div>` : ''}${['num', 'cell', 'row'].includes(u.type) ? `<div class="f"><label for="cp-w${i}">${T('Reason (optional)')}</label><input id="cp-w${i}" type="text" data-why maxlength="500" autocomplete="off" value="${esc(c.why)}"></div>` : ''}</div>${row ? `<p class="hint">${B(u.a || u.b)}</p>` : ''}${more}</fieldset>`;
  };
  // What may have gone wrong, how much it moves the pooled result, and what the two people wrote in their notes.
  function hintsHTML(u) {
    if (u.type !== 'cell' && u.type !== 'row') return ''; const j = jobs.find(j => j.key === cur), why = likely(u, r), e = effect?.by.get(`${cur}/${u.id}`), ids = JSON.parse(u.id), said = u.type === 'row' ? [] : [0, 1].flatMap(i => {
      const s = j.pair[i], L = layout(s), row = L.items.find(x => x.id === ids[i]); return [...L.cols.filter(c => c.id !== ids[2 + i] && NOTES.test(` ${same(c.name)} `) && row?.cells[c.id]).map(c => [i, colName(c), row.cells[c.id]]), ...(s.notes || []).filter(n => n[0] === ids[i] && n[1] === ids[2 + i]).map(n => [i, t('Comment on the cell'), n[2]])]; });
    return `${why ? `<p class="cp-why">${T(...why)}</p>` : ''}${e ? `<p class="cp-why">${esc(moveText(e))}</p>` : ''}${said.map(([i, name, v]) => `<p class="cp-why"><span class="cp-who">${'AB'[i]}, ${B(name)}:</span> ${B(v)}</p>`).join('')}`;
  }
  const countsHTML = () => { const c = r.counts, d = r.others.filter(u => u.is !== 'same').length; return `<dl class="ex-dl cp-counts"><div><dt>${T('The same')}</dt><dd>${T('{k} of {n} numbers that both tables have', { k: c.same, n: c.both })}${c.both ? ` (<bdi>${pct(c)}</bdi>)` : ''}</dd></div><div><dt>${T('Different')}</dt><dd>${c.differ}</dd></div>${[['a', 0], ['b', 1]].map(([k, i]) => `<div><dt>${t('Only in {name}', { name: '\u0000' }).split('\u0000').map(esc).join(B(title(i)))}</dt><dd>${c[k]}</dd></div>`).join('')}${d ? `<div><dt>${T('Different study details and scales')}</dt><dd>${d}</dd></div>` : ''}</dl>`; };
  const doneText = () => { const l = jobs.filter(asks), n = jobs.reduce((n, j) => n + total(j), 0); if (l.length) return `${t('Match the names first.')}${jobs.length > 1 ? ` ${l.map(jobName).join(', ')}` : ''}`; return n ? t('{k} of {n} settled', { k: n - left(), n }) : t('Nothing differs.'); };
  function diffHTML() {
    const l = units(), only = k => l.filter(u => u.is === k && !settled(u, W().choices[u.id])).length;
    return `<section aria-labelledby="cp-d"><h2 id="cp-d" class="sr">${T('Settle differences')}</h2>${countsHTML()}${l.length && !open() ? `<h2>${T('Settle each difference')}</h2><p class="hint">${T('Look at the paper together, then choose the right value. Nothing is chosen for you.')}</p>${only('a') || only('b') ? `<div class="tools">${[['a', 0], ['b', 1]].filter(([k]) => only(k)).map(([k, i]) => `<button class="btn sm" type="button" data-act="all-${k}">${T('Take everything only {name} has ({n})', { name: title(i), n: only(k) })}</button>`).join('')}</div>` : ''}<ol class="cp-list">${l.slice(0, shown).map((u, i) => `<li>${unitHTML(u, i)}</li>`).join('')}</ol>${l.length > shown ? `<button class="btn sm" type="button" data-act="more">${T('Show more ({n})', { n: l.length - shown })}</button>` : ''}` : ''}</section>`;
  }

  // ---- two sheets: the whole table with the differences in it, or only those
  const pct = c => `${share(c)}%`, unitAt = () => new Map(r.units.filter(u => u.is !== 'same').map(u => [`${u.line}/${u.col ?? 'row'}`, u])), done = u => settled(u, W().choices[u.id]);
  const took = u => { const c = W().choices[u.id] || {}; return c.pick === 'a' ? u.a : c.pick === 'b' ? u.b : c.pick === 'own' ? c.v : ''; };
  function cellHTML(u) {
    const ok = done(u), row = u.type === 'row', side = (k, n) => `<span><i aria-hidden="true">${n}</i><span class="cp-t">${gapOf(u[k]) === 'empty' ? `<em>${T('empty')}</em>` : gapOf(u[k]) ? `<span class="cp-gap">${B(u[k])}</span>` : B(u[k])}</span></span>`, on = u.id === sel;
    const say = [nameOf(u), u.study, u.arm, row ? '' : `A: ${u.a || t('empty')}`, row ? '' : `B: ${u.b || t('empty')}`, ok ? t('settled') : t('not settled')].filter(Boolean).join(', ');
    return `<button type="button" class="cp-cell${ok ? ' ok' : ''}${on ? ' on' : ''}${u.is === 'a' || u.is === 'b' ? ' cp-half' : u.round ? ' cp-near' : ''}" data-cell="${esc(u.id)}" aria-label="${esc(say)}" aria-pressed="${on}">${row ? (ok ? T(took(u) ? 'Row kept' : 'Row left out') : T('Only in {x}', { x: u.is.toUpperCase() })) : ok ? `<span class="cp-t">${took(u) ? B(took(u)) : '–'}</span>` : side('a', 'A') + side('b', 'B')}</button>`;
  }
  function gridHTML() {
    const at = unitAt(), first = r.cols[0]?.[0] && r.cols[0][1] ? 1 : 0;
    const head = ([a, b], i) => { const c = a || b, l = colName(c).split(' · '), end = l.pop(); return `<th scope="col"${i ? '' : ' class="cp-first"'}>${l.length ? `<small>${B(l.join(' · '))}</small>` : ''}${B(end)}${a && b ? '' : `<small class="cp-one">${T('Only in {x}', { x: a ? 'A' : 'B' })}</small>`}</th>`; };
    const line = ([x, y], n) => { const lone = at.get(`${n}/row`), name = (x || y).study || t('No study name'); return `<tr${lone ? ' class="cp-lone"' : ''}><th scope="row" class="cp-first">${B(name)}${y && x && y.study !== x.study ? `<small>B: ${B(y.study)}</small>` : ''}${lone ? cellHTML(lone) : ''}</th>${r.cols.slice(first).map(([a, b]) => { const u = a && b && at.get(`${n}/${a.id}`), v = (a && x?.cells[a.id]) || (b && y?.cells[b.id]) || ''; return u ? `<td class="cp-d">${cellHTML(u)}</td>` : `<td${a && b ? '' : ' class="cp-one"'}>${v ? `<span class="cp-t${gapOf(v) ? ' cp-gap' : ''}"${v.length > 60 ? ` title="${esc(v)}"` : ''}>${B(v)}</span>` : ''}</td>`; }).join('')}</tr>`; };
    return `<div class="cp-wrap" tabindex="0" role="region" aria-label="${T('Whole table')}"><table class="cp-grid"><thead><tr>${first ? '' : `<th scope="col" class="cp-first">${T('Study')}</th>`}${r.cols.map((c, i) => head(c, first ? i : 1)).join('')}</tr></thead><tbody>${r.lines.slice(0, rows).map(line).join('')}</tbody></table></div>${r.lines.length > rows ? `<button class="btn sm" type="button" data-act="rows">${T('Show more rows ({n})', { n: r.lines.length - rows })}</button>` : ''}`;
  }
  const settleHTML = () => { const u = sel && units().find(x => x.id === sel); return `<div class="cp-settle"${u ? '' : ' hidden'}>${u ? unitHTML(u, 's', `<div class="tools"><button class="btn sm primary" type="button" data-act="next">${T('Next difference')}</button><button class="btn sm" type="button" data-act="next-study">${T('Next study')}</button>${u.type === 'cell' && articles.place(u.study, nameOf(u), [u.a, u.b]) ? `<button class="btn sm" type="button" data-act="beside">${T('Settle it beside the article')}</button>` : ''}<button class="btn sm quiet" type="button" data-act="shut">${T('Close')}</button></div><p class="hint cp-keys">${T('Keys: 1 for A, 2 for B, 3 another value, 4 leave it out, Enter next, Esc close.')}</p>`) : ''}</div>`; };
  // Each study with differences, and how many are left in it.
  function stripHTML() {
    const by = new Map(); for (const u of units()) { const x = by.get(u.study) || { n: 0, left: 0 }; x.n++; if (!done(u)) x.left++; by.set(u.study, x); } if (by.size < 2) return ''; const on = sel && units().find(u => u.id === sel)?.study, ready = [...by.values()].filter(x => !x.left).length;
    return `<div class="cp-queue"><p class="sr">${T('Studies settled: {k} of {n}', { k: ready, n: by.size })}</p><div class="cp-strip" role="group" aria-label="${T('Studies with differences')}">${[...by].map(([s, x]) => `<button type="button" data-study="${esc(s)}" aria-pressed="${s === on}">${B(s || t('No study name'))}<small>${x.left ? (x.left < x.n ? T('{k} of {n} left', { k: x.left, n: x.n }) : x.n) : '✓'}</small></button>`).join('')}</div></div>`;
  }
  // The list of differences: which of them, and in what order.
  const ONLY = { all: 'All differences', open: 'Not settled yet', numbers: 'Numbers', words: 'Words', half: 'Filled in by one only', round: 'Only rounding' }, isNumber = u => u.type === 'cell' && [u.a, u.b].some(v => v && num(v) !== null), moves = u => effect?.by.get(`${cur}/${u.id}`)?.move || 0;
  const PICKS = { all: () => true, open: u => !done(u) || u.id === held, numbers: isNumber, words: u => !isNumber(u) && u.type === 'cell', half: u => u.is !== 'differ', round: u => u.round };
  const listed = () => { const l = units().filter(PICKS[only]); return order === 'effect' ? [...l].sort((a, b) => moves(b) - moves(a)) : l; }; let held = null;
  const rulesHTML = () => { const b = (k, label) => `<label class="cp-pick"><input type="checkbox" id="cp-rule-${k}" data-rule="${k}"${st.rules[k] ? ' checked' : ''}><span>${label}</span></label>`, two = r.cols.filter(([a, b]) => a && b).slice(r.cols[0]?.[0] && r.cols[0][1] ? 1 : 0);
    return `<div class="cp-rules"><h3>${T('What counts as the same')}</h3><p class="hint">${T('Always the same: capitals and spaces, 18 and 18.0, 50% and 0.5. An empty cell and a dash are both empty.')}</p>${b('blanks', T('“NR”, “N/A” and an empty cell are the same'))}${b('round', T('A number is the same as its rounded form, such as 3.14 and 3.1 (never for numbers of people)'))}${r.several && two.length ? `<fieldset class="cp-which"><legend>${T('Columns that tell the rows of one study apart')}</legend><div class="cp-parts">${two.map(([a], i) => `<label class="cp-pick"><input type="checkbox" id="cp-tell-${i}" data-tells="${a.id}"${r.tells.includes(a.id) ? ' checked' : ''}><span>${B(colName(a))}</span></label>`).join('')}</div></fieldset>` : ''}</div>`; };
  const twinsHTML = () => r.twins.slice(0, 8).map(w => `<p class="cv-note warn">${T('{x} has {study} on rows {l}, and no word tells them apart. Is it there twice?', { x: 'AB'[w.side], study: w.study, l: w.rows.join(', ') })}</p>`).join('');
  // How often the two agree, in full. It stands with the agreement for each column.
  function sumHTML() {
    const c = r.counts;
    const bits = [c.both ? `<b>${T('{k} of {n} values that both files have are the same ({p}).', { k: c.same, n: c.both, p: pct(c) })}</b>` : `<b>${T('The two files have no value in common.')}</b>`,
      c.differ ? T('Different: {n}.', { n: c.differ }) : '', c.a ? T('Filled in only in A: {n}.', { n: c.a }) : '', c.b ? T('Filled in only in B: {n}.', { n: c.b }) : '', c.rowsA ? T('Rows only in A: {n}.', { n: c.rowsA }) : '', c.rowsB ? T('Rows only in B: {n}.', { n: c.rowsB }) : '', c.gaps ? T('Both say there is nothing, not counted: {n}.', { n: c.gaps }) : ''].filter(Boolean);
    return `<p class="cp-sum">${bits.join(' ')}</p>`;
  }
  const loneHTML = () => { const names = k => r.only[k].map(colName).join(', '); return `${r.only.a.length ? `<p class="cv-note">${T('Columns only in A, kept in the agreed file: {l}', { l: names('a') })}</p>` : ''}${r.only.b.length ? `<p class="cv-note">${T('Columns only in B, kept in the agreed file: {l}', { l: names('b') })}</p>` : ''}`; };
  // One difference in the list: what it is, and what each of the two wrote.
  function itemHTML(u) {
    const ok = done(u), row = u.type === 'row', on = u.id === sel, side = (k, n) => `<span><i aria-hidden="true">${n}</i><span class="cp-t">${gapOf(u[k]) === 'empty' ? `<em>${T('empty')}</em>` : gapOf(u[k]) ? `<span class="cp-gap">${B(u[k])}</span>` : B(u[k])}</span></span>`;
    return `<button type="button" class="cp-item${ok ? ' ok' : ''}${on ? ' on' : ''}" data-cell="${esc(u.id)}" aria-pressed="${on}"><span class="cp-what"><b>${B(u.study || t('No study name'))}</b><small>${[u.arm, nameOf(u)].filter(Boolean).map(B).join(' · ')}</small></span><span class="cp-vals">${row ? `<span>${T('Only in {x}', { x: u.is.toUpperCase() })}</span>` : side('a', 'A') + side('b', 'B')}</span><span class="cp-got">${ok ? (row ? T(took(u) ? 'Row kept' : 'Row left out') : took(u) ? B(took(u)) : '–') : ''}<span class="sr"> ${T(ok ? 'settled' : 'not settled')}</span></span></button>`;
  }
  // The difference that moves a pooled result most, while it is still open. A tenth of the result's standard error is taken as worth a mention.
  const movers = () => (effect?.by ? [...effect.by].map(([k, e]) => ({ e, k, j: jobs.find(j => k.startsWith(`${j.key}/`)) })).map(x => ({ ...x, u: x.j.r.units.find(u => `${x.j.key}/${u.id}` === x.k) })).filter(({ e }) => val(e.from) !== val(e.to)).sort((a, b) => b.e.move - a.e.move) : []);
  function firstHTML() {
    const l = movers().filter(({ e, u, j }) => e.move >= .1 && !settled(u, j.w.choices[u.id])), x = l[0]; if (!x) return '<div class="cp-up" hidden></div>'; const { e, u, j } = x, mine = j.key === cur && u.id === sel;
    return `<div class="cp-up"><p><b>${T(l.length > 1 ? 'Differences that change your pooled result: {n}. This one most:' : 'One difference changes your pooled result:', { n: l.length })}</b> ${B([u.study, u.arm, nameOf(u)].filter(Boolean).join(' · '))} (${B(u.a || t('empty'))} / ${B(u.b || t('empty'))}). ${T('Pooled {sm}: {a} with A, {b} with B.', { sm: e.from.sm, a: val(e.from), b: val(e.to) })}</p>${mine ? '' : `<button class="btn sm" type="button" data-go="${esc(JSON.stringify([j.key, u.id]))}">${T('Settle it first')}</button>`}</div>`;
  }
  function sheetsHTML() {
    const c = r.counts, l = units(), n = l.length, lone = k => l.filter(u => u.is === k && !done(u)).length, some = view === 'diff' ? listed() : [], filters = Object.keys(ONLY).filter(k => k === 'all' || k === only || l.some(PICKS[k]));
    if (!c.both && !n) return `<section class="cp-sheets"><p class="cp-sum"><b>${T('The two files have no value in common.')}</b> ${T('Open each file above and check the first row with a study and the column with the study names.')}</p></section>`;
    return `<section class="cp-sheets" aria-labelledby="cp-d"><h2 id="cp-d" class="sr">${jobs.length > 1 ? B(jobName(jobs.find(j => j.key === cur))) : T('Settle differences')}</h2>${c.both ? '' : `<p class="cv-note warn">${T('The two files have no value in common.')} ${T('Open each file above and check the first row with a study and the column with the study names.')}</p>`}${twinsHTML()}${firstHTML()}
      ${stripHTML()}<div class="cp-bar"><div class="seg" role="group" aria-label="${T('What to show')}"><button type="button" data-act="view-diff" aria-pressed="${view === 'diff'}">${T('Only differences ({n})', { n })}</button><button type="button" data-act="view-all" aria-pressed="${view === 'all'}">${T('Whole table')}</button></div>${view === 'diff' && n > 3 ? `<div class="cp-filter">${filters.length > 1 ? `<label class="sr" for="cp-only">${T('Show')}</label><select id="cp-only" data-only>${filters.map(k => `<option value="${k}"${k === only ? ' selected' : ''}>${T(ONLY[k])}</option>`).join('')}</select>` : ''}${effect?.by.size ? `<label class="sr" for="cp-order">${T('Order')}</label><select id="cp-order" data-order><option value="table">${T('As in the table')}</option><option value="effect"${order === 'effect' ? ' selected' : ''}>${T('Largest effect on the result first')}</option></select>` : ''}</div>` : ''}${lone('a') || lone('b') ? `<div class="tools">${['a', 'b'].filter(lone).map(k => `<button class="btn sm" type="button" data-act="all-${k}">${T('Take everything only {name} has ({n})', { name: k.toUpperCase(), n: lone(k) })}</button>`).join('')}</div>` : ''}</div><div class="cp-work"><div class="cp-main">${
      view === 'all' ? gridHTML() : !n ? `<p class="cp-none">${T('Nothing differs.')}</p>` : `${some.length ? '' : `<p>${T('No difference of this kind.')}</p>`}<ol class="cp-list cp-items">${some.slice(0, shown).map(u => `<li>${itemHTML(u)}</li>`).join('')}</ol>${some.length > shown ? `<button class="btn sm" type="button" data-act="more">${T('Show more ({n})', { n: some.length - shown })}</button>` : ''}`}</div>${settleHTML()}</div></section>`;
  }
  // With several sheets, each has its own in the Excel file, and the two lists name the sheet.
  const agreeTab = () => {
    const only = (j, k) => j.r.only[k].map(colName).join(', '), sum = { r: { counts: {} } }, many = jobs.length > 1; for (const { r } of jobs) for (const [k, n] of Object.entries(r.counts)) sum.r.counts[k] = (sum.r.counts[k] || 0) + n;
    const of = f => (many ? [...jobs, sum] : jobs).map(j => f(j.r.counts)), blank = many ? [''] : [];
    return [t('Agreement'), [[t('Agreement'), ...(many ? [...jobs.map(jobName), t('All sheets')] : [''])], ['A', full1(0)], ['B', full1(1)], [t('Values that both files have'), ...of(c => c.both)], [t('The same'), ...of(c => c.same)], [t('Different'), ...of(c => c.differ)], [t('Agreement (%)'), ...of(c => (c.both ? share(c) : ''))], [t('Filled in only in A'), ...of(c => c.a)], [t('Filled in only in B'), ...of(c => c.b)], [t('Both say there is nothing, not counted'), ...of(c => c.gaps)], [t('Rows only in A'), ...of(c => c.rowsA)], [t('Rows only in B'), ...of(c => c.rowsB)], [t('Columns only in A'), ...jobs.map(j => only(j, 'a')), ...blank], [t('Columns only in B'), ...jobs.map(j => only(j, 'b')), ...blank]]];
  };
  const diffTab = () => { const many = jobs.length > 1; return [t('Differences'), [[...(many ? [t('Sheet')] : []), t('Study'), t('Row'), t('Column'), `A: ${full1(0)}`, `B: ${full1(1)}`, t('Agreed value'), t('What went wrong'), t('Reason')], ...jobs.flatMap(j => differences(j.r, j.w.choices, { row: t('Whole row'), left: t('Left out'), kinds: Object.fromEntries(Object.entries(KINDS).map(([k, w]) => [k, t(w)])) }).map(l => [...(many ? [jobName(j)] : []), ...l.map(typed)]))]]; };
  const typed = v => (typeof v === 'string' && v.length < 16 && String(Number(v)) === v ? Number(v) : v);
  const agreedOf = j => agreedSheet(...j.pair, j.w.links, j.w.choices, st.rules, j.r), agreedTabs = () => jobs.map(j => { const g = agreedOf(j); return [jobs.length > 1 ? j.pair[0].name : t('Agreed'), g.rows.map(l => l.map(typed)), { heads: Math.max(1, g.heads), merges: g.merges }]; });
  // How often each short reason was given, below the list of how often they agree.
  const kindRows = () => { const n = new Map(); for (const j of jobs) for (const u of j.r.units) { const k = j.w.choices[u.id]?.kind; if (k && (u.is !== 'same' || corrected(u, j.w.choices[u.id]))) n.set(k, (n.get(k) || 0) + 1); } return n.size ? [[], [t('What went wrong')], ...[...n].sort((a, b) => b[1] - a[1]).map(([k, c]) => [t(KINDS[k]), c])] : []; };
  // The two files as they were opened, so that the agreement can be checked later.
  const originals = () => jobs.flatMap(j => j.pair.map((s, i) => [`${'AB'[i]} ${jobs.length > 1 ? s.name : t('as opened')}`.replace(/[[\]:*?/\\]/g, '').slice(0, 31), s.rows.map(l => l.map(typed)), { heads: Math.max(1, layout(s).body), merges: s.merges || [] }]));

  // ---- agreement for each column, the effect on the pooled result, and checking a sample
  const agree = initAgree({ t, T, B, esc }), sampler = initSample({ t, T, B, esc });
  const colsMemo = new WeakMap(), colsOf = r => { let c = colsMemo.get(r); if (!c) colsMemo.set(r, c = columnsOf(r).map(x => (x.bare ? { ...x, name: t('Column {x}', { x: letter(x.id) }) } : x))); return c; };
  const relOf = () => jobs.map(j => ({ key: j.key, name: jobName(j), cols: colsOf(j.r), said: j.w.types ??= {} })), saidFor = key => { const [k, c] = JSON.parse(key), w = jobs.find(j => j.key === k).w; return (w.types ??= {})[c] ??= {}; };
  const sum = () => jobs.reduce((c, { r }) => { for (const k in r.counts) c[k] = (c[k] || 0) + r.counts[k]; return c; }, {}), aiOf = () => st.sides.find(s => s?.ai?.on)?.ai || null;
  const relInfo = () => ({ rules: st.rules, counts: (c => ({ ...c, lone: c.a + c.b }))(sum()), studies: new Set(jobs.flatMap(j => j.r.lines.filter(([x, y]) => x && y).map(([x]) => x.study))).size, left: left() + jobs.filter(asks).length, total: jobs.reduce((n, j) => n + total(j), 0), ai: aiOf(), show: pct });
  // The effect is worked out in small pieces after the page is drawn, and thrown away when the files, the matching or the rules change.
  function effectNow() {
    const said = JSON.stringify([jobs.map(j => [j.key, j.w.links]), st.rules]), same1 = effect && effect.said === said && jobs.every((j, i) => j.r === effect.rs[i]) && jobs.length === effect.rs.length; if (same1) return; effect = null; if (!jobs.length || jobs.some(asks) || !left() && !jobs.some(total)) return;
    const mine = effect = { said, rs: jobs.map(j => j.r), is: null, by: new Map(), wait: true }, list = jobs, start = () => {
      if (effect !== mine) return; try { mine.is = impact(list, { file: base(full1(0)), name: t('Outcome'), t }, st.rules); } catch (e) { console.warn('effect on the result', e); } const todo = mine.is ? list.flatMap(j => j.r.units.filter(u => u.is !== 'same' && !(u.type === 'cell' && NOTES.test(` ${same(u.key)} `))).map(u => [j, u])) : [], end = performance.now() + 8000;
      const go = () => { if (effect !== mine) return; const stop = performance.now() + 25; while (todo.length && performance.now() < stop) { const [j, u] = todo.shift(); try { const e = mine.is.each(j, u); if (e) mine.by.set(`${j.key}/${u.id}`, e); } catch { /* a value that makes the table unreadable */ } } if (todo.length && performance.now() < end) setTimeout(go, 5); else { mine.wait = false; mine.cut = todo.length; const el = $('.cp-effect'); if (el) { el.outerHTML = effectHTML(); lateHints(); } } }; go(); };
    setTimeout(start, 30);
  }
  // The lines about the effect arrive after the differences are on the page. Nothing else there is touched.
  const lateHints = () => { if (host.contains(document.activeElement) && document.activeElement.closest('[data-unit]') && document.activeElement.type === 'text') return; draw(); };
  const val = (x, p) => { const d = v => { const a = Math.abs(v); return Number(a >= 100 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toPrecision(2)).toString().replace('-', '−'); }, l = s => (document.documentElement.dir === 'rtl' ? `\u2066${s}\u2069` : s); return l(p ? `${d(x.est)} (${d(x.lower)}, ${d(x.upper)})` : d(x.est)); };
  const moveText = e => val(e.from) === val(e.to) ? t('With the value of B here, the pooled {sm} hardly changes.', { sm: e.from.sm }) : t('With the value of B here, the pooled {sm} of “{o}” goes from {a} to {b}.', { sm: e.from.sm, o: [e.from.label, e.from.comparison].filter(Boolean).join(', '), a: val(e.from), b: val(e.to) });
  function effectHTML() {
    const x = effect?.is; if (!effect || (!x && !effect.wait)) return '<div class="cp-effect"></div>'; if (!x) return `<div class="cp-effect"><p class="hint" role="status">${T('Working out whether the differences change the pooled result…')}</p></div>`;
    const top = movers().slice(0, 5);
    return `<section class="cp-effect" aria-labelledby="cp-x"><h2 id="cp-x">${T('Do the differences change the result?')}</h2><div class="cp-see cp-cards" tabindex="0" role="region" aria-label="${T('Do the differences change the result?')}"><table class="cp-grid"><thead><tr><th scope="col" class="cp-first">${T('Outcome')}</th><th scope="col">${T('Pooled as')}</th><th scope="col">${T('With the numbers of A')}</th><th scope="col">${T('With the numbers of B')}</th></tr></thead><tbody>${x.rows.map(w => `<tr><th scope="row" class="cp-first">${B(w.label)}${w.comparison ? `<small>${B(w.comparison)}</small>` : ''}</th><td data-l="${T('Pooled as')}"><bdi dir="ltr">${esc(w.sm)}</bdi></td>${[w.a, w.b].map((p, i) => `<td data-l="${T(i ? 'With the numbers of B' : 'With the numbers of A')}">${p ? `${val(p, true)}<small>${T(p.k === 1 ? '1 study' : '{n} studies', { n: p.k })}</small>` : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${
      x.rows.filter(w => w.crosses).map(w => `<p class="cv-note warn">${T('“{o}”: one interval includes no effect and the other does not, so settle these differences first.', { o: [w.label, w.comparison].filter(Boolean).join(', ') })}</p>`).join('')}${top.length ? `<h3>${T('Differences that move it most')}</h3><ul class="cp-lines">${top.map(({ e, u, j }) => `<li>${B([u.study, u.arm, nameOf(u)].filter(Boolean).join(' · '))}: ${B(u.a || t('empty'))} / ${B(u.b || t('empty'))}. ${esc(moveText(e))} <button class="btn sm" type="button" data-go="${esc(JSON.stringify([j.key, u.id]))}">${T('Settle it')}<span class="sr"> ${B(u.study)} ${B(nameOf(u))}</span></button></li>`).join('')}</ul>` : effect.wait ? '' : `<p>${T('No difference moves a pooled result.')}</p>`}${effect.cut ? `<p class="hint">${T('Not worked out one by one, because there are many: {n}.', { n: effect.cut })}</p>` : ''}<p class="hint">${T('A quick calculation with the settings Analyze starts with (random effects), only to show what matters. Take the results you report from Analyze.')}</p></section>`;
  }
  // What can be checked: each file, and the values both agree on.
  function sources() {
    const one = i => { const s = st.sides[i]; if (!s?.book || !some(s)) return null; const l = chosen(s); return { id: 'ab'[i], name: title(i), values: l.flatMap(x => { const L = layout(x), cols = L.cols.filter(c => c.id !== L.who && c.id !== L.year), tell = L.items.reduce((m, r) => m.set(r.study, (m.get(r.study) || 0) + 1), new Map()); return L.items.flatMap(r => cols.filter(c => sampler.usable(r.cells[c.id])).map(c => ({ key: JSON.stringify(['ab'[i], x.name, r.id, c.id]), study: r.study, row: [l.length > 1 ? x.name : '', tell.get(r.study) > 1 ? t('Row {n}', { n: r.id + 1 }) : ''].filter(Boolean).join(' · '), col: colName(c), v: r.cells[c.id], at: [x, r.id, c.id] }))); }) }; };
    const both = sheets() && jobs.length ? { id: 'same', name: t('Values both agree on'), values: jobs.flatMap(j => j.r.units.filter(u => u.is === 'same' && !u.gap).map(u => ({ key: JSON.stringify([j.key, u.id]), study: u.study, row: [jobs.length > 1 ? jobName(j) : '', u.arm].filter(Boolean).join(' · '), col: nameOf(u), v: u.a, unit: [j, u] }))) } : null; return [one(0), one(1), both].filter(x => x?.values.length);
  }
  const lonely = () => st.sides.filter(Boolean).length === 1, sayOf = x => articles.say(x.study, x.col, x.v) ;
  const sampleHTML = () => sampler.html(st.sample, sources(), { say: sayOf, bare: !articles.any(), ai: !!aiOf(), one: lonely() });
  // The value that was right is used: in the agreed file at once, in a single file when it is downloaded.
  function marked(x) { if (!x?.unit) return; const [j, u] = x.unit, m = st.sample.marks[x.key], c = j.w.choices; if (m?.is === 'bad' && m.v?.trim()) c[u.id] = { ...c[u.id], pick: 'own', v: m.v }; else delete c[u.id]; }
  function sampleSave() {
    const l = sources(), v = sampler.values(st.sample, l), tabs = [sampler.tab(st.sample, l)]; if (lonely() && st.sample.of !== 'same') { const by = new Map(chosen(st.sides.find(Boolean)).map(s => [s, s.rows.map(r => [...r])])); for (const x of v) { const m = st.sample.marks[x.key]; if (m?.is === 'bad' && m.v?.trim()) { const [s, y, c] = x.at; by.get(s)[y][c] = m.v.trim(); } } tabs.unshift(...[...by].map(([s, rows]) => [(s.name || t('Corrected')).slice(0, 31), rows.map(r => r.map(typed)), { heads: Math.max(1, layout(s).body), merges: s.merges || [] }])); }
    save(`pooled-sample-check-${today()}.xlsx`, report(tabs), XLSX);
  }
  // Excel refuses two sheets of one name, whatever their capitals.
  const report = tabs => { const used = new Set(), free = n => { let k = n, i = 2; while (used.has(k.toLowerCase())) { const end = ` (${i++})`; k = n.slice(0, 31 - end.length) + end; } used.add(k.toLowerCase()); return k; }; return workbook(tabs.map(([n, ...x]) => [free(n), ...x])); };

  const endHTML = () => { const off = jobs.some(asks) || left() || !jobs.some(j => j.r.units.length || j.r.others.length) ? ' disabled' : '', two = sheets(); return `<section class="cp-end" aria-labelledby="cp-e"><h2 id="cp-e">${T(two ? 'The agreed file' : 'The agreed table')}</h2>${apartHTML()}<p class="cp-done" role="status">${esc(doneText())}</p>${
    asking ? `<div class="xp-ask" role="alert"><p>${T('The agreed table takes the place of your Pooled table. Undo there brings it back, until you leave the page.')}</p><div class="tools"><button class="btn sm primary" type="button" data-act="open-yes">${T('Replace it')}</button><button class="btn sm" type="button" data-act="keep-here">${T('Download my Pooled table first')}</button><button class="btn sm quiet" type="button" data-act="open-no">${T('Cancel')}</button></div></div>`
      : two ? `<div class="tools"><button class="btn primary" type="button" data-act="save"${off}>${T('Download the agreed Excel file')}</button><button class="btn" type="button" data-act="diffs">${T('Download the list of differences')}</button><button class="btn" type="button" data-act="open"${off}>${T('Open it as my Pooled table')}</button></div><p class="cv-err" role="alert">${esc(note)}</p><p class="hint">${T('The agreed file has the columns of file A, a list of every decision with its reason, how often you agreed in each column, and both files as you opened them.')}</p>`
      : `<div class="tools"><button class="btn primary" type="button" data-act="open"${off}>${T('Open the agreed table')}</button><button class="btn" type="button" data-act="save"${off}>${T('Download it')}</button></div><p class="hint">${T('It keeps the sources of both tables and writes each decision next to its number. Your two tables stay as they are.')}</p>`}</section>`; };

  // ---- a third to fifth person
  const LETTERS = 'ABCDE', many = initMany({ t, T, B, esc, agree, asks: (q, i, k) => askHTML(q, i).replace('data-ask=', `data-more="${k}" data-ask=`) }), manyOn = () => sheets() && st.more.length > 0, openMany = { rows: ROWS, sel: null, view: 'diff', away: false };
  const sheetIn = (s, j) => s.book.find(x => x.name === s.at) || s.book.find(x => !x.hidden && same(x.name) === same(j.pair[0].name)) || s.book.find(x => !x.hidden) || s.book[0];
  const manyNow = () => ({ jobs: jobs.map(j => { const w = (st.many ??= {})[j.key] ??= { links: [], choices: {} }; w.links[1] = j.w.links; return { key: j.key, name: jobName(j), sheets: [...j.pair, ...st.more.map(s => sheetIn(s, j))], w }; }), cur, names: [0, 1, ...st.more.map((_, i) => i + 2)].map(i => (st.hide ? person(i) : i < 2 ? st.sides[i].title : st.more[i - 2].title)), judge: st.judge ?? null, rules: st.rules, ai: aiOf(), show: pct, open: openMany });
  function moreHTML() {
    if (!sheets()) return '';
    return `<section class="cp-extra" aria-labelledby="cp-3"${panel === 'more' ? '' : ' hidden'}><h2 id="cp-3" class="sr">${T('More people')}</h2>${st.more.map((s, i) => `<div class="cp-card"><b class="cp-tag" aria-hidden="true">${LETTERS[i + 2]}</b><div><b class="cp-name">${B(s.title)}</b>${s.book.length > 1 && jobs.length < 2 ? `<div class="f"><label for="cp-at${i}">${T('Sheet')}</label><select id="cp-at${i}" data-at="${i}">${s.book.map(x => `<option${jobs[0] && x === sheetIn(s, jobs[0]) ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>` : ''}</div><button class="btn sm quiet" type="button" data-less="${i}">${T('Remove')}<span class="sr"> ${B(s.title)}</span></button></div>`).join('')}${st.more.length ? `<div class="f"><label for="cp-judge">${T('Did one of them settle the differences?')}</label><select id="cp-judge" data-judge><option value="">${T('No, everyone extracted')}</option>${[0, 1, ...st.more.map((_, i) => i + 2)].map(i => `<option value="${i}"${st.judge === i ? ' selected' : ''}>${LETTERS[i]}</option>`).join('')}</select></div><p class="hint">${T('Their value is then the agreed one, and it does not count as agreement.')}</p>` : ''}<p class="hint">${T('Up to five people, also when each study was extracted by only two of them.')}</p><p class="cv-err" role="alert">${esc(errors[2] || '')}</p></section>`;
  }
  const manyEnd = c => { const off = many.ready(c) ? '' : ' disabled'; return `<section class="cp-end" aria-labelledby="cp-e"><h2 id="cp-e">${T('The agreed file')}</h2><p class="cp-done" role="status">${esc(many.doneText(c))}</p><div class="tools"><button class="btn primary" type="button" data-act="many-save"${off}>${T('Download the agreed Excel file')}</button><button class="btn" type="button" data-act="many-diffs">${T('Download the list of differences')}</button><button class="btn" type="button" data-act="open"${off}>${T('Open it as my Pooled table')}</button></div><p class="cv-err" role="alert">${esc(note)}</p><p class="hint">${T('It has a column for each person, what was agreed, how often you agreed in each column, and every file as you opened it.')}</p></section>`; };
  const manyOriginals = c => c.jobs.flatMap(j => j.sheets.map((x, i) => [`${LETTERS[i]} ${c.jobs.length > 1 ? x.name : t('as opened')}`.replace(/[[\]:*?/\\]/g, '').slice(0, 31), x.rows.map(l => l.map(typed)), { heads: Math.max(1, layout(x).body), merges: x.merges || [] }]));

  // ---- the bar at the top, and the four parts of the page
  const ready = () => !!r, wide = () => matchMedia('(min-width:1100px)').matches, TABS = { settle: 'Settle differences', verify: 'Verify in articles', rel: 'Reliability and report', end: 'Impact and export' };
  // How far they are: { both, same, left, total, ask } for two people or more.
  const stand = lots => { if (lots) return many.stand(lots); const c = sum(); return { both: c.both, same: c.same, left: left(), total: jobs.reduce((n, j) => n + total(j), 0), ask: jobs.some(asks) }; };
  function nowHTML(lots) {
    const x = stand(lots), act = lots ? 'many-save' : sheets() ? 'save' : 'open';
    return `<div class="cp-now">${x.both ? `<span><b>${pct(x)}</b> ${T('the same ({k} of {n})', { k: x.same, n: x.both })}</span>` : ''}${x.ask ? `<span class="cp-todo">${T('Match the names first.')}</span>` : x.left ? `<span class="cp-todo">${T('To settle: {n}', { n: x.left })}</span>` : x.total || x.both ? `<button class="btn sm primary" type="button" data-act="${act}">${T(sheets() ? 'Download agreed Excel' : 'Open the agreed table')}</button>` : ''}</div>`;
  }
  function topHTML(lots) {
    const chip = (key, tag, name, on) => `<button type="button" class="cp-chip" data-panel="${key}" aria-expanded="${on}" aria-controls="cp-setup">${tag ? `<b class="cp-tag" aria-hidden="true">${tag}</b>` : ''}<span>${name}</span></button>`, mark = [st.rules.blanks && t('“NR” counts as empty'), st.rules.round && t('Rounding ignored'), st.hide && t('Names hidden'), aiOf() && t('AI tool')].filter(Boolean);
    return `<div class="cp-top"><div class="cp-chips" role="group" aria-label="${T('Files and settings')}">${[0, 1].map(i => chip(i, 'AB'[i], B(title(i)), panel === i)).join('')}${sheets() ? st.more.map((s, i) => chip('more', LETTERS[i + 2], B(st.hide ? person(i + 2) : s.title), panel === 'more')).join('') : ''}${sheets() && st.more.length < 3 ? `<label class="cp-chip cp-file cp-add"><span>+ ${T('Add a person')}</span><input class="sr" type="file" id="cp-plus" accept=".xlsx,.xlsm,.csv,.tsv,.txt"></label>` : ''}<button type="button" class="cp-chip" data-panel="rules" aria-expanded="${panel === 'rules'}" aria-controls="cp-setup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg><span>${T('Settings')}</span></button>${mark.map(x => `<small class="cp-badge">${esc(x)}</small>`).join('')}</div>${nowHTML(lots)}</div>`;
  }
  const settingsHTML = lots => `<section class="cp-set" aria-label="${T('Settings')}"${panel === 'rules' ? '' : ' hidden'}>${sheets() ? rulesHTML() : ''}<label class="cp-pick cp-hide"><input type="checkbox" id="cp-hide" data-hide${st.hide ? ' checked' : ''}><span>${T('Hide the names of the files')}</span></label>${lots ? '' : (sheets() ? loneHTML() : '') + restHTML()}<div class="tools"><button class="btn sm" type="button" data-act="restart">${T('Start again')}</button></div></section>`;
  const setupHTML = lots => `<div class="cp-setup" id="cp-setup"${panel === null ? ' hidden' : ''}><div class="cp-sides"${panel === 0 || panel === 1 ? '' : ' hidden'}>${sideHTML(0)}${sideHTML(1)}</div>${moreHTML()}${settingsHTML(lots)}<button class="btn sm cp-shut" type="button" data-panel="">${T('Done')}</button></div>`;
  const tabsOf = () => Object.keys(TABS).filter(k => k !== 'rel' || sheets()), tabName = (k, lots) => { const x = k === 'settle' ? stand(lots) : null; return `${T(TABS[k])}${x && !x.ask && x.total ? ` <small>${x.left || '✓'}</small>` : ''}`; };
  const tabsHTML = lots => `<div class="res-tabs scroll cp-tabs" role="tablist" aria-label="${T('Parts of the comparison')}">${tabsOf().map(k => `<button role="tab" type="button" id="cp-t-${k}" data-tab="${k}" aria-controls="cp-p-${k}" aria-selected="${k === tab}"${k === tab ? '' : ' tabindex="-1"'}>${tabName(k, lots)}</button>`).join('')}</div>`;
  const paneHTML = (k, html) => `<div role="tabpanel" class="cp-pane" id="cp-p-${k}" aria-labelledby="cp-t-${k}"${k === tab ? '' : ' hidden'}>${html}</div>`;
  const waitHTML = `<p class="cp-none">${T('Match the names first.')}</p>`;
  // Every value, or a random sample: the same articles serve both.
  let checking = 'all'; function verifyHTML(lots) {
    const sample = lots ? '' : sampleHTML(), mode = sample ? checking : 'all';
    return articles.html(sample ? `<div class="seg cp-mode" role="group" aria-label="${T('What to check')}">${[['all', 'Check every value'], ['some', 'Check a random sample']].map(([k, w]) => `<button type="button" data-checking="${k}" aria-pressed="${k === mode}">${T(w)}</button>`).join('')}</div>` : '', mode === 'some' ? sample : '');
  }

  // ---- drawing
  const at = () => { const e = document.activeElement; if (!host.contains(e)) return null; const u = e.closest('[data-unit]'), s = e.closest('[data-side]'); return e.dataset.job ? `[data-job="${CSS.escape(e.dataset.job)}"]` : e.dataset.tbl ? `[data-side="${s.dataset.side}"] [data-tbl="${CSS.escape(e.dataset.tbl)}"]` : e.dataset.ask ? `${e.dataset.more ? `[data-more="${e.dataset.more}"]` : ''}[data-ask="${CSS.escape(e.dataset.ask)}"]` : u ? `[data-unit="${CSS.escape(u.dataset.unit)}"] ${e.value && e.type === 'radio' ? `[value="${e.value}"]` : 'input'}` : e.dataset.cell ? `[data-cell="${CSS.escape(e.dataset.cell)}"]` : e.dataset.mark ? `[data-mark="${CSS.escape(e.dataset.mark)}"][value="${e.value}"]` : e.dataset.act ? `${s ? `[data-side="${s.dataset.side}"] ` : ''}[data-act="${e.dataset.act}"]` : e.id ? `#${e.id}` : null; };
  const cached = new WeakMap(), sheetJob = ([a, b], links) => { const m = cached.get(a) || cached.set(a, new Map()).get(a), said = JSON.stringify([links, st.rules]), old = m.get(b); if (old?.said === said) return old.r; const r = compareSheets(a, b, links, st.rules); m.set(b, { said, r }); return r; };
  function draw(to = at()) {
    const two = sheets(), set = st.sides.every(s => s && some(s)), pair = set && !two ? [0, 1].map(tableOf) : null, wrap = $('.cp-wrap'), was = wrap && [wrap.scrollLeft, wrap.scrollTop], strip = $('.cp-queue .cp-strip')?.scrollLeft, lists = [0, 1].map(i => $(`[data-side="${i}"] .cp-tables`)?.scrollTop);
    jobs = two && set ? pairBooks(...st.sides.map(chosen), st.same).map(p => { const key = keyOf(...p), w = st.work[key] ??= { links: {}, choices: {} }; return { key, pair: p, w, r: sheetJob(p, w.links) }; }) : pair?.every(Boolean) ? [{ key: null, w: st, r: compare(...pair, st.links, { t }) }] : [];
    if (!jobs.some(j => j.key === cur)) goJob(jobs[0]?.key ?? null); r = jobs.find(j => j.key === cur)?.r || null; if (r && sel && !units().some(u => u.id === sel)) sel = null; const lots = manyOn() && jobs.length ? manyNow() : null; if (two && !lots) effectNow(); else effect = null; if (!tabsOf().includes(tab)) tab = 'settle';
    // Beside the list there is room for the card, so the first open difference is in it from the start.
    if (r && two && !lots && !sel && !away && wide() && !open()) sel = (view === 'diff' ? listed() : units()).find(u => !done(u))?.id ?? null; if (lots) many.first(lots, wide());
    const some1 = st.sides.some(s => s && some(s)); articles.lift();
    host.innerHTML = `<div class="cp${r ? ' cp-on' : ''}"><p class="cp-save cv-err" role="status">${room ? '' : T(NO_ROOM)}</p>${r ? `${topHTML(lots)}${setupHTML(lots)}<p class="cv-err" role="alert">${panel === 'more' ? '' : esc(errors[2] || '')}</p>${tabsHTML(lots)}${
      paneHTML('settle', lots ? many.html(lots) : matchHTML() + jobsHTML() + namesHTML() + (two ? (open() ? '' : sheetsHTML()) : diffHTML()))}${paneHTML('verify', verifyHTML(lots))}${two ? paneHTML('rel', lots ? many.agreement(lots) : jobs.some(asks) ? waitHTML : `<div class="cp-rel-top">${jobs.length > 1 ? '' : sumHTML()}</div>${agree.html(relOf(), relInfo())}`) : ''}${paneHTML('end', (lots || !two || jobs.some(asks) ? '' : effectHTML()) + (lots ? manyEnd(lots) : endHTML()))}`
      : `<div class="cp-sides">${sideHTML(0)}${sideHTML(1)}</div>${st.sides.some(Boolean) || pick.some(Boolean) ? '' : `<div class="tools cp-eg"><button class="btn" type="button" data-act="example">${T('Example')}</button><p class="hint">${T('Two sheets of the same published trials. Two numbers in the second one are changed on purpose.')}</p></div>`}${st.sides.every(Boolean) ? '' : `<p class="hint">${T('From Google Sheets: choose File, Download, Microsoft Excel, then open that file here. Your files are not sent anywhere.')}</p>`}${matchHTML()}${pair && !r ? `<p class="cv-note warn">${T('Pooled finds no results it knows in this sheet, so it cannot be compared with a Pooled table. Open a file on both sides, or check how the sheet is read.')}</p>` : ''}${some1 ? verifyHTML(null) : ''}${st.sides.some(Boolean) ? `<button class="btn sm quiet" type="button" data-act="restart">${T('Start again')}</button>` : ''}`}</div>`; articles.mount();
    host.querySelectorAll('[data-all]').forEach(e => { const l = [...e.closest('details,fieldset').querySelectorAll('[data-part]')]; e.indeterminate = !e.checked && l.some(x => x.checked); });
    if (was && $('.cp-wrap')) [$('.cp-wrap').scrollLeft, $('.cp-wrap').scrollTop] = was;
    if (strip && $('.cp-queue .cp-strip')) $('.cp-queue .cp-strip').scrollLeft = strip;
    lists.forEach((y, i) => { const l = y && $(`[data-side="${i}"] .cp-tables`); if (l) l.scrollTop = y; });
    if (to) { const e = $(to); e?.focus(); if (e && r && document.activeElement !== e) $('[role="tab"][aria-selected="true"]').focus(); }   // what had the focus is now in a closed part
  }
  const again = lots => { $('.cp-now').outerHTML = nowHTML(lots); const t1 = $('#cp-t-settle'); if (t1) t1.innerHTML = tabName('settle', lots); };
  // Only what a choice changes, so that typing is never interrupted.
  function paint(box) {
    const u = units().find(x => x.id === box.dataset.unit), c = W().choices[u.id] || {}, bad = c.pick === 'own' && ownWrong(u, c.v); box.classList.toggle('ok', settled(u, c)); box.querySelector('.cp-own').hidden = c.pick !== 'own'; box.querySelector('.cv-err').textContent = bad ? t(...bad) : '';
    const cell = $(`[data-cell="${CSS.escape(u.id)}"]`); if (cell) cell.outerHTML = cell.matches('.cp-item') ? itemHTML(u) : cellHTML(u); $('.cp-done').textContent = doneText(); again(); const tab = $('.cp-jobs [aria-pressed="true"] small'); if (tab) tab.textContent = jobSays(jobs.find(j => j.key === cur)); const off = !!(jobs.some(asks) || left()); for (const b of host.querySelectorAll('.cp-end :is([data-act="open"],[data-act="save"])')) b.disabled = off;
    const up = $('.cp-up'); if (up) up.outerHTML = firstHTML(); const pills = $('.cp-queue'); if (pills) { const l = pills.querySelector('.cp-strip').scrollLeft; pills.outerHTML = stripHTML(); $('.cp-queue .cp-strip').scrollLeft = l; }
  }
  const reset = () => { st.links = {}; st.choices = {}; st.work = {}; st.same = {}; st.many = {}; delete st.sample; only = 'all'; order = 'table'; Object.assign(openMany, { rows: ROWS, sel: null, view: 'diff', away: false }); cur = null; asking = false; shown = STEP; rows = ROWS; sel = null; note = ''; tab = 'settle'; panel = null; away = false; view = 'diff'; };
  function use(i, name, p, on) { errors[i] = ''; paste[i] = null; pick[i] = see[i] = seen[i] = fold[i] = null; const table = readTable(tableFile(p)), s = { title: name.slice(0, 80), table, on: [] }; s.on = on || firstOn(s, i); st.sides[i] = s; reset(); keep(); draw(`[data-side="${i}"] [data-title]`); }
  function useBook(i, name, book) { errors[i] = ''; paste[i] = null; pick[i] = see[i] = seen[i] = fold[i] = null; how[i] = false; const s = { title: name.slice(0, 120), book, on: [] }; s.on = firstOn(s, i); st.sides[i] = s; reset(); keep(); draw(`[data-side="${i}"] [data-act="other"]`); }
  // A sheet read in another way. What was settled in the other sheets stays.
  function reread(i, x, how, to) { const s = st.sides[i], k = cur; st.sides[i] = { ...s, book: s.book.map(y => (y === x ? { ...x, ...how } : y)) }; for (const key of Object.keys(st.work)) if (JSON.parse(key)[i] === x.name) delete st.work[key]; st.many = {}; delete st.sample; st.links = {}; st.choices = {}; goJob(k); asking = false; note = ''; keep(); draw(to); }
  async function openFile(i, f) {
    try {
      if (f.size > 3e7) throw { why: 'size' }; if (/\.json$/i.test(f.name)) return use(i, f.name.replace(/(\.pooled)?\.json$/i, ''), readTable(await f.text()));
      const book = await readFile(f.name, await f.arrayBuffer(), { lang: lang() });
      useBook(i, f.name, book);
    } catch (x) { errors[i] = t((/\.json$/i.test(f.name) ? WHY : FILE_WHY)[x?.why] || FILE_WHY.kind); draw(`[data-side="${i}"] input[type="file"]`); }
  }
  async function openMore(f) {
    errors[2] = ''; try { if (f.size > 3e7) throw { why: 'size' }; if (/\.json$/i.test(f.name)) throw { why: 'kind' }; st.more.push({ title: f.name.slice(0, 120), book: await readFile(f.name, await f.arrayBuffer(), { lang: lang() }) }); note = ''; keep(); } catch (x) { errors[2] = t(FILE_WHY[x?.why] || FILE_WHY.kind); } draw('.cp-add input, [data-panel="rules"]');
  }
  const fail = (i, e, to) => { errors[i] = t(WHY[e?.why] || 'This could not be opened. Check your connection and try again.'); draw(`[data-side="${i}"] ${to}`); };
  const result = () => agreed(tableOf(0), tableOf(1), st.links, st.choices, { titles: [title(0), title(1)], today: today(), t });
  const full = p => p.rows.length || p.studies.length || p.outcomes.length;
  // For two sheets, null when there is nothing in the agreed one that Pooled knows.
  const pooled = () => { if (!sheets()) return { p: result(), skipped: [] }; const book = manyOn() ? many.book(manyNow()) : jobs.map(j => ({ ...agreedOf(j), name: j.pair[0].name })), on = book.map(x => x.name), x = bookTable({ book, on }, { name: t('Outcome'), file: base(title(0)) }); return x.none.length === on.length ? null : { p: x.p, skipped: [...new Set([...x.none, ...x.skipped])] }; };
  const finish = async () => {
    const x = pooled(); asking = false; if (!x) { note = t('Pooled finds no results it knows in this sheet. Download the Excel file instead.'); tab = 'end'; return draw('.cp-end [data-act="open"]'); }
    (await table()).replace(x.p); draw(null); go(home); toast(`${t('The agreed table is open. Undo brings back the one before.')}${x.skipped.length ? ` ${t('Not used: {l}', { l: x.skipped.slice(0, 6).join(', ') })}` : ''}`);
  };

  // Never over what is open here. It is kept like your own files only once something in it is changed.
  async function example() { let two; try { two = await exampleSides(t); } catch { errors[0] = t('The example could not load. Check your connection and try again.'); return draw(); } if (st.sides.some(Boolean)) return; st.sides = two; errors = ['', '']; pick = [null, null]; reset(); draw(host.contains(document.activeElement) ? '#cp-t-settle' : null); }

  const ACT = {
    example, paste(i) { paste[i] = ''; errors[i] = ''; draw(`[data-side="${i}"] textarea`); }, 'paste-no'(i) { paste[i] = null; errors[i] = ''; draw(`[data-side="${i}"] [data-act="paste"]`); },
    'paste-use'(i) { const rows = parseTable(paste[i]); if (rows.length < 2) { errors[i] = t('Paste at least a row of headings and one study.'); return draw(`[data-side="${i}"] textarea`); } useBook(i, t('Pasted table'), [{ name: '', rows, merges: [], blanks: 0 }]); },
    'next-study'() { const l = units(), now = l.find(u => u.id === sel), order = [...new Set(l.map(u => u.study))], i = order.indexOf(now?.study), s = [...order.slice(i + 1), ...order.slice(0, i)].find(s => l.some(u => u.study === s && !done(u))); if (s !== undefined) show1(l.find(u => u.study === s && !done(u))); else ACT.next(); },
    beside() { const u = units().find(x => x.id === sel); if (u) besides(u); },
    'many-save'() { const c = manyNow(), x = many.tabs(c, typed); save(`pooled-agreed-extraction-${today()}.xlsx`, report([...x.agreed, ...x.rest, ...manyOriginals(c)]), XLSX); }, 'many-diffs'() { save(`pooled-extraction-differences-${today()}.xlsx`, report(many.tabs(manyNow(), typed).rest), XLSX); },
    here: choose, 'pick-again': choose, 'sign-in': i => account.signIn(i), 'pick-no'(i) { pick[i] = null; draw(`[data-side="${i}"] [data-act="here"]`); },
    'use-it'(i) { const g = pick[i].got; try { if (g.book) useBook(i, g.title, g.book); else use(i, g.title, g.table, g.on); } catch (e) { pick[i] = null; fail(i, e, '[data-act="here"]'); } },
    other(i) { st.sides[i] = null; how[i] = false; fold[1 - i] = null; reset(); keep(); draw(`[data-side="${i}"] input[type="file"]`); },
    'all-a': () => take('a'), 'all-b': () => take('b'), more() { const n = shown; shown += STEP; draw(null); host.querySelectorAll('[data-unit]')[n]?.querySelector('input')?.focus(); },
    save() { if (sheets()) return save(`pooled-agreed-extraction-${today()}.xlsx`, report([...agreedTabs(), diffTab(), agreeTab(), agree.tab(relOf(), relInfo()), ...(st.sample ? [sampler.tab(st.sample, sources())] : []), ...(articles.on() ? [articles.tab()] : []), ...originals()]), XLSX); save(`pooled-agreed-table-${today()}.json`, tableFile(result()), 'application/json'); }, diffs() { save(`pooled-extraction-differences-${today()}.xlsx`, report([diffTab(), agreeTab(), agree.tab(relOf(), relInfo())]), XLSX); },
    async open() { if (!pooled()) return finish(); const x = await table(); if (!x) return account.signIn(); if (!full(x.read())) return finish(); asking = true; tab = 'end'; draw('[data-act="open-yes"]'); },
    'open-no'() { asking = false; draw('[data-act="open"]'); }, 'open-yes': finish, async 'keep-here'() { save(`pooled-table-${today()}.json`, tableFile((await table()).read()), 'application/json'); },
    'view-all'() { view = 'all'; draw(); }, 'view-diff'() { view = 'diff'; shown = STEP; draw(); }, rows() { const n = rows; rows += ROWS; draw(null); host.querySelectorAll('.cp-wrap tbody tr')[n]?.querySelector('button')?.focus(); },
    next() { const l = units(), i = l.findIndex(u => u.id === sel), u = [...l.slice(i + 1), ...l.slice(0, i)].find(x => !done(x)); if (u) return show1(u); const j = jobs.findIndex(x => x.key === cur), next = [...jobs.slice(j + 1), ...jobs.slice(0, j)].find(x => left(x)); if (next) { goJob(next.key); draw(); show1(units().find(x => !done(x))); } else { sel = null; articles.box.close(); draw('.cp-now button'); } }, shut() { if (articles.box.open) return articles.box.close(); const id = sel; sel = null; away = true; draw(`[data-cell="${CSS.escape(id)}"]`); },
    restart() { const was = st, back = articles.clear(); st = fresh(); seen = [null, null]; fold = [null, null]; pick = [null, null]; see = [null, null]; errors = ['', '']; reset(); keep(); draw('[data-side="0"] input[type="file"]'); toast(t('Comparison cleared'), { label: t('Undo'), here: true, fn: () => { st = was; back(); keep(); draw(); } }); },
  };
  // One difference, opened in the card. Its line or cell is brought into view, and the card must not cover it.
  function show1(u) {
    sel = u.id; tab = 'settle'; away = false; if (view === 'diff') { if (!listed().includes(u)) only = 'all'; while (listed().indexOf(u) >= shown) shown += STEP; } else while (u.line >= rows) rows += ROWS;
    draw('.cp-settle input'); if (articles.box.open) besides(u); const w = $('.cp-wrap'), c = $(`[data-cell="${CSS.escape(u.id)}"]`), card = $('.cp-settle'); if (!c) return; const b = c.getBoundingClientRect();
    if (w) { const a = w.getBoundingClientRect(), side = $('.cp-wrap .cp-first').offsetWidth, rtl = getComputedStyle(w).direction === 'rtl'; if (b.top < a.top + 60 || b.bottom > a.bottom) w.scrollTop += b.top - a.top - a.height / 2; if (b.left < a.left + (rtl ? 0 : side) || b.right > a.right - (rtl ? side : 0)) w.scrollLeft += b.left - a.left - a.width / 2; }
    const d = card.getBoundingClientRect(), m = $('.cp-main').getBoundingClientRect(), z = c.getBoundingClientRect(), beside = d.right <= m.left + 1 || d.left >= m.right - 1, top = beside ? $('.cp-top').getBoundingClientRect().bottom + 8 : 70, end = beside ? innerHeight : d.top - 12;
    if (z.top < top) scrollBy({ top: z.top - top - 60 }); else if (z.bottom > end) scrollBy({ top: z.bottom - end + (beside ? 60 : 0) });
  }
  // The same choice next to the page of the article, in the window that shows it.
  function besides(u) {
    const x = u.type === 'cell' && articles.place(u.study, nameOf(u), [u.a, u.b]); if (!x) return articles.box.close();
    articles.beside(x, unitHTML(u, 'b', `<div class="tools"><button class="btn sm primary" type="button" data-act="next">${T('Next difference')}</button><button class="btn sm" type="button" data-act="next-study">${T('Next study')}</button></div>`)); articles.box.querySelector('.cp-beside input')?.focus();
  }
  function take(k) { for (const u of units()) if (u.is === k && !settled(u, W().choices[u.id])) W().choices[u.id] = { ...W().choices[u.id], pick: k }; keep(); draw('[data-act="open"]:not([disabled])'); }

  // What is drawn again after a press in the parts for each column, and for three people or more.
  const press = e => { if (manyOn()) return many.click(e, manyNow()); return sheets() && jobs.length ? agree.click(e, relOf(), relInfo(), saidFor) : null; };
  function clicked(e) {
    if (articles.click(e)) return; const el = e.target, c = el.closest('[data-cell]'), p = el.closest('[data-panel]'), k = el.closest('[data-tab]'), m = el.closest('[data-checking]');
    if (p) { const was = panel, key = /^\d$/.test(p.dataset.panel) ? Number(p.dataset.panel) : p.dataset.panel || null; panel = key === was ? null : key; return draw(panel === null ? `[data-panel="${was}"]` : `[data-panel="${panel}"]`); }
    if (k) { tab = k.dataset.tab; return draw(`#cp-t-${tab}`); } if (m) { checking = m.dataset.checking; return draw(`[data-checking="${checking}"]`); } if (c) return show1(units().find(u => u.id === c.dataset.cell)); const j = el.closest('[data-job]'); if (j) { goJob(j.dataset.job); away = openMany.away = false; openMany.sel = null; return draw(`[data-job="${CSS.escape(cur)}"]`); }
    const study = el.closest('[data-study]'), go1 = el.closest('[data-go]'), less = el.closest('[data-less]'), sm = el.closest('[data-sample]')?.dataset.sample; if (study) { const l = units().filter(u => u.study === study.dataset.study); return show1(l.find(u => !done(u)) || l[0]); }
    if (go1) { const [key, id] = JSON.parse(go1.dataset.go); if (key !== cur) { goJob(key); draw(); } return show1(units().find(u => u.id === id)); }
    if (less) { st.more.splice(Number(less.dataset.less), 1); st.many = {}; delete st.judge; Object.assign(openMany, { rows: ROWS, sel: null }); keep(); return draw('#cp-plus'); }
    if (sm === 'draw') { const l = sources(), of = $('#cp-of').value, share = Number($('#cp-share').value), was = st.sample; if (was?.of === 'same') for (const x of sampler.values(was, l)) { was.marks[x.key] = null; marked(x); } st.sample = { of, share, ...drawn(l.find(x => x.id === of), share), marks: {} }; sampler.go(0); keep(); return draw('.cp-marks input'); }
    if (sm === 'save') return sampleSave(); if (sm) { sampler.go(Number(sm)); return draw(`[data-sample="${sm}"]`); }
    const to = press(e); if (to) { keep(); return draw(to); } const b = el.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(Number(b.closest('[data-side]')?.dataset.side ?? 0));
  }
  const FOLDS = { '[data-hand]': v => { hand = v; }, '[data-asked]': v => { asked = v; } };
  host.addEventListener('toggle', e => { for (const [k, set] of Object.entries(FOLDS)) if (e.target.matches?.(k)) return set(e.target.open); if (e.target.matches?.('[data-rest]')) all = e.target.open; else if (e.target.matches?.('[data-look]')) { const i = e.target.closest('[data-side]').dataset.side; if (e.target.open !== (see[i] ?? !sheets())) see[i] = e.target.open; } else if (e.target.matches?.('[data-fold]')) { const i = e.target.closest('[data-side]').dataset.side; if (e.target.open !== (fold[i] ?? unfolded())) fold[i] = e.target.open; } else if (e.target.matches?.('[data-how]')) how[e.target.closest('[data-side]').dataset.side] = e.target.open; }, true);
  // Keys only while a choice is in front of you, and never while typing.
  function keyed(e) {
    if (e.target.matches?.('[role="tab"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { const l = tabsOf(), on = (e.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl') ? 1 : -1; e.preventDefault(); tab = e.key === 'Home' ? l[0] : e.key === 'End' ? l.at(-1) : l[(l.indexOf(tab) + on + l.length) % l.length]; return draw(`#cp-t-${tab}`); }
    if (e.key === 'Escape' && panel !== null && e.target.closest?.('.cp-setup,.cp-chips')) { const was = panel; panel = null; return draw(`[data-panel="${was}"]`); }
    if (e.key === 'Enter' && !e.isComposing) articles.enter(e.target); const box = e.target.closest?.('.cp-settle,.cp-beside'); if (!box || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.target.matches('input:not([type="radio"]),textarea,select')) return;
    const mine = box.querySelector('[data-one]'), n = { 1: 0, 2: 1, 3: 2, 4: 3 }[e.key], l = [...box.querySelectorAll('.cp-picks input')], el = n === undefined ? null : mine ? l[n] : l.find(x => x.value === ['a', 'b', 'own', 'none'][n]), next = box.querySelector('[data-act="next"],[data-step="next"]');
    if (el) { e.preventDefault(); el.click(); if (el.value !== 'own') el.focus(); } else if (/^n$/i.test(e.key) || (e.key === 'Enter' && e.target.matches('input'))) { e.preventDefault(); next?.click(); } else if (e.key === 'Escape' && box.matches('.cp-settle')) { e.preventDefault(); box.querySelector('[data-act="shut"],[data-step="shut"]')?.click(); }
  }
  function typing(e) {
    if (articles.input(e.target)) return;
    const el = e.target, box = el.closest('[data-unit]'), side = el.closest('[data-side]');
    if (box) { const c = W().choices[box.dataset.unit] ??= {}; if (el.matches('[data-own]')) c.v = el.value; else if (el.matches('[data-why]')) c.why = el.value; else return; keep(); paint(box); } else if (el.matches('[data-title]')) { st.sides[side.dataset.side].title = el.value; keep(); } else if (el.matches('[data-paste]')) paste[side.dataset.side] = el.value;
    else if (el.dataset.ai && el.type === 'text') { st.sides[side.dataset.side].ai[el.dataset.ai] = el.value; keep(); } else if (el.dataset.right) { st.sample.marks[el.dataset.right].v = el.value; marked(sources().flatMap(x => x.values).find(x => x.key === el.dataset.right)); keep(); }
    else if (['v', 'why'].includes(el.dataset.many)) lots(el);
  }
  // A choice in one difference of three people or more: only its cell and the count change.
  function lots(el) { const c = manyNow(), x = many.change(el, c); if (!x) return false; keep(); if (x === 'draw') draw(); else { const b = $(`[data-mine="${CSS.escape(x.id)}"]`); if (b) b.outerHTML = x.html; $('.cp-done').textContent = many.doneText(c); for (const b of host.querySelectorAll('.cp-end :is([data-act="open"],[data-act="many-save"])')) b.disabled = !many.ready(c); again(c); } return true; }
  async function changed(e) {
    if (articles.change(e.target)) return; const el = e.target, d = el.dataset, box = el.closest('[data-unit]'), i = Number(el.closest('[data-side]')?.dataset.side ?? 0);
    if (box && el.type === 'radio') { held = box.dataset.unit; (W().choices[box.dataset.unit] ??= {}).pick = el.value; keep(); paint(box); if (el.value === 'own') box.querySelector('[data-own]').focus(); } else if (box && 'kind' in d) { (W().choices[box.dataset.unit] ??= {}).kind = el.value; keep(); }
    else if (d.ask) { const links = d.more && d.more !== '1' ? manyNow().jobs.find(j => j.key === cur).w.links : null, l = links ? links[d.more] ??= {} : W().links; if (el.value) l[d.ask] = el.value; else delete l[d.ask]; el.focus(); keep(); draw(); } else if (el.matches('[data-title]')) draw(document.activeElement === el ? undefined : at());
    else if (el.id === 'cp-plus') { if (el.files[0]) await openMore(el.files[0]); } else if (el.type === 'file' && el.files[0]) await openFile(i, el.files[0]);
    else if (el.matches('[data-part],[data-all]')) tick(i, el);
    else if (d.mate) { if (el.value) st.same[d.mate] = el.value.replace(/^=/, ''); else delete st.same[d.mate]; keep(); draw(); }
    else if (el.matches('[data-sheet]')) { seen[i] = el.value; draw(); }
    else if (el.matches('[data-body],[data-who]')) { const s = shownOf(i), n = Math.min(s.rows.length, Math.max(2, Math.round(Number(el.value)) || 2)); reread(i, s, el.matches('[data-body]') ? { body: n - 1 } : { who: Number(el.value) }, `#${el.id}`); }
    else if (d.tbl) await look(i, d.tbl);
    else if (d.rule) { if (el.checked) st.rules[d.rule] = true; else delete st.rules[d.rule]; keep(); draw(); }
    else if (d.tells) { W().links[TELLS_BY] = JSON.stringify([...host.querySelectorAll('[data-tells]:checked')].map(x => Number(x.dataset.tells))); keep(); draw(); }
    else if ('hide' in d) { st.hide = el.checked; keep(); draw(); } else if ('only' in d) { only = el.value; held = null; shown = STEP; draw(); } else if ('order' in d) { order = el.value; shown = STEP; draw(); }
    else if (d.ai === 'on') { (st.sides[i].ai ??= {}).on = el.checked; keep(); draw(); } else if (d.ai) draw();
    else if (d.at) { st.more[d.at].at = el.value; st.many = {}; keep(); draw(); } else if ('judge' in d) { if (el.value) st.judge = Number(el.value); else delete st.judge; keep(); draw(); }
    else if (d.mark) { const m = st.sample.marks[d.mark] ??= {}, x = sources().flatMap(x => x.values).find(x => x.key === d.mark); m.is = el.value; marked(x); keep(); draw(); if (m.is === 'bad') $(`[data-right="${CSS.escape(d.mark)}"]`)?.focus(); } else if (d.right) draw();
    else if (d.many && !['v', 'why'].includes(d.many)) lots(el); else if (d.type || d.weights || d.off) { if (manyOn()) lots(el); else if (agree.change(el, relOf(), relInfo(), saidFor)) { keep(); draw(); } }
  }
  // The window of the article is not inside this page's part of the document, so it hears the same things there.
  // The article may stand inside the page: then its own listener has the event already.
  for (const el of [host, articles.box]) for (const [k, f] of [['click', clicked], ['keydown', keyed], ['input', typing], ['change', changed]]) el.addEventListener(k, e => { if (el !== host || !articles.box.contains(e.target)) f(e); });
  articles.box.addEventListener('close', () => { if (sel && tab === 'settle' && host.offsetParent) draw('.cp-settle input'); });

  const over = (e, on) => { const d = e.target.closest?.('.cp-drop'); host.querySelectorAll('.cp-drop').forEach(x => x.classList.toggle('on', on && x === d)); return d; };
  host.addEventListener('dragover', e => { if (over(e, true)) e.preventDefault(); }); host.addEventListener('dragleave', e => over(e, false));
  host.addEventListener('drop', e => { const d = over(e, false), f = e.dataTransfer?.files[0]; if (!d) return; e.preventDefault(); if (f && d.matches('[data-articles]')) articles.add(e.dataTransfer.files); else if (f) openFile(Number(d.closest('[data-side]').dataset.side), f); });

  async function show() { draw(); }
  return { show, redraw: () => draw(), example, choose(i) { if (!st.sides[i]) choose(i); } };
}
