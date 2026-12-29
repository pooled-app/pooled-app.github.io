// The Statistics page. On the left the person's own table (stats-sheet.js, stats-column.js) or one test's choices, on the right its result;
// on a phone one of the three at a time. Until there is a table, every test shows a published example.
// The numbers come from stats.js, the words from stats-text.js. The table stays in this browser's memory: it is not saved and not sent.
import { readData, canGroup, pair, TESTS, SETS, testOf, dataCSV, COLOURS, kindsOf, build, isBlank } from './stats.js';
import { example, source } from './stats-examples.js';
import { words } from './stats-text.js';
import { readFile, WHY } from './xlsx.js';
import { initSheet, empty, fromRows, promote, carry, dropColumns, SIGN, KINDS } from './stats-sheet.js';
import { initColumn } from './stats-column.js';
import { readNumber } from './convert-page.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LEAD = {
  t2: 'Compares the mean of two separate groups, such as a treated group and a control group.',
  mw: 'Compares two separate groups by the order of their values. Use it for scores, or for a few people whose values are not normal.',
  anova: 'Compares the means of three or more separate groups, then every two groups with each other.',
  kw: 'Compares three or more separate groups by the order of their values. Use it for scores, or for values that are not normal.',
  chi: 'Compares percentages between groups, such as how many people recovered in each.',
  fisher: 'Compares percentages between groups when some counts are small.',
  tpair: 'Compares two measurements of the same people, such as before and after a treatment.',
  wilcox: 'Compares two measurements of the same people by ranks. Use it for scores, or for changes that are not normal.',
  mcnemar: 'Compares a yes or no answer that the same people gave twice.',
  corr: 'Shows whether two measurements rise and fall together.',
  t1: 'Compares the mean of one group with a value you already know, such as a normal value.',
  desc: 'Sums up each column, and shows whether its values are normally distributed.',
  table1: 'The table that opens most papers: who was in the study, for each group.',
};
const LABEL = {
  t2: ['Outcome (numbers)', 'Groups'], chi: ['Outcome (answers)', 'Groups'], tpair: ['First measurement', 'Second measurement'], corr: ['First measurement', 'Second measurement'], t1: ['Outcome (numbers)'],
};
const KIND = {
  box: 'Box plot with every person', violin: 'Violin plot', means: 'Means with 95% CI', qq: 'Q-Q plot (is it normal?)', dodge: 'Bars side by side', stack: 'Stacked bars', lines: 'A line for each person', pbox: 'Box plot with every person',
  dhist: 'Histogram of the changes', dqq: 'Q-Q plot of the changes', twice: 'Bars', fit: 'Points with a line', points: 'Points', hist: 'Histogram', qq1: 'Q-Q plot (is it normal?)', box1: 'Box plot with every person',
};
const PAINT = { colour: 'Colours', one: 'One colour', grey: 'Greys', black: 'Black only' };
const SIZES = { normal: ['Medium', 6, 4.5], wide: ['Wide', 8, 4.5], small: ['One journal column', 3.6, 3.4], square: ['Square', 5, 5] };

// The example of each test: the published table and its columns, by place, and the numbers a paper would give.
const EG = {
  t2: ['birth', { y: 1, g: 0 }], mw: ['birth', { y: 5, g: 2 }], anova: ['birth', { y: 1, g: 3 }], kw: ['birth', { y: 5, g: 3 }], chi: ['birth', { y: 2, g: 0 }], fisher: ['birth', { y: 2, g: 6 }], tpair: ['weight', { before: 1, after: 2 }], wilcox: ['weight', { before: 1, after: 2 }],
  corr: ['birth', { x: 5, y: 1 }], t1: ['birth', { y: 1 }], desc: ['birth', { vars: [1, 4, 3], by: 0 }], table1: ['birth', { vars: [4, 5, 3, 6], by: 0 }], mcnemar: ['approval', {}],
};
const paperEG = t => ({
  t2: { rows: [[t('Smoker'), 2771.9, 659.6, 74], [t('Non-smoker'), 3055.7, 752.7, 115]] },
  anova: { rows: [[t('White'), 3102.7, 727.9, 96], [t('Black'), 2719.7, 638.7, 26], [t('Other'), 2805.3, 722.2, 67]] },
  chi: { rows: [t('Smoker'), t('Non-smoker')], cols: [t('Low weight'), t('Normal weight')], cells: [[30, 44], [29, 86]] },
  fisher: { rows: [t('High blood pressure'), t('Normal blood pressure')], cols: [t('Low weight'), t('Normal weight')], cells: [[7, 5], [52, 125]] },
  tpair: { mean: 2.76, sd: 7.98, n: 72 }, t1: { mean: 2944.6, sd: 729.2, n: 189 },
  mcnemar: { names: [t('First survey'), t('Second survey')], cols: [t('Approve'), t('Disapprove')], cells: [[794, 150], [86, 570]] },
});
const typed = x => JSON.parse(JSON.stringify(x), (_, v) => (typeof v === 'number' ? String(v) : v));   // as in the boxes
const emptied = x => JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'number' ? '' : v));

export function initStats({ host, t, lang, icon, save, copy, toast, run, packages, svg, mount, download, engine, highlight, allow, paidMark }) {
  const $ = s => host.querySelector(s), T = (s, v) => esc(t(s, v)), today = { birth: null, weight: null };
  const egg = id => (today[id] ??= readData(example(id, t)));
  const st = { id: 't2', own: null, mode: {}, opts: {}, pick: {}, paper: {}, look: { colours: 'colour', size: 'normal', title: '', x: '', y: '', result: true }, kind: {}, at: 0, why: '', busy: false, mine: new Set(), left: 'data', view: 'data', sample: null, max: '' };
  // mine: the tests whose numbers for a paper are the person's own. left, view: what the left side shows, and what a phone shows. sample: the example's table while it stands on the sheet, untouched.
  let last = null, turn = 0, drawn = null, plotTurn = 0, sheet = null, column = null;   // last: the result on the page, with what it was made from

  const mode = () => (testOf(st.id).paper && (st.mode[st.id] ?? (st.id === 'mcnemar' && !st.own ? 'paper' : 'data'))) === 'paper' ? 'paper' : 'data';
  const cols = () => (st.own ? st.own.cols : EG[st.id][0] === 'approval' ? [] : egg(EG[st.id][0]).cols);
  const isExample = () => (mode() === 'paper' ? !st.mine.has(st.id) : !st.own);
  const paper = () => (st.paper[st.id] ??= typed(paperEG(t)[st.id]));
  const touch = () => { if (st.id === 't1') (st.opts.t1 ??= {}).mu ??= options().mu; st.mine.add(st.id); };
  const fits = (kind, c) => (kind === 'num' ? c.type === 'number' : kind === 'rank' ? c.type === 'number' || c.ranks : kind === 'any' ? c.type !== 'id' && c.levels.length > 0 : canGroup(c));

  // Columns are remembered by name, so that taking one out or reading another sheet keeps the choices that still make sense.
  function picks() {
    const c = cols(), T0 = testOf(st.id), names = st.pick[st.id] ??= {}; if (!c.length) return {};
    if (!st.own) return EG[st.id][1];
    const taken = new Set(), place = n => { const i = c.findIndex(x => x.name === n); return i < 0 ? undefined : i; }, out = {};
    // The same thing measured twice: two columns that share their first word (Pain before, Pain after), and for answers also the same two answers.
    const alike = (a, b, kind) => { const w = x => x.name.toLowerCase().match(/^\p{L}+/u)?.[0]; return w(a) && w(a) === w(b) && (kind !== 'grp' || a.levels.join('\n') === b.levels.join('\n')); };
    const counter = x => x.type === 'number' && x.nums.length > 2 && x.nums.every((v, i) => v !== null && (i === 0 || v === x.nums[i - 1] + 1));   // 1, 2, 3…: a number for each person
    for (const [k, kind] of Object.entries(T0.needs)) {
      if (kind === 'any') continue; const real = kind.replace('?', ''), was = place(names[k]);
      if (was !== undefined && fits(real, c[was])) { out[k] = was; taken.add(was); continue; }
      if (kind.endsWith('?') && k in names) continue;
      const free = c.map((x, i) => i).filter(i => fits(real, c[i]) && !taken.has(i) && !c[i].personal && !counter(c[i])), best = 'before' in T0.needs ? free.find(i => (k === 'before' ? free : [out.before]).some(j => j !== undefined && (k === 'before' ? j > i : j < i) && alike(c[i], c[j], real))) : (T0.two && real === 'grp' ? free.find(i => c[i].levels.length === 2) : undefined) ?? free.find(i => real !== 'grp' || c[i].type === 'group') ?? free[0];
      if (best !== undefined) { out[k] = best; taken.add(best); }
    }
    if ('vars' in T0.needs) out.vars = names.vars ? names.vars.map(place).filter(i => i !== undefined && fits('any', c[i])) : c.map((x, i) => i).filter(i => fits('any', c[i]) && i !== out.by && !c[i].personal && !counter(c[i]) && (c[i].type === 'number' || canGroup(c[i]))).slice(0, 12);
    return out;
  }
  function options(p = picks()) {
    const o = { mu: st.id === 't1' && isExample() ? '3000' : '', ...st.opts[st.id] }, c = cols(), levels = ({ levels: l, ordered }) => (l.includes(o.first) && l.includes(o.second) && o.first !== o.second ? {} : (([a, b]) => ({ first: a, second: b }))(ordered ? [l[1], l[0]] : pair(l)));   // in an order of the person's own, the first is the control
    if (mode() === 'data' && ['t2', 'mw', 'chi', 'fisher'].includes(st.id) && p.g !== undefined) Object.assign(o, levels(c[p.g]));
    const yes = st.id === 'mcnemar' ? (p.before === undefined ? [] : c[p.before].levels) : ['chi', 'fisher'].includes(st.id) && p.y !== undefined ? c[p.y].levels : []; if (yes.length && !yes.includes(o.event)) o.event = pair(yes)[0];
    return o;
  }

  // ---- around the sheet
  const act = (name, label, cls = '') => `<button class="btn sm ${cls}" type="button" data-act="${name}">${T(label)}</button>`, ic = (name, label, path, off = '') => `<button class="ic" type="button" data-act="${name}" aria-label="${T(label)}" title="${T(label)}"${off}><svg viewBox="0 0 16 16" aria-hidden="true">${path}</svg></button>`;
  const fileButton = (label, cls = '') => `<label class="btn sm file ${cls}">${T(label)}<input type="file" accept=".xlsx,.csv,.tsv,.txt" data-file></label>`;
  function topHTML() {
    const s = sheet.table, own = st.own, why = `<p class="cv-err" role="alert">${esc(st.why)}</p>`, undo = ic('undo', 'Undo', '<path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 4 0 010 8H7"/>', sheet.undoable ? '' : ' disabled') + ic('redo', 'Redo', '<path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a4 4 0 000 8H9"/>', sheet.redoable ? '' : ' disabled');
    if (!own) return `<p class="hint">${st.sample ? `${T('This is an example.')} ${esc(source(EG[st.id][0], t))}` : T('One row for each person, one column for each thing you measured. Type here, paste from Excel, or drop a file.')}</p>
      <div class="tools ws-chips">${act('paste', 'Paste from Excel', 'primary')}${fileButton('Open an Excel or CSV file')}${st.sample ? act('blank', 'Empty table') : `${act('sample', 'Try an example (189 births)')}${act('paper', 'Use numbers from a paper')}`}${sheet.undoable || sheet.redoable ? undo : ''}</div>${why}`;
    const book = s.src?.book || [], sheets = book.length > 1 ? `<label class="ws-sheet"><span>${T('Sheet')}</span><select data-sheet>${book.map((b, i) => `<option value="${i}"${i === s.src.at ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>` : '';
    const risky = own.cols.filter(c => c.auto && (c.personal || c.type === 'id')), bad = own.cols.filter(c => c.bad.length);
    const who = risky.length ? `<p class="cv-note warn">${risky.length === 1 ? T('“{name}” may show who a person is. No test needs it.', { name: risky[0].name }) : T('{n} columns may show who a person is, and no test needs them: {list}', { n: risky.length, list: risky.slice(0, 6).map(c => c.name).join(', ') + (risky.length > 6 ? '…' : '') })} <button class="linkish" type="button" data-act="risky">${T(risky.length === 1 ? 'Remove this column' : 'Remove these columns')}</button></p>` : '';
    return `<div class="tools ws-tools">${undo}${ic('out', 'Leave the chosen rows out, or use them again', '<circle cx="8" cy="8" r="6"/><path d="M4 12l8-8"/>')}<label class="chk"><input type="checkbox" data-head${s.named ? ' checked' : ''}> ${T('First row is column names')}</label>${sheets}<span class="ws-gap"></span>${act('paste', 'Paste')}${fileButton('Open a file')}</div>${why}${who}${bad.slice(0, 3).map(x => `<p class="cv-note warn">${T('“{name}” has values that are not numbers. They count as missing: {list}', { name: x.name, list: x.bad.slice(0, 5).join(', ') + (x.bad.length > 5 ? '…' : '') })}</p>`).join('')}`;
  }
  const footHTML = () => `<p class="sta-name">${st.own ? `${st.own.name ? `<b><bdi>${esc(st.own.name)}</bdi></b> · ` : ''}${T('{n} rows, {k} columns', { n: st.own.n, k: st.own.cols.length })}${st.own.out ? ` · ${T('Rows you left out: {n}', { n: st.own.out })}` : ''}<br>` : ''}<small>${T('Your data stays in this browser, and is gone when you close or reload the page.')}${st.own ? ` <button class="linkish" type="button" data-act="clear">${T('Remove it now')}</button>` : ''}</small></p><button class="btn sm${st.own ? ' primary' : ''}" type="button" data-left="test">${T('Choose a test')}</button>`;

  // ---- the test's card
  const choose = (label, attrs, list, now, none) => `<div class="f cv-f"><label><span>${T(label)}</span><select ${attrs}>${none === undefined ? '' : `<option value="">${esc(none)}</option>`}${list.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`;
  function formHTML() {
    const id = st.id, X = testOf(id), m = mode(), p = picks(), o = options(p), c = cols(); let form = '';
    if (m === 'data') {
      const col = (k, label) => { const kind = X.needs[k].replace('?', ''), l = c.map((x, i) => [i, x.name]).filter(([i]) => fits(kind, c[i])), free = X.needs[k].endsWith('?'); return choose(label, `data-pick="${k}"${st.own ? '' : ' disabled'}`, l, p[k] ?? '', free ? t('No groups, everyone together') : p[k] === undefined ? t('Choose a column') : undefined); };
      const lvl = k => (p[k] === undefined ? [] : c[p[k]].levels.map(l => [l, l]));
      if (id === 'mcnemar' && !st.own) form = `<p class="cv-note">${T('Open your data to compare two of its columns, or use the example under “Numbers from a paper”.')}</p>`;
      else if ('vars' in X.needs) {
        const med = new Set(o.median || []);
        form = `<div class="cv-row">${col('by', 'Show separately for the groups of')}</div><fieldset class="cv-set"><legend>${T(id === 'table1' ? 'Rows of the table' : 'Columns to describe')}</legend><div class="sta-vars">${c.map((x, i) => (fits('any', x) && i !== p.by ? `<div class="sta-var"><label class="chk"><input type="checkbox" data-var="${i}"${p.vars.includes(i) ? ' checked' : ''}${st.own ? '' : ' disabled'}> <i class="sh-k" data-k="${x.type}" title="${T(KINDS[x.type])}">${SIGN[x.type]}</i> <bdi>${esc(x.name)}</bdi></label>${id === 'table1' && x.type === 'number' && p.vars.includes(i) ? `<select data-median="${esc(x.name)}" aria-label="${T('How to show “{name}”', { name: x.name })}"><option value="">${T('mean (SD)')}</option><option value="1"${med.has(x.name) ? ' selected' : ''}>${T('median (Q1 to Q3)')}</option></select>` : ''}</div>` : '')).join('')}</div></fieldset>
          ${id === 'table1' && p.by !== undefined ? `<label class="chk"><input type="checkbox" data-opt="tests"${o.tests ? ' checked' : ''}> ${T('Add p values')}</label><p class="hint">${T('Leave them out for a randomised trial: chance is the only thing that can make its groups differ, so the CONSORT guideline advises against these p values.')}</p>` : ''}`;
      } else {
        const [a, b] = LABEL[id] || LABEL[{ mw: 't2', anova: 't2', kw: 't2', fisher: 'chi', wilcox: 'tpair', mcnemar: 'tpair' }[id]], keys = ['tpair', 'wilcox', 'mcnemar'].includes(id) ? ['before', 'after'] : id === 'corr' ? ['x', 'y'] : ['y', 'g'];
        form = `<div class="cv-row">${keys.filter(k => k in X.needs).map((k, i) => col(k, [a, b][i])).join('')}</div>`;
        const lack = st.own && Object.values(X.needs).find(kind => !c.some(x => fits(kind, x))); if (lack) form += `<p class="cv-note warn">${T(lack === 'grp' ? 'No column of your table holds groups. If one does, press its name on the data sheet and choose Nominal or Ordinal.' : 'No column of your table holds numbers. If one does, press its name on the data sheet and choose Continuous.')}</p>`;
        const more = [], g = lvl('g');
        if (X.two && g.length) more.push(choose('Compare this group', 'data-opt="first"', g, o.first), choose('with (the control group)', 'data-opt="second"', g, o.second));
        if (['chi', 'fisher'].includes(id) && g.length === 2) more.push(choose('Control group', 'data-opt="second"', g, o.second));
        const said = id === 'mcnemar' ? lvl('before') : lvl('y'); if ((id === 'mcnemar' || (['chi', 'fisher'].includes(id) && g.length === 2)) && said.length === 2) more.push(choose('Answer to report', 'data-opt="event"', said, o.event));
        if (more.length) form += `<div class="cv-row">${more.join('')}</div>`;
      }
    } else form = paperHTML(paper());
    if (id === 't1') form += `<div class="cv-row"><div class="f cv-f"><label><span>${T('Compare the mean with')}</span><input type="text" data-opt="mu" inputmode="decimal" dir="ltr" value="${esc(o.mu)}"></label></div></div>`;
    if (id === 'corr') form += `<div class="cv-row">${choose('Show first', 'data-opt="how"', [['pearson', 'Pearson’s r'], ['spearman', 'Spearman’s ρ'], ['kendall', 'Kendall’s τ']].map(([k, n]) => [k, t(n)]), o.how || 'pearson')}</div>`;
    if (['t2', 'anova'].includes(id)) form += `<label class="chk"><input type="checkbox" data-opt="equal"${o.equal ? ' checked' : ''}> ${T('Take the spread as equal in all groups (the classic version)')}</label>`;
    const eg = isExample() ? `<p class="cv-note">${m === 'data' && st.own ? '' : `${T('This is an example.')} ${esc(source(EG[id][0], t))}`}</p>` : '';
    return `<div class="card-h"><div><h2 id="sta-h">${T(X.name)}</h2><button class="linkish" type="button" data-act="tests">${T('Choose another test')}</button></div>${X.paper ? `<div class="seg" role="group" aria-label="${T('What do you have?')}"><button type="button" data-mode="data" aria-pressed="${m === 'data'}">${T('A table of people')}</button><button type="button" data-mode="paper" aria-pressed="${m === 'paper'}">${T('Numbers from a paper')}</button></div>` : ''}</div>
      <p class="hint">${T(LEAD[id])}</p>${eg}<div class="sta-form">${form}</div>
      <div class="run-row"><button class="btn primary" type="button" data-act="run"${isExample() ? '' : paidMark('stats')}>${T(id === 'table1' ? 'Make the table' : id === 'desc' ? 'Describe the data' : 'Run the test')}</button><p class="cv-err" role="alert" id="sta-stop"></p></div>`;
  }

  // The boxes for a paper's numbers. data-n: where the number goes in the kept object.
  function paperHTML(v) {
    const id = st.id, box = (path, val, label, kind = 'num') => `<input type="text" data-n="${path}" value="${esc(val)}" aria-label="${esc(label)}"${kind === 'num' ? ' inputmode="decimal" dir="ltr"' : ''}>`, kindOf = testOf(id).paper, wipe = `<button class="btn sm quiet" type="button" data-act="wipe">${T('Empty the boxes')}</button>`, back = isExample() ? '' : `<button class="btn sm quiet" type="button" data-act="example">${T('Example')}</button>`;
    const gone = (what, i, on, name) => (on ? `<button class="btn sm quiet" type="button" data-less="${what}" data-i="${i}" aria-label="${T('Remove “{name}”', { name })}">×</button>` : '');
    if (kindOf === 'means') return `<div class="table-wrap"><table class="grid sta-grid"><thead><tr><th scope="col">${T('Group')}</th><th scope="col">${T('Mean')}</th><th scope="col">${T('SD')}</th><th scope="col">N</th>${v.rows.length > 2 ? '<td></td>' : ''}</tr></thead><tbody>${v.rows.map((r, i) => `<tr><td class="t">${box(`rows.${i}.0`, r[0], t('Name of group {n}', { n: i + 1 }), 'text')}</td>${[['Mean', 1], ['SD', 2], ['N', 3]].map(([n, j]) => `<td>${box(`rows.${i}.${j}`, r[j], `${r[0]}: ${n === 'N' ? 'N' : t(n)}`)}</td>`).join('')}${v.rows.length > 2 ? `<td class="x">${gone('row', i, true, r[0])}</td>` : ''}</tr>`).join('')}</tbody></table></div><div class="row-tools">${id === 'anova' && v.rows.length < 10 ? `<button class="btn sm" type="button" data-act="row">${T('Add a group')}</button>` : ''}${back}${wipe}</div>`;
    if (kindOf === 'counts' || kindOf === 'twice') {
      const twice = kindOf === 'twice', rows = twice ? v.cols : v.rows, side = i => (twice ? `<th scope="row">${esc(rows[i])}</th>` : `<td class="t">${box(`rows.${i}`, rows[i], t('Name of group {n}', { n: i + 1 }), 'text')}</td>`);
      const grid = `<div class="table-wrap"><table class="grid sta-grid"><thead><tr><th scope="col">${twice ? `<bdi>${esc(v.names[0])}</bdi> ↓ · <bdi>${esc(v.names[1])}</bdi>` : T('Group')}</th>${v.cols.map((c, j) => (twice ? `<th scope="col">${esc(c)}</th>` : `<td class="t">${box(`cols.${j}`, c, t('Name of answer {n}', { n: j + 1 }), 'text')}${gone('col', j, v.cols.length > 2, c)}</td>`)).join('')}${!twice && rows.length > 2 ? '<td></td>' : ''}</tr></thead><tbody>${rows.map((r, i) => `<tr>${side(i)}${v.cols.map((c, j) => `<td>${box(`cells.${i}.${j}`, v.cells[i][j], `${r}, ${c}`)}</td>`).join('')}${!twice && rows.length > 2 ? `<td class="x">${gone('row', i, true, r)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
      const names = twice ? `<div class="cv-row">${[['names.0', v.names[0], 'First time'], ['names.1', v.names[1], 'Second time'], ['cols.0', v.cols[0], 'Answer to report'], ['cols.1', v.cols[1], 'The other answer']].map(([p, x, l]) => `<div class="f cv-f"><label><span>${T(l)}</span>${box(p, x, t(l), 'text')}</label></div>`).join('')}</div>` : '';
      return `${names}<p class="hint">${T('Type how many people are in each cell, not percentages.')}</p>${grid}<div class="row-tools">${twice ? '' : `${rows.length < 8 ? `<button class="btn sm" type="button" data-act="row">${T('Add a group')}</button>` : ''}${v.cols.length < 6 ? `<button class="btn sm" type="button" data-act="col">${T('Add an answer')}</button>` : ''}`}${back}${wipe}</div>`;
    }
    const change = kindOf === 'change';
    return `<div class="cv-row">${[['mean', change ? 'Mean change' : 'Mean'], ['sd', change ? 'SD of the change' : 'SD'], ['n', 'N']].map(([k, l]) => `<div class="f cv-f"><label><span>${l === 'N' ? l : T(l)}</span>${box(k, v[k], l === 'N' ? l : t(l))}</label></div>`).join('')}</div>${change ? `<p class="hint">${T('The paper gives only the SDs before and after?')} <a href="#convert/calc/change">${T('Work out the SD of the change')}</a></p>` : ''}<div class="row-tools">${back}${wipe}</div>`;
  }
  // What was typed, as numbers. → { nums } or { stop }
  function paperNumbers() {
    const v = paper(), kind = testOf(st.id).paper; let wrong = null;
    const n = (x, whole) => { const r = readNumber(x, whole); if (typeof r === 'number' && !Number.isNaN(r)) return r; if (r !== null) wrong ??= [r === 'ambiguous' ? '“{x}” is not clear. Write it without the comma, or with a point: 1234 or 1.234.' : '“{x}” is not a number.', { x }]; return null; }, name = (s, i) => s.trim() || t('Group {n}', { n: i + 1 });
    const nums = kind === 'means' ? { rows: v.rows.map(([a, m, s, k], i) => ({ name: name(a, i), mean: n(m), sd: n(s), n: n(k, true) })) } : kind === 'counts' ? { rows: v.rows.map(name), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : kind === 'twice' ? { names: v.names.map((x, i) => x.trim() || t(['First', 'Second'][i])), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : { mean: n(v.mean), sd: n(v.sd), n: n(v.n, true) };
    return wrong ? { stop: wrong } : { nums };
  }

  // ---- running
  function input() {
    const p = picks(), o = options(p), opts = { ...o, mu: null };
    if (st.id === 't1') { const x = readNumber(o.mu); if (Number.isNaN(x) || x === 'ambiguous') return { stop: ['“{x}” is not a number.', { x: o.mu }] }; opts.mu = x; }
    if (mode() === 'paper') { const r = paperNumbers(); return r.stop ? r : { nums: r.nums, opts }; }
    return { cols: cols(), pick: p, opts };
  }
  async function go(asked) {
    const id = st.id, own = !isExample(); if (asked && own && !allow('stats')) return;
    const inp = input(), b = inp.stop ? inp : build(id, inp), say = $('#sta-stop'); say.textContent = b.stop ? t(...b.stop) : ''; if (b.stop) { if (asked) show_('test'); else { last = null; paintOut(); } return; }
    const my = ++turn, c = inp.cols, p = inp.pick, left = own && c ? st.own.out : 0; st.busy = true; if (last?.id !== id || last.error !== undefined || last.example === own) last = drawn = null; paintOut(); if (asked) { show_('out'); if (!last) $('.ws-out').scrollTop = 0; }
    let r; try { r = await run(b.code); } catch (e) { r = { ok: false, error: e?.message }; }
    if (my !== turn) return; st.busy = false;
    if (!r.ok) { last = { id, error: r.error }; drawn = null; paintOut(); return; }
    const names = c ? (id === 'corr' ? { x: c[p.x].name, y: c[p.y].name } : { y: c[p.y]?.name, g: c[p.g]?.name }) : {};
    last = { id, r: r.value, b, inp, names, left, example: !own, key: key(), kinds: kindsOf(id, !inp.nums) }; if (id === 'desc' && !b.facts.vars.some(v => v.kind !== 'count')) last.kinds = [];
    paintOut(); draw(); if (st.view !== 'out') $('.ws-tab[data-see="out"]').classList.add('new');
  }
  const key = () => JSON.stringify([st.id, mode(), mode() === 'paper' ? paper() : [picks(), st.own?.stamp], options()]);
  const stale = () => { const s = $('#sta-old'); if (s) s.hidden = !last || last.key === key(); };

  // ---- the result
  const iso = s => (lang() === 'ar' ? `\u2066${s.replace(/ /g, '\u00a0')}\u2069` : s), bare = s => String(s).replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' ');
  const said = () => { const w = words(last.id, last.r, last.b.facts, last.inp.opts, { t, iso, rtl: lang() === 'ar', names: last.names }); return last.left ? { ...w, checks: [...w.checks, { is: 'info', text: t('Rows you left out: {n}', { n: last.left }) }] } : w; };
  const tableHTML = x => `<h3 class="h3 sub-h">${esc(x.title)}</h3><div class="scroll"><table class="data${x.wide ? ' sta-wide' : ''}"><thead><tr>${x.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => (j ? `<td>${esc(v)}</td>` : `<th scope="row"><bdi>${esc(v)}</bdi></th>`)).join('')}</tr>`).join('')}</tbody></table></div>${x.foot ? `<p class="hint">${esc(x.foot)}</p>` : ''}`;
  function outHTML() {
    if (st.busy && !last) return `<p class="cv-wait">${T(engine().phase === 'ready' ? 'Working in R…' : 'Working in R… The first time takes up to a minute.')}</p>`;
    if (!last) return `<ol class="ws-start"><li><b>${T('Your table')}</b>${T('Type it, paste it from Excel, or open a file.')}</li><li><b>${T('Your question')}</b>${T('Choose a test, and the columns it should use.')}</li><li><b>${T('Your answer')}</b>${T('The result, a plot and a text for your article appear here.')}</li></ol>${st.own ? `<div class="tools">${act('run', 'Run the test', 'primary')}</div>` : ''}`;
    if (last.error !== undefined) return `<div class="err-box" role="alert"><b>${T('R could not finish this test.')}</b>${esc(last.error || '')}</div>`;
    const w = said(), id = last.id, bar = w.big ? `<div class="key"><div><p class="lbl">${esc(w.label)}</p><p class="big" dir="ltr">${esc(w.big)}${w.unit ? `<small dir="auto">${esc(w.unit)}</small>` : ''}</p><p class="ci">${esc(w.ci)}</p><p class="p" dir="ltr">${esc(w.note)}</p></div><p class="read">${esc(w.read.join(' '))}</p></div>` : '';
    const k = last.kinds, L = st.look, kind = k.includes(st.kind[id]) ? st.kind[id] : k[0], free = last.example ? '' : paidMark('stats');
    const checks = w.checks.length ? `<h3 class="h3 sub-h">${T('Checks')}</h3><ul class="checks">${w.checks.map(c => `<li class="${c.is}">${icon[c.is]}<span>${esc(c.text)}${c.go ? ` <button class="linkish" type="button" data-go="${c.go}">${T('Open {name}', { name: t(testOf(c.go).name) })}</button>` : ''}</span></li>`).join('')}</ul>` : '';
    const nums = last.b.facts.vars?.map((v, i) => [i, v.name, v.kind]).filter(v => v[2] !== 'count') || [], at = nums.some(v => v[0] === st.at) ? st.at : nums[0]?.[0];
    const plot = k.length ? `<div class="sta-plot"><h3 class="h3 sub-h">${T('Plot')}</h3><figure class="plate result-plate"><div class="plot-host" id="sta-fig"><p class="ph">${T('Drawing the plot…')}</p></div></figure>
      <div class="tools sta-files">${['png', 'svg', 'pdf', 'tiff'].map(f => `<button class="btn sm" type="button" data-fig="${f}"${free}>${f.toUpperCase()}</button>`).join('')}</div>
      <details class="cv-why" id="sta-look"${st.open ? ' open' : ''}><summary>${T('Change the plot')}</summary><div class="cv-row">${id === 'desc' && nums.length > 1 ? choose('Column', 'data-at', nums, at) : ''}${k.length > 1 ? choose('Kind of plot', 'data-kind', k.map(x => [x, t(KIND[x])]), kind) : ''}${choose('Colours', 'data-look="colours"', Object.keys(COLOURS).map(x => [x, t(PAINT[x])]), L.colours)}${choose('Size', 'data-look="size"', Object.entries(SIZES).map(([x, s]) => [x, t(s[0])]), L.size)}</div>
      <div class="cv-row">${[['title', 'Title'], ['x', 'Name of the horizontal axis'], ['y', 'Name of the vertical axis']].map(([x, l]) => `<div class="f cv-f"><label><span>${T(l)}</span><input type="text" data-look="${x}" value="${esc(L[x])}" dir="auto"></label></div>`).join('')}</div>${w.sub ? `<label class="chk"><input type="checkbox" data-look="result"${L.result ? ' checked' : ''}> ${T('Write the result on the plot')}</label>` : ''}</details></div>` : '';
    const tab = id === 'table1' || id === 'desc', article = w.article ? `<div class="rtext"><div class="rtext-h"><b>${T('For your article')}</b><button class="btn sm" type="button" data-act="copy">${T('Copy')}</button></div><p id="sta-article">${esc(w.article)}</p></div>` : '';
    const title = t(testOf(id).name), files = `<h3 class="h3 sub-h">${T('Take it with you')}</h3><div class="tools sta-files">${tab ? `<button class="btn sm" type="button" data-act="copytable"${free}>${T('Copy the table for Word')}</button>` : ''}<button class="btn sm" type="button" data-act="csv"${free}>${T('Results (CSV)')}</button><button class="btn sm" type="button" data-act="script"${free}>${T('R script')}</button>${last.inp.cols ? `<button class="btn sm" type="button" data-act="data"${free}>${T('Data for the script (CSV)')}</button>` : ''}</div>
      <details class="cv-why"><summary>${T('See the R code')}</summary><pre class="listing code" dir="ltr">${highlight(last.b.script(title, figure()))}</pre></details>`;
    return `<p class="res-old" id="sta-old" hidden>${T('The data or the choices changed, so this result is out of date.')} <button class="linkish" type="button" data-act="run">${T('Run it again')}</button></p>${bar}${checks && !tab ? checks : ''}${tab ? w.tables.map(tableHTML).join('') : ''}${plot}${article}${tab ? checks : w.tables.map(tableHTML).join('')}${files}`;
  }
  function paintOut() { const o = $('.sta-out'); o.innerHTML = `${last?.b ? `<h2 class="ws-title">${T(testOf(last.id).name)}${last.example ? ` <small>${T('Example')}</small>` : ''}</h2>` : ''}${outHTML()}`; o.classList.toggle('busy', st.busy && !!last); if (drawn) show(drawn);
    const w = last?.b && said(); $('#sta-say').textContent = st.busy ? t('Working in R…') : w ? [w.label, w.big, w.unit, w.ci, w.note].filter(Boolean).join(' ') || t('The table is ready.') : ''; stale(); }

  // The plot's names: what was typed, or what the columns are called.
  function figure() {
    if (!last?.kinds.length) return null; const { id, names, b, inp } = last, L = st.look, k = last.kinds, kind = k.includes(st.kind[id]) ? st.kind[id] : k[0], [, w, h] = SIZES[L.size], nums = b.facts.vars?.map((v, i) => [i, v.name, v.kind]).filter(v => v[2] !== 'count') || [], at = nums.some(v => v[0] === st.at) ? st.at : nums[0]?.[0];
    const y = id === 'desc' ? nums.find(v => v[0] === at)[1] : names.y || '', people = t('Number of people'), normal = t('Expected if normal'), g = names.g || (id === 'desc' ? b.facts.by : '') || '';
    const axis = { box: [g, y], violin: [g, y], box1: [g, y], pbox: ['', ''], lines: ['', ''], means: [g, y ? t('{y}, mean and 95% CI', { y }) : t('Mean and 95% CI')], qq: [normal, y], qq1: [normal, y], dqq: [normal, t('The change')], dhist: [t('The change'), people], hist: [y, people], dodge: [g, t('Percentage of the group')], stack: [g, t('Percentage of the group')], twice: ['', b.facts.ys ? `${b.facts.ys[0]}, %` : ''], fit: [names.x, y], points: [names.x, y] }[kind];
    return { kind, at, title: L.title, sub: L.result && kind !== 'qq' && kind !== 'qq1' && kind !== 'dqq' ? bare(said().sub) : '', x: L.x || bare(axis[0]), y: L.y || bare(axis[1]), legend: names.y, colours: L.colours, w, h };
  }
  async function draw() {
    const p = figure(); if (!p) return; for (const k of ['title', 'sub', 'x', 'y', 'legend']) if (/[\u0590-\u08ff]/.test(p[k])) p[k] = `\u202b${p[k]}\u202c`;   // Arabic is read from the right inside the plot too
    const my = ++plotTurn, of = last; let r;
    try { await packages(['ggplot2']); r = await svg(of.b.draw(p), p.w, p.h); } catch (e) { r = { ok: false, error: e?.message }; }
    if (my !== plotTurn || of !== last) return; drawn = r.ok ? { svg: r.value, size: r.size, call: of.b.draw(p), label: `${t(testOf(of.id).name)}: ${t(KIND[p.kind])}` } : { error: r.error }; show(drawn);
  }
  function show(d) { const f = $('#sta-fig'); if (!f) return; if (d.error !== undefined) { f.innerHTML = `<p class="ph">${T('The plot could not be drawn.')} ${esc(d.error)}</p>`; return; } d.svg = mount(f, d.svg, d.size, d.label) || d.svg; f.closest('.result-plate').style.maxWidth = `${Math.round(d.size.w * 118)}px`; }
  let wait; const later = () => { clearTimeout(wait); wait = setTimeout(() => { draw(); const pre = $('.sta-out .listing'); if (pre && last?.b) pre.innerHTML = highlight(last.b.script(t(testOf(last.id).name), figure())); }, 350); };

  // ---- drawing the page
  function paintForm(to) { $('.sta-test').innerHTML = formHTML(); for (const b of host.querySelectorAll('[data-test]')) b.toggleAttribute('aria-current', b.dataset.test === st.id); stale(); if (to) $(to)?.focus(); }
  function paintData() { $('.ws-top').innerHTML = topHTML(); $('.ws-foot').innerHTML = footHTML(); $('.ws-data').classList.toggle('eg', !!st.sample); }
  // What the left side shows (data or test), or on a phone also the result.
  function show_(v) {
    st.view = v; if (v !== 'out') { st.left = v; if (st.max === 'out') maximize(''); } else if (st.max === 'left') maximize(''); const w = $('.ws'); w.dataset.see = v; w.dataset.left = st.left; if (v === 'out') $('.ws-tab[data-see="out"]').classList.remove('new');
    for (const b of host.querySelectorAll('.ws-tab')) b.ariaPressed = String(b.dataset.see === v); for (const b of host.querySelectorAll('.ws-switch button')) b.ariaPressed = String(b.dataset.left === st.left);
  }
  function maximize(side) { st.max = side; $('.ws').dataset.max = side; for (const b of host.querySelectorAll('[data-max]')) { if (b === $('.ws')) continue; const on = b.dataset.max === side; b.ariaPressed = String(on); b.title = b.ariaLabel = t(on ? 'Show both sides' : b.dataset.max === 'out' ? 'Make the results wide' : 'Make this side wide'); } }
  const wide = side => `<button class="ic ws-max" type="button" data-max="${side}" aria-pressed="false"><svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="${side === 'out' ? 'M13 8H4M7.5 4L3.5 8l4 4' : 'M3 8h9M8.5 4l4 4-4 4'}"/></svg></button>`;
  function split(x) { st.split = Math.max(35, Math.min(65, x)); $('.ws').style.setProperty('--split', `${st.split}%`); $('.ws-line').ariaValueNow = Math.round(st.split); }
  function page(table = null) {
    host.innerHTML = `<div class="ws">
      <p class="ws-plan">${T('You are looking at a published example. Running tests on your own data comes with the Researcher plan.')}</p>
      <div class="ws-tabs seg" role="group" aria-label="${T('Statistics')}">${[['data', 'Data'], ['test', 'Test'], ['out', 'Results']].map(([v, l]) => `<button class="ws-tab" type="button" data-see="${v}">${T(l)}</button>`).join('')}</div>
      <section class="ws-left"><div class="ws-bar"><div class="ws-switch seg" role="group" aria-label="${T('Left side')}"><button type="button" data-left="data">${T('Data sheet')}</button><button type="button" data-left="test">${T('Test and choices')}</button></div>${wide('left')}</div>
        <div class="ws-data"><div class="ws-top"></div><div class="sh"></div><div class="ws-foot"></div></div><div class="ws-test sta-test"></div></section>
      <div class="ws-line" role="separator" tabindex="0" aria-orientation="vertical" aria-valuemin="35" aria-valuemax="65" aria-label="${T('Width of the two sides')}" title="${T('Drag to make a side wider. Press twice for the usual width.')}"></div>
      <section class="ws-right" aria-label="${T('Results')}"><div class="ws-bar"><h2>${T('Results')}</h2>${wide('out')}</div><p class="sr" role="status" id="sta-say"></p><div class="ws-out sta-out" tabindex="0"></div></section>
      </div><dialog class="ws-tests" aria-labelledby="ws-tests-h"><div class="ws-tests-top"><h2 id="ws-tests-h">${T('Choose a test')}</h2><button class="ic" type="button" data-act="shut" aria-label="${T('Close')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button><input type="search" id="ws-find" placeholder="${T('Search, such as paired or chi')}" aria-label="${T('Search for a test')}"></div>
        <div class="ws-list cv">${SETS.map(g => `<section><p class="tg-h">${T(g)}</p><div class="cv-menu">${TESTS.filter(x => x.set === g).map(x => `<button type="button" data-test="${x.id}"><span>${T(x.name)}</span><small>${T(x.sub)}</small></button>`).join('')}</div></section>`).join('')}<p class="hint" id="ws-none" hidden>${T('No test has that word.')}</p></div></dialog>`;
    sheet = initSheet({ box: $('.sh'), t, rtl: () => document.documentElement.dir === 'rtl', changed, fresh: () => !!st.sample, head: i => { if (st.own) column.open(i); else sheet.focus(); }, leave: () => $('.ws-foot button').focus() }); column = initColumn({ host, t, sheet: () => sheet });
    if (table) sheet.load(table); if (st.own) read(); split(st.split ?? 45); maximize(st.max); paintData(); paintForm(); paintOut(); show_(st.view);
  }
  // Another test. An example runs by itself; a person's own data waits for the button.
  function open(id, { address = true, to } = {}) {
    if (!testOf(id)) return; st.id = id; turn++; plotTurn++; st.busy = false; last = drawn = null; if (address) history.replaceState(history.state, '', `#stats/${id}`);
    if (st.sample) sample(); paintForm(to); paintOut(); if (isExample() && !(id === 'mcnemar' && mode() === 'data')) go(false);
  }

  // ---- the person's table
  let stamp = 0;
  const read = () => { const s = sheet.table, v = sheet.view; if (s !== st.sample) st.sample = null; st.own = v.cols.length && !st.sample ? { name: s.src?.name, cols: v.cols, n: v.n, out: v.out, stamp: ++stamp } : null; };
  // The example of this test, on the sheet. The first change to it makes it a table of the person's own.
  function sample() { if (EG[st.id][0] === 'approval') return; st.sample = fromRows(example(EG[st.id][0], t), sheet.nameOf, true); sheet.load(st.sample); read(); paintData(); }
  // After every edit: the choices are checked again, and a result that used other values says so.
  function changed(now, was) {
    const had = !!st.own; read(); st.why = '';
    if (had) now.cols.forEach((c, i) => { const o = was.cols[i]; if (!o || o.name === c.name || o.cells !== c.cells || now.cols.some(x => x.name === o.name)) return; for (const p of Object.values(st.pick)) for (const k in p) p[k] = Array.isArray(p[k]) ? p[k].map(n => (n === o.name ? c.name : n)) : p[k] === o.name ? c.name : p[k]; for (const x of Object.values(st.opts)) if (x.median) x.median = x.median.map(n => (n === o.name ? c.name : n)); });
    else if (st.own) { st.pick = {}; st.opts = {}; }
    paintData(); if (had === !!st.own) { paintForm(); if (!st.own) return; if (last?.example && mode() === 'data') open(st.id); } else open(st.id);
  }
  function load(src, head) { const old = sheet.table, had = !!st.own; let s = { ...fromRows(src.book[src.at].rows, sheet.nameOf, head), src }; if (had) s = carry(old, s); sheet.commit(s); show_('data'); if (had) toast(t('The new table is in place. The columns kept their choices.'), { label: t('Undo'), fn: () => sheet.undo() }); }
  async function openFile(f) {
    try { const book = (await readFile(f.name, await f.arrayBuffer(), { lang: lang() })).filter(s => !s.hidden && s.rows.length); if (!book.length) throw { why: 'empty' }; load({ name: f.name, book, at: 0 }); }
    catch (e) { st.why = t(WHY[e?.why] || WHY.kind); paintData(); }
  }
  async function pasteFrom() {
    let s = ''; try { s = await navigator.clipboard.readText(); } catch { /* not allowed: the keys do it */ }
    if (!s.trim() || !sheet.paste(s)) { sheet.focus(); toast(t('Copy your table, then press Ctrl+V here (⌘V on a Mac).')); }
  }
  function forget() { st.own = st.sample = null; st.pick = {}; st.opts = {}; st.why = ''; sheet?.load(empty(sheet.nameOf)); }

  // ---- what people do
  const set = (o, path, v) => { const l = path.split('.'), end = l.pop(); l.reduce((x, k) => x[k], o)[end] = v; };
  host.addEventListener('change', e => {
    const x = e.target, d = x.dataset, o = st.opts[st.id] ??= {};
    if (x.matches('[data-file]')) { const f = x.files[0]; x.value = ''; if (f) openFile(f); return; }
    if ('sheet' in d) return load({ ...sheet.table.src, at: +x.value });
    if ('head' in d) return sheet.commit(promote(sheet.table, x.checked, sheet.nameOf));
    if (d.pick) { (st.pick[st.id] ??= {})[d.pick] = x.value === '' ? null : cols()[x.value].name; if (d.pick === 'g') delete o.first, delete o.second; if (d.pick === 'y' || d.pick === 'before') delete o.event; return paintForm(`[data-pick="${d.pick}"]`); }
    if (d.var !== undefined) { const i = +d.var, now = picks().vars; (st.pick[st.id] ??= {}).vars = (x.checked ? [...now, i] : now.filter(j => j !== i)).sort((a, b) => a - b).map(j => cols()[j].name); return paintForm(`[data-var="${i}"]`); }
    if (d.median !== undefined) { o.median = (o.median || []).filter(n => n !== d.median); if (x.value) o.median.push(d.median); return stale(); }
    if (d.opt && d.opt !== 'mu') {
      const was = options(); o[d.opt] = x.type === 'checkbox' ? x.checked : x.value;
      if (['first', 'second'].includes(d.opt)) { const other = d.opt === 'first' ? 'second' : 'first'; o[other] = was[other] === x.value ? was[d.opt] : was[other]; return paintForm(`[data-opt="${d.opt}"]`); }
      return stale();
    }
    if (d.n) return;
    if (d.kind !== undefined) st.kind[st.id] = x.value; else if (d.at !== undefined) st.at = +x.value; else if (d.look === 'result') st.look.result = x.checked; else if (d.look) st.look[d.look] = x.value; else return; later();
  });
  host.addEventListener('input', e => {
    const x = e.target, d = x.dataset;
    if (x.id === 'ws-find') return find(x.value); if (d.n) { touch(); set(paper(), d.n, x.value); stale(); } else if (d.opt === 'mu') { (st.opts[st.id] ??= {}).mu = x.value; stale(); } else if (d.look && x.type === 'text') { st.look[d.look] = x.value; later(); }
  });
  const bare_ = s => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
  function find(v) { const w = bare_(v.trim()); let any = false; for (const b of host.querySelectorAll('[data-test]')) { const X = testOf(b.dataset.test), hit = !w || [X.name, X.sub, LEAD[X.id], X.set].some(s => bare_(`${s} ${t(s)}`).includes(w)); b.hidden = !hit; any ||= hit; } for (const g of host.querySelectorAll('.ws-list section')) g.hidden = !g.querySelector('button:not([hidden])'); $('#ws-none').hidden = any; }
  host.addEventListener('toggle', e => { if (e.target.id === 'sta-look') st.open = e.target.open; }, true);
  host.addEventListener('keydown', e => {
    const x = e.target, grid = x.closest('.sta-grid'), by = e.shiftKey ? -1 : 1; if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || x.closest('.sh, .sh-col')) return;
    if (x.matches('.ws-line')) { const side = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (side) { e.preventDefault(); split(st.split + side * (document.documentElement.dir === 'rtl' ? -1 : 1)); } else if (e.key === 'Home') split(45); return; }
    if (x.id === 'ws-find' && e.key === 'Enter') { e.preventDefault(); $('[data-test]:not([hidden])')?.click(); return; }
    if (!grid) { if (e.key === 'Enter' && x.matches('.sta-form input[type=text]')) { e.preventDefault(); go(true); } return; }
    let to;   // as in a spreadsheet: Enter goes down, Tab goes along the row and on to the next one, and only then to the × buttons
    if (e.key === 'Enter' && x.matches('input')) { e.preventDefault(); to = grid.rows[x.closest('tr').rowIndex + by]?.cells[x.closest('td').cellIndex]?.querySelector('input'); } else if (e.key === 'Tab') { const l = [...grid.querySelectorAll('input'), ...grid.querySelectorAll('button')]; to = l[l.indexOf(x) + by]; if (to) e.preventDefault(); }
    to?.focus(); to?.select?.();
  });
  host.addEventListener('pointerdown', e => { if (!e.target.matches('.ws-line')) return; e.preventDefault(); e.target.setPointerCapture(e.pointerId); e.target.focus(); });
  host.addEventListener('pointermove', e => { if (!e.target.matches('.ws-line') || !e.target.hasPointerCapture(e.pointerId)) return; const b = $('.ws').getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100; split(document.documentElement.dir === 'rtl' ? 100 - x : x); });
  host.addEventListener('dblclick', e => { if (e.target.matches('.ws-line')) split(45); });
  // A file dropped on the page's left side, and Ctrl+V when no box is chosen.
  const over = e => (e.dataTransfer?.types.includes('Files') ? e.target.closest?.('.ws-left') : null);
  host.addEventListener('dragover', e => { const l = over(e); if (l) { e.preventDefault(); l.classList.add('drop'); } });
  host.addEventListener('dragleave', e => { if (!e.relatedTarget?.closest?.('.ws-left')) $('.ws-left')?.classList.remove('drop'); });
  host.addEventListener('drop', e => { const l = over(e); if (!l) return; e.preventDefault(); l.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) openFile(f); });
  document.addEventListener('paste', e => { if (!sheet || !host.offsetParent || st.left !== 'data' || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return; const s = e.clipboardData.getData('text/plain'); if (s && sheet.paste(s)) { e.preventDefault(); sheet.focus(); } });
  // A result of your own data belongs to the plan, as running it does.
  const mayTake = () => last && (last.example || allow('stats'));
  const file = () => `pooled-${testOf(last.id).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const resultCSV = w => { const q = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v), safe = v => bare(v).replace(/^(?=[=@\t])/, "'"); return '\ufeff' + [...(w.big ? [[w.label, w.big + (w.unit ? ` ${w.unit}` : ''), w.ci, w.note], []] : []), ...w.tables.flatMap(x => [[x.title], x.head, ...x.rows, ...(x.foot ? [[x.foot]] : []), []])].map(r => r.map(v => q(safe(v))).join(',')).join('\r\n'); };
  async function copyTable() {
    const w = said(), cell = (tag, v, j) => `<${tag} style="padding:2px 8px;text-align:${j ? 'center' : 'start'}">${esc(bare(v))}</${tag}>`, line = 'border-top:1px solid;border-bottom:1px solid';
    const html = w.tables.map(x => `<p><b>${esc(x.title)}</b></p><table dir="${lang() === 'ar' ? 'rtl' : 'ltr'}" style="border-collapse:collapse;border-bottom:1px solid"><thead style="${line}"><tr>${x.head.map((v, j) => cell('th', v, j)).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => cell('td', v, j)).join('')}</tr>`).join('')}</tbody></table>${x.foot ? `<p>${esc(x.foot)}</p>` : ''}`).join(''), text = w.tables.map(x => [x.head, ...x.rows].map(r => r.map(bare).join('\t')).join('\n')).join('\n\n');
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]); toast(t('Copied to the clipboard')); } catch { copy(text); }
  }
  host.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return; const d = b.dataset;
    if (d.see) return show_(d.see); if (d.left) return show_(d.left); if (d.max) return maximize(st.max === d.max ? '' : d.max); if (b.closest('.sh, .sh-col')) return;
    if (d.test) { $('.ws-tests').close(); show_('test'); return open(d.test, { to: '[data-act="tests"]' }); }
    if (d.go) { const p = { ...st.pick[st.id] }, o = st.opts[st.id]; st.pick[d.go] = p; if (o) st.opts[d.go] = { ...o }; if (testOf(d.go).paper && mode() === 'paper') { st.mode[d.go] = 'paper'; if (!isExample() && testOf(d.go).paper === testOf(st.id).paper) { st.paper[d.go] = JSON.parse(JSON.stringify(paper())); st.mine.add(d.go); } } const own = !isExample(); open(d.go); if (own && !isExample()) go(true); return; }
    if (d.mode) { st.mode[st.id] = d.mode; return open(st.id, { to: `[data-mode="${d.mode}"]` }); }
    if (d.less) { touch(); const v = paper(), i = +d.i; if (d.less === 'row') { v.rows.splice(i, 1); v.cells?.splice(i, 1); } else { v.cols.splice(i, 1); v.cells.forEach(r => r.splice(i, 1)); } return paintForm('[data-act="wipe"]'); }
    if (d.fig) { if (!drawn?.svg || !mayTake()) return; b.disabled = true; try { await download(drawn, file(), d.fig); } finally { b.disabled = false; } return; }
    switch (d.act) {
      case 'paste': return pasteFrom();
      case 'undo': case 'redo': sheet[d.act](); return ($(`[data-act="${d.act}"]:not([disabled])`) || $('.sh-in')).focus();
      case 'out': return sheet.outSelected();
      case 'risky': return sheet.commit(dropColumns(sheet.table, st.own.cols.filter(c => c.auto && (c.personal || c.type === 'id')).map(c => c.at), sheet.nameOf));
      case 'sample': st.sample = true; return open(EG[st.id][0] === 'birth' ? st.id : 't2');
      case 'blank': case 'clear': forget(); paintData(); open(st.id); return sheet.focus();
      case 'paper': st.mode[testOf(st.id).paper ? st.id : 't2'] = 'paper'; show_('test'); return open(testOf(st.id).paper ? st.id : 't2', { to: '[data-n]' });
      case 'tests': $('#ws-find').value = ''; find(''); $('.ws-tests').showModal(); return;
      case 'shut': return $('.ws-tests').close();
      case 'run': return go(true);
      case 'row': { touch(); const v = paper(), n = t('Group {n}', { n: v.rows.length + 1 }); if (v.cells) { v.rows.push(n); v.cells.push(v.cols.map(() => '')); } else v.rows.push([n, '', '', '']); return paintForm(`[data-n="rows.${v.rows.length - 1}${v.cells ? '' : '.0'}"]`); }
      case 'col': { touch(); const v = paper(); v.cols.push(t('Answer {n}', { n: v.cols.length + 1 })); v.cells.forEach(r => r.push('')); return paintForm(`[data-n="cols.${v.cols.length - 1}"]`); }
      case 'wipe': touch(); if (st.id === 't1') st.opts.t1.mu = ''; st.paper[st.id] = emptied(paperEG(t)[st.id]); return paintForm('[data-n]');
      case 'example': st.mine.delete(st.id); delete st.paper[st.id]; delete st.opts[st.id]; return open(st.id, { to: '[data-act="wipe"]' });
      case 'copy': return copy(bare(said().article.replace(/\u2066([^\u2066-\u2069]*)\u2069/g, '\u200e$1\u200e')));   // marks that Word knows keep a minus sign in its place
      case 'copytable': return mayTake() && copyTable();
      case 'csv': return mayTake() && save(`${file()}.csv`, resultCSV(said()), 'text/csv');
      case 'script': return mayTake() && save(`${file()}.R`, last.b.script(t(testOf(last.id).name), figure()), 'text/plain', `${file()}.R.txt`);
      case 'data': return mayTake() && save('data.csv', dataCSV(last.inp.cols), 'text/csv');
    }
  });

  let first = true;
  return {
    show(id) { if (first) { first = false; if (testOf(id)) st.view = st.left = 'test'; page(); open(testOf(id) ? id : st.id, { address: !!id }); } else if (testOf(id) && id !== st.id) { show_('test'); open(id); } },
    redraw() { if (first) return; today.birth = today.weight = null; for (const id of Object.keys(st.paper)) if (!st.mine.has(id)) delete st.paper[id]; page(st.sample ? null : sheet.table); if (isExample()) open(st.id, { address: false }); else if (last?.b) draw(); },
    clear() { forget(); st.paper = {}; st.mine.clear(); st.mode = {}; st.view = st.left = 'data'; first = true; turn++; plotTurn++; last = drawn = sheet = null; host.innerHTML = ''; },
    state: st,
  };
}
