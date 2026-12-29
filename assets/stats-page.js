// The Statistics page. On the left the person's own table (stats-sheet.js, stats-column.js) or one test's choices, on the right its result;
// on a phone one of the three at a time. Until there is a table, every test shows a published example.
// Results are cards: each keeps its own test, columns and choices, and works itself out again when one of them, or a column it uses, changes.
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

export function initStats({ host, t, lang, icon, save, copy, toast, run, packages, svg, mount, download, engine, highlight, allow, has, paidMark }) {
  const $ = s => host.querySelector(s), T = (s, v) => esc(t(s, v)), today = { birth: null, weight: null };
  const egg = id => (today[id] ??= readData(example(id, t)));
  const st = { cards: [], now: 0, own: null, why: '', left: 'data', view: 'data', sample: null, max: '', auto: null };
  // cards: { uid, id, mode, pick, by, opts, paper, mine, look, kind, at, shut, asked, done, …what R said }. now: the card whose choices stand on the left.
  //   pick: the names of its columns. by: those the person chose. mine: the numbers for a paper are the person's own. asked: the person chose this test. done: it has had a result.
  //   sig: what the result was made from. last: the result. stop: why it cannot run. go: the person pressed Run. drawn, call: the plot, and the R that drew it.
  // left, view: what the left side shows, and what a phone shows. sample: the example's table while it stands on the sheet, untouched. auto: results update by themselves (null: by the size of the table).
  let sheet = null, column = null, count = 0;
  const cur = () => st.cards.find(c => c.uid === st.now), of = el => st.cards.find(c => c.uid === +el.closest('[data-card]')?.dataset.card) || cur();
  const LOOK = { colours: 'colour', size: 'normal', title: '', x: '', y: '', result: true };
  const make = (id, more = {}) => ({ uid: ++count, id, pick: {}, by: new Set(), opts: {}, look: { ...LOOK, colours: cur()?.look.colours ?? LOOK.colours, size: cur()?.look.size ?? LOOK.size }, at: 0, ...more });

  const mode = c => (testOf(c.id).paper && (c.mode ?? (c.id === 'mcnemar' && !st.own ? 'paper' : 'data'))) === 'paper' ? 'paper' : 'data';
  const cols = c => (st.own ? st.own.cols : EG[c.id][0] === 'approval' ? [] : egg(EG[c.id][0]).cols);
  const isExample = c => (mode(c) === 'paper' ? !c.mine : !st.own);
  const paper = c => (c.paper ??= typed(paperEG(t)[c.id]));
  const touch = c => { if (c.id === 't1') c.opts.mu ??= options(c).mu; c.mine = true; };
  const fits = (kind, c) => (kind === 'num' ? c.type === 'number' : kind === 'rank' ? c.type === 'number' || c.ranks : kind === 'any' ? c.type !== 'id' && c.levels.length > 0 : canGroup(c));

  // Columns are remembered by name, so that taking one out or reading another sheet keeps the choices that still make sense. What the person
  // chose, and what a result was made with, is never changed for them: lost names a column that is gone or now holds something else.
  function picks(card) {
    const c = cols(card), T0 = testOf(card.id), names = card.pick; if (!st.own) return c.length ? EG[card.id][1] : {}; const lost = [];
    const taken = new Set(), place = n => { const i = c.findIndex(x => x.name === n); return i < 0 ? undefined : i; }, out = {};
    // The same thing measured twice: two columns that share their first word (Pain before, Pain after), and for answers also the same two answers.
    const alike = (a, b, kind) => { const w = x => x.name.toLowerCase().match(/^\p{L}+/u)?.[0]; return w(a) && w(a) === w(b) && (kind !== 'grp' || a.levels.join('\n') === b.levels.join('\n')); };
    const counter = x => x.type === 'number' && x.nums.length > 2 && x.nums.every((v, i) => v !== null && (i === 0 || v === x.nums[i - 1] + 1));   // 1, 2, 3…: a number for each person
    for (const [k, kind] of Object.entries(T0.needs)) {
      if (kind === 'any') continue; const real = kind.replace('?', ''), was = place(names[k]), firm = card.done || card.by.has(k);
      if (was !== undefined && fits(real, c[was])) { out[k] = was; taken.add(was); continue; }
      if (firm && names[k]) { lost.push({ k, name: names[k], kind: was !== undefined && real }); continue; }
      if (kind.endsWith('?') && k in names) continue;
      const free = c.map((x, i) => i).filter(i => fits(real, c[i]) && !taken.has(i) && !c[i].personal && !counter(c[i])), best = 'before' in T0.needs ? free.find(i => (k === 'before' ? free : [out.before]).some(j => j !== undefined && (k === 'before' ? j > i : j < i) && alike(c[i], c[j], real))) : (T0.two && real === 'grp' ? free.find(i => c[i].levels.length === 2) : undefined) ?? free.find(i => real !== 'grp' || c[i].type === 'group') ?? free[0];
      if (best !== undefined) { out[k] = best; taken.add(best); names[k] = c[best].name; }
    }
    if (lost.length) out.lost = lost;
    if ('vars' in T0.needs) out.gone = (names.vars || []).filter(n => place(n) === undefined), out.vars = names.vars ? names.vars.map(place).filter(i => i !== undefined && fits('any', c[i])) : c.map((x, i) => i).filter(i => fits('any', c[i]) && i !== out.by && !c[i].personal && !counter(c[i]) && (c[i].type === 'number' || canGroup(c[i]))).slice(0, 12);
    return out;
  }
  function options(card, p = picks(card)) {
    const { id } = card, o = { mu: id === 't1' && isExample(card) ? '3000' : '', ...card.opts }, c = cols(card), levels = ({ levels: l, ordered }) => (l.includes(o.first) && l.includes(o.second) && o.first !== o.second ? {} : (([a, b]) => ({ first: a, second: b }))(ordered ? [l[1], l[0]] : pair(l)));   // in an order of the person's own, the first is the control
    if (mode(card) === 'data' && ['t2', 'mw', 'chi', 'fisher'].includes(id) && p.g !== undefined) Object.assign(o, levels(c[p.g]));
    const yes = id === 'mcnemar' ? (p.before === undefined ? [] : c[p.before].levels) : ['chi', 'fisher'].includes(id) && p.y !== undefined ? c[p.y].levels : []; if (yes.length && !yes.includes(o.event)) o.event = pair(yes)[0];
    return o;
  }

  // ---- around the sheet
  const act = (name, label, cls = '') => `<button class="btn sm ${cls}" type="button" data-act="${name}">${T(label)}</button>`, ic = (name, label, path, off = '') => `<button class="ic" type="button" data-act="${name}" aria-label="${T(label)}" title="${T(label)}"${off}><svg viewBox="0 0 16 16" aria-hidden="true">${path}</svg></button>`;
  const fileButton = (label, cls = '') => `<label class="btn sm file ${cls}">${T(label)}<input type="file" accept=".xlsx,.csv,.tsv,.txt" data-file></label>`;
  function topHTML() {
    const s = sheet.table, own = st.own, why = `<p class="cv-err" role="alert">${esc(st.why)}</p>`, undo = ic('undo', 'Undo', '<path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 4 0 010 8H7"/>', sheet.undoable ? '' : ' disabled') + ic('redo', 'Redo', '<path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a4 4 0 000 8H9"/>', sheet.redoable ? '' : ' disabled');
    if (!own) return `<p class="hint">${st.sample ? `${T('This is an example.')} ${esc(source(EG[cur()?.id || 't2'][0], t))}` : T('One row for each person, one column for each thing you measured. Type here, paste from Excel, or drop a file.')}</p>
      <div class="tools ws-chips">${act('paste', 'Paste from Excel', 'primary')}${fileButton('Open an Excel or CSV file')}${st.sample ? act('blank', 'Empty table') : `${act('sample', 'Try an example (189 births)')}${act('paper', 'Use numbers from a paper')}`}${sheet.undoable || sheet.redoable ? undo : ''}</div>${why}`;
    const book = s.src?.book || [], sheets = book.length > 1 ? `<label class="ws-sheet"><span>${T('Sheet')}</span><select data-sheet>${book.map((b, i) => `<option value="${i}"${i === s.src.at ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>` : '';
    const risky = own.cols.filter(c => c.auto && (c.personal || c.type === 'id')), bad = own.cols.filter(c => c.bad.length);
    const who = risky.length ? `<p class="cv-note warn">${risky.length === 1 ? T('“{name}” may show who a person is. No test needs it.', { name: risky[0].name }) : T('{n} columns may show who a person is, and no test needs them: {list}', { n: risky.length, list: risky.slice(0, 6).map(c => c.name).join(', ') + (risky.length > 6 ? '…' : '') })} <button class="linkish" type="button" data-act="risky">${T(risky.length === 1 ? 'Remove this column' : 'Remove these columns')}</button></p>` : '';
    return `<div class="tools ws-tools">${undo}${ic('out', 'Leave the chosen rows out, or use them again', '<circle cx="8" cy="8" r="6"/><path d="M4 12l8-8"/>')}<label class="chk"><input type="checkbox" data-head${s.named ? ' checked' : ''}> ${T('First row is column names')}</label>${sheets}<span class="ws-gap"></span>${act('paste', 'Paste')}${fileButton('Open a file')}</div>${why}${who}${bad.slice(0, 3).map(x => `<p class="cv-note warn">${T('“{name}” has values that are not numbers. They count as missing: {list}', { name: x.name, list: x.bad.slice(0, 5).join(', ') + (x.bad.length > 5 ? '…' : '') })}</p>`).join('')}`;
  }
  const footHTML = () => `<p class="sta-name">${st.own ? `${st.own.name ? `<b><bdi>${esc(st.own.name)}</bdi></b> · ` : ''}${T('{n} rows, {k} columns', { n: st.own.n, k: st.own.cols.length })}${st.own.out ? ` · ${T('Rows you left out: {n}', { n: st.own.out })}` : ''}<br>` : ''}<small>${T('Your data stays in this browser, and is gone when you close or reload the page.')}${st.own ? ` <button class="linkish" type="button" data-act="clear">${T('Remove it now')}</button>` : ''}</small></p><button class="btn sm${st.own ? ' primary' : ''}" type="button" data-left="test">${T(st.own && cur() ? 'Test and choices' : 'Choose a test')}</button>`;

  // ---- the test's card
  const choose = (label, attrs, list, now, none) => `<div class="f cv-f"><label><span>${T(label)}</span><select ${attrs}>${none === undefined ? '' : `<option value="">${esc(none)}</option>`}${list.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`;
  function formHTML(k) {
    const { id } = k, X = testOf(id), m = mode(k), p = picks(k), o = options(k, p), c = cols(k); let form = '';
    if (m === 'data') {
      const col = (k, label) => { const kind = X.needs[k].replace('?', ''), l = c.map((x, i) => [i, x.name]).filter(([i]) => fits(kind, c[i])), free = X.needs[k].endsWith('?') && !p.lost?.some(x => x.k === k); return choose(label, `data-pick="${k}"${st.own ? '' : ' disabled'}`, l, p[k] ?? '', free ? t('No groups, everyone together') : p[k] === undefined ? t('Choose a column') : undefined); };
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
    } else form = paperHTML(k, paper(k));
    if (id === 't1') form += `<div class="cv-row"><div class="f cv-f"><label><span>${T('Compare the mean with')}</span><input type="text" data-opt="mu" inputmode="decimal" dir="ltr" value="${esc(o.mu)}"></label></div></div>`;
    if (id === 'corr') form += `<div class="cv-row">${choose('Show first', 'data-opt="how"', [['pearson', 'Pearson’s r'], ['spearman', 'Spearman’s ρ'], ['kendall', 'Kendall’s τ']].map(([k, n]) => [k, t(n)]), o.how || 'pearson')}</div>`;
    if (['t2', 'anova'].includes(id)) form += `<label class="chk"><input type="checkbox" data-opt="equal"${o.equal ? ' checked' : ''}> ${T('Take the spread as equal in all groups (the classic version)')}</label>`;
    const eg = isExample(k) ? `<p class="cv-note">${m === 'data' && st.own ? '' : `${T('This is an example.')} ${esc(source(EG[id][0], t))}`}</p>` : '';
    return `<div class="card-h"><div><h2 id="sta-h">${T(X.name)}</h2><button class="linkish" type="button" data-act="tests">${T('Add another test')}</button></div>${X.paper ? `<div class="seg" role="group" aria-label="${T('What do you have?')}"><button type="button" data-mode="data" aria-pressed="${m === 'data'}">${T('A table of people')}</button><button type="button" data-mode="paper" aria-pressed="${m === 'paper'}">${T('Numbers from a paper')}</button></div>` : ''}</div>
      <p class="hint">${T(LEAD[id])}</p>${eg}<div class="sta-form">${form}</div>
      <div class="run-row">${byHand(k) ? `<button class="btn primary" type="button" data-act="run"${isExample(k) ? '' : paidMark('stats')}>${T(id === 'table1' ? 'Make the table' : id === 'desc' ? 'Describe the data' : 'Run the test')}</button>` : `<button class="btn primary ws-see" type="button" data-see="out">${T('See the result')}</button>`}<p class="cv-err" role="alert" id="sta-stop"></p></div>`;
  }

  // The boxes for a paper's numbers. data-n: where the number goes in the kept object.
  function paperHTML(k, v) {
    const { id } = k, box = (path, val, label, kind = 'num') => `<input type="text" data-n="${path}" value="${esc(val)}" aria-label="${esc(label)}"${kind === 'num' ? ' inputmode="decimal" dir="ltr"' : ''}>`, kindOf = testOf(id).paper, wipe = `<button class="btn sm quiet" type="button" data-act="wipe">${T('Empty the boxes')}</button>`, back = isExample(k) ? '' : `<button class="btn sm quiet" type="button" data-act="example">${T('Example')}</button>`;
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
  function paperNumbers(c) {
    const v = paper(c), kind = testOf(c.id).paper; let wrong = null;
    const n = (x, whole) => { const r = readNumber(x, whole); if (typeof r === 'number' && !Number.isNaN(r)) return r; if (r !== null) wrong ??= [r === 'ambiguous' ? '“{x}” is not clear. Write it without the comma, or with a point: 1234 or 1.234.' : '“{x}” is not a number.', { x }]; return null; }, name = (s, i) => s.trim() || t('Group {n}', { n: i + 1 });
    const nums = kind === 'means' ? { rows: v.rows.map(([a, m, s, k], i) => ({ name: name(a, i), mean: n(m), sd: n(s), n: n(k, true) })) } : kind === 'counts' ? { rows: v.rows.map(name), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : kind === 'twice' ? { names: v.names.map((x, i) => x.trim() || t(['First', 'Second'][i])), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : { mean: n(v.mean), sd: n(v.sd), n: n(v.n, true) };
    return wrong ? { stop: wrong } : { nums };
  }

  // ---- working it out: first the numbers of every card that needs it, then the plots, the card on the left before the others
  const LARGE = 5000, auto = () => st.auto ?? !(st.own?.n > LARGE), may = c => isExample(c) || has('stats'), byHand = c => !auto() || !may(c), alive = c => st.cards.includes(c);
  const ids = new WeakMap(); let made = 0; const idOf = x => { if (!ids.has(x)) ids.set(x, ++made); return ids.get(x); };   // a column that changed is another object (stats-sheet.js), so its number tells which results it touches
  function wanted(c) {
    const p = picks(c), l = cols(c), use = Object.keys(testOf(c.id).needs).map(k => (p[k] === undefined ? 0 : [].concat(p[k]).map(i => idOf(l[i]))));
    return JSON.stringify([c.id, options(c, p), ...(mode(c) === 'paper' ? [paper(c)] : [use, p.lost, p.gone, st.own?.out])]);
  }
  const old = c => c.sig !== wanted(c);
  function input(c) {
    const p = picks(c), o = options(c, p), opts = { ...o, mu: null };
    if (c.id === 't1') { const x = readNumber(o.mu); if (Number.isNaN(x) || x === 'ambiguous') return { stop: ['“{x}” is not a number.', { x: o.mu }] }; opts.mu = x; }
    if (mode(c) === 'paper') { const r = paperNumbers(c); return r.stop ? r : { nums: r.nums, opts }; }
    if (p.lost) { const { name, kind } = p.lost[0]; return { stop: [!kind ? 'The column “{name}” is not in the table any more.' : kind === 'grp' ? 'The column “{name}” does not hold groups any more.' : 'The column “{name}” does not hold numbers any more.', { name }], lost: p.lost[0].k }; }
    return { cols: cols(c), pick: p, opts };
  }
  let timer = 0, working = false;
  // Something changed: the cards it touches are dimmed at once, and worked out again after ms.
  function refresh(ms = 0) { mark(); clearTimeout(timer); timer = setTimeout(work, ms); }
  function next() {
    const l = [cur(), ...st.cards.filter(c => c.uid !== st.now)].filter(Boolean), due = l.find(c => old(c) && may(c) && (auto() || c.go)); if (due) return () => numbers(due);
    const plain = l.find(c => !c.shut && c.last?.b && !c.stop && !old(c) && callOf(c) !== c.call); return plain && (() => draw(plain));
  }
  async function work() { if (working || !sheet) return; working = true; try { for (let job; sheet && (job = next());) await job(); } finally { working = false; } }
  async function numbers(c) {
    const sig = wanted(c), inp = input(c), b = inp.stop ? inp : build(c.id, inp);
    const end = () => { c.sig = sig; c.go = c.busy = false; paintCard(c); mark(); };
    if (b.stop) { c.stop = b.stop; c.lost = inp.lost; return end(); }
    const own = !isExample(c), l = inp.cols, p = inp.pick; let r;
    if (c.last?.b?.code === b.code) r = { ok: true, value: c.last.r }; else { c.busy = true; status(c); try { r = await run(b.code); } catch (e) { r = { ok: false, error: e?.message }; } }
    if (!alive(c) || wanted(c) !== sig) return;   // taken away, or changed meanwhile: work() comes back to it
    c.stop = c.lost = null; if (!r.ok) { c.last = { error: r.error }; c.drawn = c.call = null; return end(); }
    const names = l ? (c.id === 'corr' ? { x: l[p.x].name, y: l[p.y].name } : { y: l[p.y]?.name, g: l[p.g]?.name }) : {};
    c.last = { id: c.id, r: r.value, b, inp, names, left: own && l ? st.own.out : 0, gone: p?.gone || [], example: !own, kinds: c.id === 'desc' && !b.facts.vars.some(v => v.kind !== 'count') ? [] : kindsOf(c.id, !inp.nums) };
    if (own && !c.done) { c.done = true; if (p?.vars) c.pick.vars ??= p.vars.map(i => l[i].name); }
    end(); if (st.view !== 'out') $('.ws-tab[data-see="out"]').classList.add('new');
    if (c === cur()) { const w = said(c); $('#sta-say').textContent = [w.label, w.big, w.unit, w.ci, w.note].filter(Boolean).join(' ') || t('The table is ready.'); }
  }

  // ---- the result
  const iso = s => (lang() === 'ar' ? `\u2066${s.replace(/ /g, '\u00a0')}\u2069` : s), bare = s => String(s).replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' ');
  const said = ({ last }) => { const w = words(last.id, last.r, last.b.facts, last.inp.opts, { t, iso, rtl: lang() === 'ar', names: last.names }), more = [last.left && t('Rows you left out: {n}', { n: last.left }), last.gone.length && t('Not in the table any more: {list}', { list: last.gone.join(', ') })].filter(Boolean).map(text => ({ is: 'info', text })); return { ...w, checks: [...w.checks, ...more] }; };
  const tableHTML = x => `<h3 class="h3 sub-h">${esc(x.title)}</h3><div class="scroll"><table class="data${x.wide ? ' sta-wide' : ''}"><thead><tr>${x.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => (j ? `<td>${esc(v)}</td>` : `<th scope="row"><bdi>${esc(v)}</bdi></th>`)).join('')}</tr>`).join('')}</tbody></table></div>${x.foot ? `<p class="hint">${esc(x.foot)}</p>` : ''}`;
  const PEN = '<path d="M10.5 3l2.5 2.5L6 12.5l-3 .5.5-3z"/>', TWO = '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-1h-8v8h1"/>', UP = '<path d="M3 10l5-5 5 5"/>', DOWN = '<path d="M3 6l5 5 5-5"/>', BIN = '<path d="M4 4l8 8M12 4l-8 8"/>';
  const nameOf = c => t(testOf(c.id).name);
  const uses = c => { const n = c.last?.b ? c.last.names : {}, p = c.pick, vars = c.last?.b?.facts.vars?.map(v => v.name); return mode(c) === 'paper' ? t('Numbers from a paper') : vars ? vars.slice(0, 4).join(', ') + (vars.length > 4 ? '…' : '') : (c.last?.b?.facts.names || [n.x, n.y, n.g].some(Boolean) ? c.last.b.facts.names || [n.x, n.y, n.g] : [p.before, p.after, p.x, p.y, p.g]).filter(Boolean).join(' · '); };
  function cardHTML(c) {
    const h = `ws-c${c.uid}`, b = (name, label, path, off) => ic(name, label, path, off ? ' disabled' : ''), i = st.cards.indexOf(c);
    return `<header class="ws-ch"><button class="ws-ct" type="button" data-act="edit"><b id="${h}">${esc(nameOf(c))}</b><span><bdi>${esc(uses(c))}</bdi></span></button>${isExample(c) ? `<small class="ws-eg">${T('Example')}</small>` : ''}<span class="ws-state"></span>
      <div class="ws-acts">${b('edit', 'Change the choices', PEN)}${b('twin', 'Make a copy', TWO)}${b('higher', 'Move up', UP, !i)}${b('lower', 'Move down', DOWN, i === st.cards.length - 1)}<button class="ic" type="button" data-act="fold" aria-expanded="${!c.shut}" aria-label="${T('Show the result')}" title="${T(c.shut ? 'Show the result' : 'Hide the result')}"><svg viewBox="0 0 16 16" aria-hidden="true">${c.shut ? '<path d="M8 3v10M3 8h10"/>' : '<path d="M3 8h10"/>'}</svg></button>${b('remove', 'Remove this result', BIN)}</div></header>`;
  }
  // The parts of a result: [what it depends on, its HTML]. Only a part that changed is written again, so nothing jumps and an open drawer stays open.
  function partsOf(c) {
    const { last, id } = c, out = { note: '', bar: '', article: '', checks: '', plot: '', tables: '', files: '' }, one = h => [h, h];
    if (!may(c)) out.note = `<p class="cv-note">${T('Running tests on your own data comes with the Researcher plan.')} ${act('run', 'Run the test').replace('data-act', `${paidMark('stats')} data-act`)}</p>`;
    else if (c.stop) out.note = `<p class="cv-note warn" role="status">${T(...c.stop)}${c.lost ? ` <button class="linkish" type="button" data-repick="${c.lost}">${T('Choose a column')}</button>` : ''}</p>`;
    else if (last?.error !== undefined) out.note = `<div class="err-box" role="alert"><b>${T('R could not finish this test.')}</b>${esc(last.error || '')}</div>`;
    else if (!last) out.note = byHand(c) ? `<div class="tools">${act('run', 'Run the test', 'primary')}</div>` : `<p class="cv-wait">${T(engine().phase === 'ready' ? 'Working in R…' : 'Working in R… The first time takes up to a minute.')}</p>`;
    if (last?.b && may(c) && !c.lost) {
      const w = said(c), L = c.look, k = last.kinds, kind = k.includes(c.kind) ? c.kind : k[0], free = last.example ? '' : paidMark('stats'), tab = id === 'table1' || id === 'desc';
      if (w.big) out.bar = `<div class="key"><div><p class="lbl">${esc(w.label)}</p><p class="big" dir="ltr">${esc(w.big)}${w.unit ? `<small dir="auto">${esc(w.unit)}</small>` : ''}</p><p class="ci">${esc(w.ci)}</p><p class="p" dir="ltr">${esc(w.note)}</p></div><p class="read">${esc(w.read.join(' '))}</p></div>`;
      if (w.article) out.article = `<div class="rtext"><div class="rtext-h"><b>${T('For your article')}</b><button class="btn sm" type="button" data-act="copy">${T('Copy')}</button></div><p class="sta-article">${esc(w.article)}</p></div>`;
      if (w.checks.length) out.checks = `<h3 class="h3 sub-h">${T('Checks')}</h3><ul class="checks">${w.checks.map(x => `<li class="${x.is}">${icon[x.is]}<span>${esc(x.text)}${x.go ? ` <button class="linkish" type="button" data-go="${x.go}">${T('Also run: {name}', { name: t(testOf(x.go).name) })}</button>` : ''}</span></li>`).join('')}</ul>`;
      const { nums, at } = column_(c);
      if (k.length) out.plot = [JSON.stringify([k, nums, !!w.sub, free, last.example]), `<h3 class="h3 sub-h">${T('Plot')}</h3><figure class="plate result-plate"><div class="plot-host sta-fig"><p class="ph">${T('Drawing the plot…')}</p></div></figure>
      <div class="tools sta-files">${['png', 'svg', 'pdf', 'tiff'].map(f => `<button class="btn sm" type="button" data-fig="${f}"${free}>${f.toUpperCase()}</button>`).join('')}</div>
      <details class="cv-why sta-look"><summary>${T('Change the plot')}</summary><div class="cv-row">${id === 'desc' && nums.length > 1 ? choose('Column', 'data-at', nums, at) : ''}${k.length > 1 ? choose('Kind of plot', 'data-kind', k.map(x => [x, t(KIND[x])]), kind) : ''}${choose('Colours', 'data-look="colours"', Object.keys(COLOURS).map(x => [x, t(PAINT[x])]), L.colours)}${choose('Size', 'data-look="size"', Object.entries(SIZES).map(([x, s]) => [x, t(s[0])]), L.size)}</div>
      <div class="cv-row">${[['title', 'Title'], ['x', 'Name of the horizontal axis'], ['y', 'Name of the vertical axis']].map(([x, l]) => `<div class="f cv-f"><label><span>${T(l)}</span><input type="text" data-look="${x}" value="${esc(L[x])}" dir="auto"></label></div>`).join('')}</div>${w.sub ? `<label class="chk"><input type="checkbox" data-look="result"${L.result ? ' checked' : ''}> ${T('Write the result on the plot')}</label>` : ''}</details>`];
      out.tables = w.tables.map(tableHTML).join('');
      out.files = `<h3 class="h3 sub-h">${T('Take it with you')}</h3><div class="tools sta-files">${tab ? `<button class="btn sm" type="button" data-act="copytable"${free}>${T('Copy the table for Word')}</button>` : ''}<button class="btn sm" type="button" data-act="csv"${free}>${T('Results (CSV)')}</button><button class="btn sm" type="button" data-act="script"${free}>${T('R script')}</button>${last.inp.cols ? `<button class="btn sm" type="button" data-act="data"${free}>${T('Data for the script (CSV)')}</button>` : ''}</div>
      <details class="cv-why"><summary>${T('See the R code')}</summary><pre class="listing code" dir="ltr">${highlight(last.b.script(nameOf(c), figure(c)))}</pre></details>`;
    }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v : one(v)]));
  }
  const NUMS = '.big, .ci, .p, td';
  function paintCard(c) {
    const el = $(`[data-card="${c.uid}"]`); if (!el) return; const head = cardHTML(c), body = el.lastElementChild, tab = c.id === 'table1' || c.id === 'desc'; body.classList.toggle('tab', tab);
    if (el.was !== head) { const f = el.contains(document.activeElement) && document.activeElement.closest('.ws-ch') ? document.activeElement.dataset.act : ''; el.firstElementChild.outerHTML = head; el.was = head; if (f) el.querySelector(`.ws-acts [data-act="${f}"]`)?.focus(); }
    for (const [k, [key, html]] of Object.entries(partsOf(c))) {
      const d = body.querySelector(`[data-part="${k}"]`); if (d.was === key) continue; const before = d.was && [...d.querySelectorAll(NUMS)].map(x => x.textContent), open = [...d.querySelectorAll('details')].map(x => x.open); d.was = key; d.innerHTML = html;
      d.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; }); if (before) { const now = [...d.querySelectorAll(NUMS)]; if (now.length === before.length) now.forEach((x, i) => x.classList.toggle('hit', x.textContent !== before[i])); }
      if (k === 'plot' && c.drawn) show(c);
    }
    status(c);
  }
  // Is the result still right? A dimmed one is being worked out again, or waits for the person.
  function status(c) {
    const el = $(`[data-card="${c.uid}"]`); if (!el) return; const late = old(c) && may(c), say = !late && !c.busy ? '' : byHand(c) && !c.go && !c.busy ? 'Out of date' : 'Updating…', s = el.querySelector('.ws-state');
    el.classList.toggle('late', late || !!c.stop); el.classList.toggle('now', c.uid === st.now); if (s.dataset.say !== say) { s.dataset.say = say; s.innerHTML = say && c.last ? `${say === 'Updating…' ? '<i></i>' : ''}${T(say)}` : ''; }
  }
  // The list of results above them, and what waits for a press.
  function paintLine() {
    const late = byHandList().length, html = `${st.cards.map((c, i) => `<button type="button" class="ws-pill" data-jump="${c.uid}"${c.uid === st.now ? ' aria-current="true"' : ''}>${i + 1}. ${esc(nameOf(c))}</button>`).join('')}<button type="button" class="btn sm quiet" data-act="tests">+ ${T('Add a test')}</button>${st.own && st.cards.some(may) ? `<span class="ws-gap"></span>${late ? act('update', t('Update ({n})', { n: late }), 'primary') : ''}<label class="chk"><input type="checkbox" data-auto${auto() ? ' checked' : ''}> ${T('Update automatically')}</label>` : ''}`;
    const l = $('.ws-list-up'); if (l.was !== html) { const f = l.contains(document.activeElement) ? document.activeElement : null, again = f && (f.dataset.jump ? `[data-jump="${f.dataset.jump}"]` : f.dataset.act ? `[data-act="${f.dataset.act}"]` : '[data-auto]'); l.was = html; l.innerHTML = html; if (again) l.querySelector(again)?.focus(); }
    const n = $('.ws-tab[data-see="out"] small'); n.textContent = st.cards.length > 1 ? st.cards.length : '';
  }
  const byHandList = () => (auto() ? [] : st.cards.filter(c => may(c) && old(c)));
  function mark() { if (!sheet) return; for (const c of st.cards) status(c); paintLine(); const c = cur(), s = $('#sta-stop'); if (s) { const x = c && !old(c) && c.stop ? t(...c.stop) : ''; if (s.textContent !== x) s.textContent = x; } }
  function paintOut() {
    const o = $('.sta-out'), have = new Map([...o.children].map(x => [x.dataset.card, x]));
    if (!st.cards.length) o.innerHTML = `<ol class="ws-start"><li><b>${T('Your table')}</b>${T('Type it, paste it from Excel, or open a file.')}</li><li><b>${T('Your question')}</b>${T('Choose a test, and the columns it should use.')}</li><li><b>${T('Your answer')}</b>${T('The result, a plot and a text for your article appear here.')}</li></ol><div class="tools">${act('tests', 'Choose a test', 'primary')}</div>`;
    else { for (const x of [...o.children]) if (!st.cards.some(c => String(c.uid) === x.dataset.card)) x.remove(); st.cards.forEach((c, i) => { let el = have.get(String(c.uid)); if (!el) { el = document.createElement('article'); el.className = 'ws-card'; el.dataset.card = c.uid; el.setAttribute('aria-labelledby', `ws-c${c.uid}`); el.innerHTML = `<header></header><div class="ws-cb">${['note', 'bar', 'article', 'checks', 'plot', 'tables', 'files'].map(p => `<section data-part="${p}"></section>`).join('')}</div>`; } if (o.children[i] !== el) o.insertBefore(el, o.children[i] || null); el.classList.toggle('shut', !!c.shut); paintCard(c); }); }
    mark();
  }

  // The plot's names: what was typed, or what the columns are called.
  const column_ = c => { const nums = c.last.b.facts.vars?.map((v, i) => [i, v.name, v.kind]).filter(v => v[2] !== 'count') || []; return { nums, at: nums.some(v => v[0] === c.at) ? c.at : nums[0]?.[0] }; };   // one column is drawn for the descriptives
  function figure(c) {
    const { last } = c; if (!last?.kinds.length) return null; const { id, names, b } = last, L = c.look, k = last.kinds, kind = k.includes(c.kind) ? c.kind : k[0], [, w, h] = SIZES[L.size], { nums, at } = column_(c);
    const y = id === 'desc' ? nums.find(v => v[0] === at)[1] : names.y || '', people = t('Number of people'), normal = t('Expected if normal'), g = names.g || (id === 'desc' ? b.facts.by : '') || '';
    const axis = { box: [g, y], violin: [g, y], box1: [g, y], pbox: ['', ''], lines: ['', ''], means: [g, y ? t('{y}, mean and 95% CI', { y }) : t('Mean and 95% CI')], qq: [normal, y], qq1: [normal, y], dqq: [normal, t('The change')], dhist: [t('The change'), people], hist: [y, people], dodge: [g, t('Percentage of the group')], stack: [g, t('Percentage of the group')], twice: ['', b.facts.ys ? `${b.facts.ys[0]}, %` : ''], fit: [names.x, y], points: [names.x, y] }[kind];
    return { kind, at, title: L.title, sub: L.result && kind !== 'qq' && kind !== 'qq1' && kind !== 'dqq' ? bare(said(c).sub) : '', x: L.x || bare(axis[0]), y: L.y || bare(axis[1]), legend: names.y, colours: L.colours, w, h };
  }
  function request(c) { const p = figure(c); if (p) for (const k of ['title', 'sub', 'x', 'y', 'legend']) if (/[\u0590-\u08ff]/.test(p[k])) p[k] = `\u202b${p[k]}\u202c`; return p; }   // Arabic is read from the right inside the plot too
  const callOf = c => { const p = request(c); return p ? c.last.b.draw(p) : ''; };
  async function draw(c) {
    const p = request(c), call = p ? c.last.b.draw(p) : ''; if (!p) { c.call = call; c.drawn = null; return; } let r; $(`[data-card="${c.uid}"] [data-part="plot"]`)?.classList.add('busy');
    try { await packages(['ggplot2']); r = await svg(call, p.w, p.h); } catch (e) { r = { ok: false, error: e?.message }; }
    if (!alive(c) || !c.last?.b || callOf(c) !== call) return; c.call = call; c.drawn = r.ok ? { svg: r.value, size: r.size, call, label: `${nameOf(c)}: ${t(KIND[p.kind])}` } : { error: r.error }; paintCard(c); show(c);
  }
  function show(c) { const f = $(`[data-card="${c.uid}"] .sta-fig`), d = c.drawn; if (!f || !d) return; f.closest('[data-part]').classList.remove('busy'); if (d.error !== undefined) { f.innerHTML = `<p class="ph">${T('The plot could not be drawn.')} ${esc(d.error)}</p>`; return; } d.svg = mount(f, d.svg, d.size, d.label) || d.svg; f.closest('.result-plate').style.maxWidth = `${Math.round(d.size.w * 118)}px`; }

  // ---- drawing the page
  const listHTML = () => SETS.map(g => `<section><p class="tg-h">${T(g)}</p><div class="cv-menu">${TESTS.filter(x => x.set === g).map(x => `<button type="button" data-test="${x.id}"><span>${T(x.name)}</span><small>${T(x.sub)}</small></button>`).join('')}</div></section>`).join('');
  function paintForm(to) { const c = cur(); $('.sta-test').innerHTML = c ? formHTML(c) : `<h2>${T('Choose a test')}</h2><div class="ws-list cv">${listHTML()}</div>`; if (to) $(to)?.focus(); }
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
      <p class="ws-plan">${T('Anyone can run the published examples. Running tests on your own data comes with the Researcher plan.')}</p>
      <div class="ws-tabs seg" role="group" aria-label="${T('Statistics')}">${[['data', 'Data'], ['test', 'Test'], ['out', 'Results']].map(([v, l]) => `<button class="ws-tab" type="button" data-see="${v}">${T(l)}${v === 'out' ? '<small></small>' : ''}</button>`).join('')}</div>
      <section class="ws-left"><div class="ws-bar"><div class="ws-switch seg" role="group" aria-label="${T('Left side')}"><button type="button" data-left="data">${T('Data sheet')}</button><button type="button" data-left="test">${T('Test and choices')}</button></div>${wide('left')}</div>
        <div class="ws-data"><div class="ws-top"></div><div class="sh"></div><div class="ws-foot"></div></div><div class="ws-test sta-test"></div></section>
      <div class="ws-line" role="separator" tabindex="0" aria-orientation="vertical" aria-valuemin="35" aria-valuemax="65" aria-label="${T('Width of the two sides')}" title="${T('Drag to make a side wider. Press twice for the usual width.')}"></div>
      <section class="ws-right" aria-label="${T('Results')}"><div class="ws-bar"><h2>${T('Results')}</h2>${wide('out')}</div><div class="ws-list-up" role="group" aria-label="${T('Results')}"></div><p class="sr" role="status" id="sta-say"></p><div class="ws-out sta-out" tabindex="0"></div></section>
      </div><dialog class="ws-tests" aria-labelledby="ws-tests-h"><div class="ws-tests-top"><h2 id="ws-tests-h">${T('Choose a test')}</h2><button class="ic" type="button" data-act="shut" aria-label="${T('Close')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button><input type="search" id="ws-find" placeholder="${T('Search, such as paired or chi')}" aria-label="${T('Search for a test')}"></div>
        <div class="ws-list cv">${listHTML()}<p class="hint" id="ws-none" hidden>${T('No test has that word.')}</p></div></dialog>
      <dialog class="ws-ask" aria-labelledby="ws-ask-h"><h2 id="ws-ask-h">${T('Keep your tests?')}</h2><p>${T('They can run again on the new table. Columns are found by their names.')}</p><div class="tools"><button class="btn primary" type="button" data-ask="keep">${T('Replace the data and run them again')}</button><button class="btn" type="button" data-ask="fresh">${T('Start fresh')}</button><button class="btn quiet" type="button" data-ask="">${T('Cancel')}</button></div></dialog>`;
    sheet = initSheet({ box: $('.sh'), t, rtl: () => document.documentElement.dir === 'rtl', changed, fresh: () => !!st.sample, whole: rows => load({ ...sheet.table.src, name: st.own?.name, book: [{ rows }], at: 0 }), head: i => { if (st.own) column.open(i); else sheet.focus(); }, leave: () => $('.ws-foot button').focus() }); column = initColumn({ host, t, sheet: () => sheet });
    if (table) sheet.load(table); if (st.own) read(); split(st.split ?? 45); maximize(st.max); paintData(); paintForm(); paintOut(); show_(st.view);
  }
  const address = () => { const c = cur(); if (c?.asked && host.offsetParent) history.replaceState(history.state, '', `#stats/${c.id}`); };
  // The card whose choices stand on the left.
  function pick(c, { to, scroll = true } = {}) {
    st.now = c?.uid ?? 0; address(); if (st.sample) sample(); paintData(); paintForm(to); paintOut(); refresh();
    if (scroll && c) { const o = $('.sta-out'), el = $(`[data-card="${c.uid}"]`), soft = matchMedia('(prefers-reduced-motion:no-preference)').matches ? 'smooth' : 'auto'; if (el?.offsetParent) { if (getComputedStyle(o).overflowY === 'visible') el.scrollIntoView({ block: 'start', behavior: soft }); else o.scrollTo({ top: el.offsetTop - o.offsetTop - 14, behavior: soft }); } }
  }
  // Another test, in a card of its own. The example that was there from the start makes room for the first test the person chooses.
  function add(id, more = {}, { after = null, ...o } = {}) {
    const c = make(id, { asked: true, ...more }), first = st.cards.length === 1 && !st.cards[0].asked ? 0 : -1, at = after ? st.cards.indexOf(after) + 1 : st.cards.length;
    if (first === 0 && !after) st.cards = [c]; else st.cards.splice(at, 0, c); pick(c, o); return c;
  }
  const landing = () => { if (!st.cards.length && !st.own) st.cards = [make('t2')]; if (!cur()) st.now = st.cards.at(-1)?.uid ?? 0; };

  // ---- the person's table
  const read = () => { const s = sheet.table, v = sheet.view, kept = st.own && st.cards.some(c => mode(c) === 'data'); if (s !== st.sample) st.sample = null; st.own = (v.cols.length || kept) && !st.sample ? { name: s.src?.name, cols: v.cols, n: v.n, out: v.out } : null; };
  // The example of this test, on the sheet. The first change to it makes it a table of the person's own.
  function sample() { const id = cur()?.id || 't2'; if (EG[id][0] === 'approval' || (st.sample && st.sample.of === EG[id][0] && sheet.table === st.sample)) return; st.sample = { ...fromRows(example(EG[id][0], t), sheet.nameOf, true), of: EG[id][0] }; sheet.load(st.sample); read(); }
  // After every edit: the cards that use what changed are worked out again (refresh).
  function changed(now, was) {
    const had = !!st.own; read(); st.why = '';
    if (had) now.cols.forEach((c, i) => { const o = was.cols[i]; if (!o || o.name === c.name || o.cells !== c.cells || now.cols.some(x => x.name === o.name)) return; const swap = n => (n === o.name ? c.name : n); for (const { pick: p, opts } of st.cards) { for (const k in p) p[k] = Array.isArray(p[k]) ? p[k].map(swap) : swap(p[k]); if (opts.median) opts.median = opts.median.map(swap); } });
    if (had !== !!st.own) { st.cards = st.cards.filter(c => (mode(c) === 'paper' ? c.mine : st.own && c.asked)); for (const c of st.cards) if (mode(c) === 'data') Object.assign(c, { pick: {}, by: new Set(), opts: {}, done: false, last: null, drawn: null, call: null, sig: null }); landing(); paintOut(); }
    paintData(); paintForm(); refresh(now.cols === was.cols ? 150 : 300);
  }
  // Another table in the place of this one. fresh: without the tests either.
  function load(src, { head, fresh = false } = {}) {
    const was = sheet.table, had = !!st.own, cards = st.cards, now = st.now; let s = { ...fromRows(src.book[src.at].rows, sheet.nameOf, head), src }; if (fresh) { st.cards = cards.filter(c => mode(c) === 'paper' && c.mine); landing(); } else if (had) s = carry(was, s);
    sheet.commit(s); if (fresh) pick(cur(), { scroll: false }); show_('data'); if (had) toast(t(fresh ? 'The new table is in place.' : 'The new table is in place. The columns kept their choices.'), { label: t('Undo'), fn: () => { if (fresh) { st.cards = cards; st.now = now; } sheet.undo(); pick(cur(), { scroll: false }); } });
  }
  const ask = () => new Promise(res => { const d = $('.ws-ask'); d.returnValue = ''; d.addEventListener('close', () => res(d.returnValue), { once: true }); d.showModal(); });
  async function openFile(f) {
    try { const book = (await readFile(f.name, await f.arrayBuffer(), { lang: lang() })).filter(s => !s.hidden && s.rows.length); if (!book.length) throw { why: 'empty' }; const keep = st.own && st.cards.some(c => mode(c) === 'data') ? await ask() : 'keep'; if (keep) load({ name: f.name, book, at: 0 }, { fresh: keep === 'fresh' }); }
    catch (e) { st.why = t(WHY[e?.why] || WHY.kind); paintData(); }
  }
  async function pasteFrom() {
    let s = ''; try { s = await navigator.clipboard.readText(); } catch { /* not allowed: the keys do it */ }
    if (!s.trim() || !sheet.paste(s)) { sheet.focus(); toast(t('Copy your table, then press Ctrl+V here (⌘V on a Mac).')); }
  }
  function forget() { st.own = st.sample = null; st.cards = st.cards.filter(c => c.mine && mode(c) === 'paper'); st.why = ''; sheet?.load(empty(sheet.nameOf)); landing(); }

  // ---- what people do
  const small = matchMedia('(max-width:899px)'), set = (o, path, v) => { const l = path.split('.'), end = l.pop(); l.reduce((x, k) => x[k], o)[end] = v; };
  host.addEventListener('change', e => {
    const x = e.target, d = x.dataset, c = of(x), o = c?.opts;
    if (x.matches('[data-file]')) { const f = x.files[0]; x.value = ''; if (f) openFile(f); return; }
    if ('sheet' in d) return load({ ...sheet.table.src, at: +x.value });
    if ('head' in d) return sheet.commit(promote(sheet.table, x.checked, sheet.nameOf));
    if ('auto' in d) { st.auto = x.checked; paintForm(); paintOut(); return refresh(); }
    if (d.pick) { c.pick[d.pick] = x.value === '' ? null : cols(c)[x.value].name; c.by.add(d.pick); if (d.pick === 'g') delete o.first, delete o.second; if (d.pick === 'y' || d.pick === 'before') delete o.event; paintForm(`[data-pick="${d.pick}"]`); return refresh(); }
    if (d.var !== undefined) { const i = +d.var, now = picks(c).vars; c.pick.vars = (x.checked ? [...now, i] : now.filter(j => j !== i)).sort((a, b) => a - b).map(j => cols(c)[j].name); paintForm(`[data-var="${i}"]`); return refresh(); }
    if (d.median !== undefined) { o.median = (o.median || []).filter(n => n !== d.median); if (x.value) o.median.push(d.median); return refresh(); }
    if (d.opt && d.opt !== 'mu') {
      const was = options(c); o[d.opt] = x.type === 'checkbox' ? x.checked : x.value;
      if (['first', 'second'].includes(d.opt)) { const other = d.opt === 'first' ? 'second' : 'first'; o[other] = was[other] === x.value ? was[d.opt] : was[other]; paintForm(`[data-opt="${d.opt}"]`); }
      return refresh();
    }
    if (d.kind !== undefined) c.kind = x.value; else if (d.at !== undefined) c.at = +x.value; else if (d.look === 'result') c.look.result = x.checked; else if (d.look && x.tagName === 'SELECT') c.look[d.look] = x.value; else return; refresh();
  });
  host.addEventListener('input', e => {
    const x = e.target, d = x.dataset, c = of(x);
    if (x.id === 'ws-find') return find(x.value); if (d.n) { touch(c); set(paper(c), d.n, x.value); refresh(300); } else if (d.opt === 'mu') { c.opts.mu = x.value; refresh(300); } else if (d.look && x.type === 'text') { c.look[d.look] = x.value; refresh(150); }
  });
  const bare_ = s => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
  function find(v) { const w = bare_(v.trim()); let any = false; for (const b of host.querySelectorAll('.ws-tests [data-test]')) { const X = testOf(b.dataset.test), hit = !w || [X.name, X.sub, LEAD[X.id], X.set].some(s => bare_(`${s} ${t(s)}`).includes(w)); b.hidden = !hit; any ||= hit; } for (const g of host.querySelectorAll('.ws-tests section')) g.hidden = !g.querySelector('button:not([hidden])'); $('#ws-none').hidden = any; }
  host.addEventListener('keydown', e => {
    const x = e.target, grid = x.closest('.sta-grid'), by = e.shiftKey ? -1 : 1; if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || x.closest('.sh, .sh-col')) return;
    if (x.matches('.ws-line')) { const side = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (side) { e.preventDefault(); split(st.split + side * (document.documentElement.dir === 'rtl' ? -1 : 1)); } else if (e.key === 'Home') split(45); return; }
    if (x.id === 'ws-find' && e.key === 'Enter') { e.preventDefault(); $('.ws-tests [data-test]:not([hidden])')?.click(); return; }
    if (!grid) { if (e.key === 'Enter' && x.matches('.sta-form input[type=text]')) { e.preventDefault(); start(cur()); } return; }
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
  const mayTake = c => c.last?.b && (c.last.example || allow('stats'));
  const file = c => `pooled-${testOf(c.id).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const resultCSV = w => { const q = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v), safe = v => bare(v).replace(/^(?=[=@\t])/, "'"); return '\ufeff' + [...(w.big ? [[w.label, w.big + (w.unit ? ` ${w.unit}` : ''), w.ci, w.note], []] : []), ...w.tables.flatMap(x => [[x.title], x.head, ...x.rows, ...(x.foot ? [[x.foot]] : []), []])].map(r => r.map(v => q(safe(v))).join(',')).join('\r\n'); };
  async function copyTable(c) {
    const w = said(c), cell = (tag, v, j) => `<${tag} style="padding:2px 8px;text-align:${j ? 'center' : 'start'}">${esc(bare(v))}</${tag}>`, line = 'border-top:1px solid;border-bottom:1px solid';
    const html = w.tables.map(x => `<p><b>${esc(x.title)}</b></p><table dir="${lang() === 'ar' ? 'rtl' : 'ltr'}" style="border-collapse:collapse;border-bottom:1px solid"><thead style="${line}"><tr>${x.head.map((v, j) => cell('th', v, j)).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => cell('td', v, j)).join('')}</tr>`).join('')}</tbody></table>${x.foot ? `<p>${esc(x.foot)}</p>` : ''}`).join(''), text = w.tables.map(x => [x.head, ...x.rows].map(r => r.map(bare).join('\t')).join('\n')).join('\n\n');
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]); toast(t('Copied to the clipboard')); } catch { copy(text); }
  }
  // Enter, or the button where results wait for one.
  function start(c) { if (!c || (!isExample(c) && !allow('stats'))) return; c.go = true; refresh(); if (byHand(c)) show_('out'); }
  host.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return; const d = b.dataset, c = of(b);
    if (d.see) return show_(d.see); if (d.left) return show_(d.left); if (d.max) return maximize(st.max === d.max ? '' : d.max); if (b.closest('.sh, .sh-col')) return;
    if ('ask' in d) return $('.ws-ask').close(d.ask);
    if (d.test) { $('.ws-tests').close(); show_('test'); return void add(d.test, {}, { to: '[data-act="tests"]' }); }
    if (d.jump) { const to = st.cards.find(x => x.uid === +d.jump); if (st.view !== 'out' || !small.matches) show_(small.matches ? 'out' : 'test'); return pick(to); }
    if (d.repick) { show_('test'); return pick(c, { to: `[data-pick="${d.repick}"]`, scroll: false }); }
    // The other test for the same columns, beside this one: names of columns that fit there too are kept.
    if (d.go) { const same = testOf(d.go).paper === testOf(c.id).paper && c.mine && mode(c) === 'paper'; return void add(d.go, { pick: { ...c.pick }, by: new Set(c.by), opts: { ...c.opts }, look: { ...c.look }, ...(mode(c) === 'paper' && testOf(d.go).paper && { mode: 'paper' }), ...(same && { paper: structuredClone(paper(c)), mine: true }) }, { after: c }); }
    if (d.mode) { c.mode = d.mode; c.asked = true; return pick(c, { to: `[data-mode="${d.mode}"]`, scroll: false }); }
    if (d.less) { touch(c); const v = paper(c), i = +d.i; if (d.less === 'row') { v.rows.splice(i, 1); v.cells?.splice(i, 1); } else { v.cols.splice(i, 1); v.cells.forEach(r => r.splice(i, 1)); } paintForm('[data-act="wipe"]'); return refresh(); }
    if (d.fig) { if (!c.drawn?.svg || !mayTake(c)) return; b.disabled = true; try { await download(c.drawn, file(c), d.fig); } finally { b.disabled = false; } return; }
    const at = st.cards.indexOf(c), swap = by => { const o = $('.sta-out'), top = b.getBoundingClientRect().top; [st.cards[at], st.cards[at + by]] = [st.cards[at + by], c]; paintOut(); const to = $(`[data-card="${c.uid}"] [data-act="${d.act}"]:not([disabled])`) || $(`[data-card="${c.uid}"] [data-act="edit"]`); to.focus({ preventScroll: true }); o.scrollTop += to.getBoundingClientRect().top - top; };
    switch (d.act) {
      case 'paste': return pasteFrom();
      case 'undo': case 'redo': sheet[d.act](); return ($(`[data-act="${d.act}"]:not([disabled])`) || $('.sh-in')).focus();
      case 'out': return sheet.outSelected();
      case 'risky': return sheet.commit(dropColumns(sheet.table, st.own.cols.filter(x => x.auto && (x.personal || x.type === 'id')).map(x => x.at), sheet.nameOf));
      case 'sample': st.sample = true; if (!c || EG[c.id][0] === 'approval') { landing(); st.now = st.cards.find(x => EG[x.id][0] !== 'approval')?.uid ?? 0; } return pick(cur(), { scroll: false });
      case 'blank': case 'clear': forget(); pick(cur(), { scroll: false }); return sheet.focus();
      case 'paper': show_('test'); if (c && isExample(c) && testOf(c.id).paper) { c.mode = 'paper'; c.asked = true; return pick(c, { to: '[data-n]' }); } return void add('t2', { mode: 'paper' }, { to: '[data-n]' });
      case 'tests': $('#ws-find').value = ''; find(''); $('.ws-tests').showModal(); return;
      case 'shut': return $('.ws-tests').close();
      case 'run': return start(c);
      case 'update': for (const x of byHandList()) x.go = true; return refresh();
      case 'edit': show_('test'); return pick(c, { to: small.matches ? undefined : '#sta-h', scroll: false });
      case 'twin': return void add(c.id, { mode: c.mode, pick: structuredClone(c.pick), by: new Set(c.by), opts: structuredClone(c.opts), look: { ...c.look }, kind: c.kind, at: c.at, mine: c.mine, paper: c.mine ? structuredClone(c.paper) : null }, { after: c });
      case 'higher': return swap(-1);
      case 'lower': return swap(1);
      case 'fold': c.shut = !c.shut; c.asked = true; paintOut(); return refresh();
      case 'remove': { st.cards.splice(at, 1); if (c === cur()) st.now = (st.cards[at] || st.cards[at - 1])?.uid ?? 0; pick(cur(), { scroll: false }); toast(t('Removed: {name}', { name: nameOf(c) }), { label: t('Undo'), fn: () => { st.cards.splice(at, 0, c); c.sig = null; pick(c); } }); return; }
      case 'row': { touch(c); const v = paper(c), n = t('Group {n}', { n: v.rows.length + 1 }); if (v.cells) { v.rows.push(n); v.cells.push(v.cols.map(() => '')); } else v.rows.push([n, '', '', '']); paintForm(`[data-n="rows.${v.rows.length - 1}${v.cells ? '' : '.0'}"]`); return refresh(300); }
      case 'col': { touch(c); const v = paper(c); v.cols.push(t('Answer {n}', { n: v.cols.length + 1 })); v.cells.forEach(r => r.push('')); paintForm(`[data-n="cols.${v.cols.length - 1}"]`); return refresh(300); }
      case 'wipe': touch(c); if (c.id === 't1') c.opts.mu = ''; c.paper = emptied(paperEG(t)[c.id]); paintForm('[data-n]'); return refresh(300);
      case 'example': c.mine = false; c.paper = null; c.opts = {}; return pick(c, { to: '[data-act="wipe"]', scroll: false });
      case 'copy': return copy(bare(said(c).article.replace(/\u2066([^\u2066-\u2069]*)\u2069/g, '\u200e$1\u200e')));   // marks that Word knows keep a minus sign in its place
      case 'copytable': return mayTake(c) && copyTable(c);
      case 'csv': return mayTake(c) && save(`${file(c)}.csv`, resultCSV(said(c)), 'text/csv');
      case 'script': return mayTake(c) && save(`${file(c)}.R`, c.last.b.script(nameOf(c), figure(c)), 'text/plain', `${file(c)}.R.txt`);
      case 'data': return mayTake(c) && save('data.csv', dataCSV(c.last.inp.cols), 'text/csv');
    }
  });

  let first = true;
  return {
    show(id) {
      if (first) { first = false; st.cards = [make(testOf(id) ? id : 't2', { asked: !!testOf(id) })]; st.now = st.cards[0].uid; if (testOf(id)) st.view = st.left = 'test'; page(); return refresh(); }
      if (testOf(id) && id !== cur()?.id) { show_('test'); const c = st.cards.find(x => x.id === id); if (c) pick(c); else add(id); } else refresh();
    },
    redraw() { if (first) return; today.birth = today.weight = null; for (const c of st.cards) if (!c.mine) c.paper = null; const eg = !!st.sample; page(eg ? null : sheet.table); if (eg) { st.sample = true; sample(); paintData(); paintForm(); } refresh(); },
    plan() { if (!first) { paintForm(); paintOut(); refresh(); } },
    clear() { st.own = st.sample = null; st.cards = []; st.auto = null; st.view = st.left = 'data'; first = true; clearTimeout(timer); sheet = null; host.innerHTML = ''; },
    state: st,
  };
}
