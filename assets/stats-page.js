// The Statistics page. On the left the person's own table (stats-sheet.js, stats-column.js) or one test's choices, on the right its result;
// on a phone one of the three at a time. Until there is a table, every test shows a published example.
// Results are cards: each keeps its own test, columns and choices, and works itself out again when one of them, or a column it uses, changes.
// The numbers come from stats.js, the words from stats-text.js. The table stays in this browser's memory: it is not saved and not sent.
import { readData, column as columnOf, canGroup, pair, retype, TESTS, SETS, testOf, dataCSV, together, COLOURS, LAYERS_OF, kindsOf, build, isBlank, wideNames } from './stats.js';
import { example, source, short, ORDER } from './stats-examples.js';
import { shapeHTML } from './stats-guide.js';
import { SAYS, snap, mark as light, wipe as unlight } from './stats-mark.js';
import { STATS_TOURS, PATIENTS, SLIP, FAR } from './stats-tours.js';
import { words, wordsMany, unitOf } from './stats-text.js';
import { LEAD, advise, isTimes, ordered } from './stats-choose.js';
import { readFile, WHY } from './xlsx.js';
import { initSheet, empty, fromRows, put, addColumn, promote, carry, dropColumns, setColumn, cellsOf, SIGN, KINDS } from './stats-sheet.js';
import { initColumn } from './stats-column.js';
import { initMake } from './stats-make.js';
import { studies, initSend, toWord, bundle } from './stats-take.js';
import { recipe, filterText } from './stats-calc.js';
import { isModel, LISTS, packagesOf, happened } from './stats-models.js';
import { modelForm } from './stats-models-form.js';
import { takes, weightOf } from './stats-agree.js';
import { planForm, planNumbers, PLAN, GOALS } from './stats-agree-form.js';
import { readNumber } from './convert-page.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LABEL = {
  t2: ['Outcome (numbers)', 'Groups'], chi: ['Outcome (answers)', 'Groups'], tpair: ['First measurement', 'Second measurement'], corr: ['First measurement', 'Second measurement'], t1: ['Outcome (numbers)'], binom: ['Outcome (answers)'],
};
const KIND = {
  box: 'Box plot', violin: 'Violin plot', means: 'Means with 95% CI', qq: 'Q-Q plot (is it normal?)', dodge: 'Bars side by side', stack: 'Stacked bars', lines: 'A line for each person', pbox: 'Box plot',
  dhist: 'Histogram of the changes', dqq: 'Q-Q plot of the changes', twice: 'Bars', fit: 'Points with a line', points: 'Points', hist: 'Histogram', bars: 'Bars', violin1: 'Violin plot', share: 'Bar with 95% CI', fitted: 'Seen and expected', pairs: 'Every two columns', heat: 'Coloured table', qq1: 'Q-Q plot (is it normal?)', box1: 'Box plot',
  agree: 'Coloured table', answers: 'Answers of each rater', raters: 'The ratings of each person', ba: 'Bland-Altman plot', same: 'One method against the other', drop: 'Alpha without each question', power: 'Curve by number of people',
  partial: 'Points after the adjustment', roc: 'ROC curve', spread: 'The values of both groups', emm: 'Adjusted for the other columns', rvf: 'Residuals and fitted values', qqr: 'Q-Q plot of the residuals', cook: 'Cook’s distance', odds: 'Ratios with 95% CI', ph: 'Ratios over time', course: 'Means with 95% CI', people: 'A line for each person', surv: 'Survival curves', fell: 'Curves of those who had the event',
};
const PAINT = { colour: 'Colours', one: 'One colour', grey: 'Greys', black: 'Black only' };
const SIZES = { normal: ['Medium', 6, 4.5], wide: ['Wide', 8, 4.5], small: ['One journal column', 3.6, 3.4], square: ['Square', 5, 5], large: ['Large square', 8, 8] };
const PARTS = { violin: 'Violin', box: 'Box', points: 'A point for each person' };
const CORR = [['pearson', 'Pearson’s r'], ['spearman', 'Spearman’s ρ'], ['kendall', 'Kendall’s τ']], FIX = [['', 'Not adjusted'], ['holm', 'Holm’s method'], ['bonferroni', 'Bonferroni’s method']];

// The example of each test: the published table and its columns, by place, and the numbers a paper would give.
const EG = {
  t2: ['birth', { y: 1, g: 0 }], mw: ['birth', { y: 5, g: 2 }], anova: ['birth', { y: 1, g: 3 }], kw: ['birth', { y: 5, g: 3 }], chi: ['birth', { y: 2, g: 0 }], fisher: ['birth', { y: 2, g: 6 }], tpair: ['weight', { before: 1, after: 2 }], wilcox: ['weight', { before: 1, after: 2 }],
  corr: ['birth', { x: 5, y: 1 }], t1: ['birth', { y: 1 }], desc: ['birth', { vars: [1, 4, 3], by: 0 }], table1: ['birth', { vars: [4, 5, 3, 6], by: 0 }], mcnemar: ['approval', {}], cmat: ['birth', { vars: [4, 5, 1] }], binom: ['birth', { y: 2 }], gof: ['birth', { y: 3 }],
  lin: ['birth', { y: 1, x1: [4, 5], x2: [0, 3, 6] }], logit: ['birth', { y: 2, x1: [4, 5, 3, 0, 6] }], roc: ['birth', { x: 5, y: 2 }], pcor: ['birth', { x: 5, y: 1, zs: [4, 3] }],
  km: ['lung', { time: 0, event: 1, g: 3 }], cox: ['lung', { time: 0, event: 1, x1: [2, 3], x2: [4] }], rm: ['jaw', { ms: [1, 2, 3, 4], g: 0 }],
  kappa: ['scans', { ms: [0, 1] }], icc: ['judges', { ms: [0, 1, 2, 3] }], ba: ['flow', { x: 0, y: 1 }], alpha: ['plans', { ms: [0, 1, 2, 3, 4] }], size: ['size', {}],
};
const egOpts = (id, t) => (id === 'lin' || id === 'logit' ? { ref: { [t('Ethnic group')]: t('White') } } : id === 'rm' ? { measure: t('Jaw distance (mm)') } : id === 'alpha' ? { back: [t('Do things half-way'), t('Waste my time')], low: '1', high: '6' } : {});
const COUNTS = ['approval', 'size'];   // examples without a table of people
const paperEG = t => ({
  t2: { rows: [[t('Smoker'), 2771.9, 659.6, 74], [t('Non-smoker'), 3055.7, 752.7, 115]] },
  anova: { rows: [[t('White'), 3102.7, 727.9, 96], [t('Black'), 2719.7, 638.7, 26], [t('Other'), 2805.3, 722.2, 67]] },
  chi: { rows: [t('Smoker'), t('Non-smoker')], cols: [t('Low weight'), t('Normal weight')], cells: [[30, 44], [29, 86]] },
  fisher: { rows: [t('High blood pressure'), t('Normal blood pressure')], cols: [t('Low weight'), t('Normal weight')], cells: [[7, 5], [52, 125]] },
  tpair: { mean: 2.76, sd: 7.98, n: 72 }, t1: { mean: 2944.6, sd: 729.2, n: 189 },
  binom: { name: t('Low weight'), x: 59, n: 189 },
  gof: { rows: [[t('Round and yellow'), 315, 9], [t('Wrinkled and yellow'), 101, 3], [t('Round and green'), 108, 3], [t('Wrinkled and green'), 32, 1]] },
  mcnemar: { names: [t('First survey'), t('Second survey')], cols: [t('Approve'), t('Disapprove')], cells: [[794, 150], [86, 570]] }, size: PLAN,
});
const typed = x => JSON.parse(JSON.stringify(x), (_, v) => (typeof v === 'number' ? String(v) : v));   // as in the boxes
const emptied = x => JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'number' ? '' : v));

export function initStats({ host, t, lang, icon, save, copy, toast, run, packages, svg, mount, download, engine, highlight, allow, has, paidMark, png, send, store }) {
  const $ = s => host.querySelector(s), T = (s, v) => esc(t(s, v)), today = {};
  const egg = id => (today[id] ??= ordered_(id, readData(example(id, t)))), ordered_ = (id, d) => (ORDER[id] ? { ...d, cols: d.cols.map(c => columnOf(c.name, c.raw, { type: 'ordinal', order: ORDER[id].map(x => t(x)) })) } : id === 'judges' ? { ...d, cols: d.cols.map(c => retype(c, 'number')) } : d);
  const st = { cards: [], now: 0, own: null, why: '', left: 'data', view: 'data', sample: null, blank: false, max: '', auto: null };
  // cards: { uid, id, mode, wide, pick, by, opts, paper, mine, look, kind, at, shut, asked, done, …what R said }. now: the card whose choices stand on the left.
  //   pick: the names of its columns; ys: further outcomes; cols: the columns of the groups, when each has its own (wide). of: the outcome whose details are shown. more: "More choices" is open. all: every column is offered.
  //   by: those the person chose. mine: the numbers for a paper are the person's own. asked: the person chose this test. done: it has had a result.
  //   sig: what the result was made from. last: the result. stop: why it cannot run. ran: for which kinds of data (data, paper) the person has pressed Run; until then nothing runs, afterwards changes do by themselves. go: pressed, or R was restarted, and not worked out yet. drawn, call: the plot, and the R that drew it.
  //   seeded: the example whose own question its columns were chosen for. none: every box for a paper's numbers is empty.
  //   hint: the choice just made, with the result as it stood before it. fresh: the same once its result is there: what it added is marked. marks: the marked parts.
  // left, view: what the left side shows, and what a phone shows. sample: the example's table while it stands on the sheet, untouched. blank: the person emptied the sheet, so no example is put there.
  // own: the table once it is the person's. own.of: it began as this example. own.pure: only its columns and rows were set, every value is still the published one, so it stays an example (free, with its source).
  // auto: results update by themselves (null: by the size of the table).
  let sheet = null, column = null, maker = null, sender = null, count = 0;
  const cur = () => st.cards.find(c => c.uid === st.now), of = el => st.cards.find(c => c.uid === +el.closest('[data-card]')?.dataset.card) || cur();
  const LOOK = { colours: 'colour', size: 'normal', title: '', x: '', y: '', result: true };
  const make = (id, more = {}) => ({ uid: ++count, id, pick: {}, by: new Set(), ran: new Set(), opts: {}, look: { ...LOOK, colours: cur()?.look.colours ?? LOOK.colours, size: id === 'cmat' ? 'large' : cur()?.look.size ?? LOOK.size }, at: 0, ...more });

  const mode = c => (testOf(c.id).plan ? 'paper' : testOf(c.id).paper && (c.mode ?? (c.id === 'mcnemar' && !st.own ? 'paper' : 'data'))) === 'paper' ? 'paper' : 'data';
  const cols = c => (st.own ? st.own.cols : COUNTS.includes(EG[c.id][0]) ? [] : egg(EG[c.id][0]).cols);
  const isExample = c => (mode(c) === 'paper' ? !c.mine : !st.own || st.own.pure), setOf = c => (mode(c) === 'paper' ? (c.id === 'gof' ? 'peas' : EG[c.id][0]) : st.own ? st.own.of : EG[c.id][0]);   // setOf: the example a card shows
  const paper = c => (c.paper ??= typed(paperEG(t)[c.id]));
  const touch = c => { if (c.id === 't1') c.opts.mu ??= options(c).mu; if (c.id === 'binom') c.opts.share ??= options(c).share; c.mine = true; };
  const fits = (kind, c) => (kind === 'scores' || kind === 'answers' ? takes(kind, c) : kind === 'nums' ? c.type === 'number' : kind === 'terms' ? c.type === 'number' || canGroup(c) : kind === 'num' ? c.type === 'number' : kind === 'rank' ? c.type === 'number' || c.ranks : kind === 'any' ? c.type !== 'id' && c.levels.length > 0 : canGroup(c));

  // Columns are remembered by name, so that taking one out or reading another sheet keeps the choices that still make sense. What the person
  // chose, and what a result was made with, is never changed for them: lost names a column that is gone or now holds something else.
  const place_ = (c, n) => { const i = c.findIndex(x => x.name === n); return i < 0 ? undefined : i; }, counter = x => x.type === 'number' && x.nums.length > 2 && x.nums.every((v, i) => v !== null && (i === 0 || v === x.nums[i - 1] + 1));   // 1, 2, 3…: a number for each person
  const several = c => testOf(c.id).many && mode(c) === 'data', numeric = c => cols(c).map((x, i) => i).filter(i => fits('num', cols(c)[i]) && !cols(c)[i].personal && !counter(cols(c)[i]));
  // Do the groups stand in separate columns? Without a word from the person: when no column holds groups.
  const apart = c => several(c) && !!st.own && (c.wide ?? (!cols(c).some(canGroup) && numeric(c).length > 1));
  function widePicks(card) {
    const c = cols(card), two = testOf(card.id).two, names = card.pick.cols;
    if (names) { const at = names.map(n => place_(c, n)), i = names.findIndex((n, k) => n && (at[k] === undefined || !fits('num', c[at[k]]))); return { cols: at, ...(i >= 0 && { lost: [{ k: 'cols', name: names[i], kind: at[i] !== undefined && 'num' }] }) }; }
    const free = numeric(card).map(i => c[i].name), kin = free.map((a, i) => [a, ...free.slice(i + 1).filter(b => wideNames([a, b]).y)]).sort((a, b) => b.length - a.length)[0] || []; let l = kin.length > 1 ? kin : two ? (free.length === 2 ? free : []) : free.length <= 6 ? free : [];
    if (two) l = l.slice(0, 2); if (l.length < 2 || isTimes(wideNames(l).groups)) return { cols: two ? [undefined, undefined] : [] }; card.pick.cols = two ? ordered(l) : l; return widePicks(card);
  }
  // Columns that look like the same measurement at three times or more.
  const kin = card => { const free = numeric(card).map(i => cols(card)[i].name), l = free.map((a, i) => [a, ...free.slice(i + 1).filter(b => wideNames([a, b]).y)]).sort((a, b) => b.length - a.length)[0] || []; return l.length > 2 ? l : []; };
  // Columns that look like the same thing, given by several raters or asked in one list of questions: they share a word, or their answers.
  const mates = card => {
    const kind = testOf(card.id).needs.ms, l = cols(card).filter(x => takes(kind, x) && !x.personal && !counter(x)), said = x => (kind === 'answers' ? x.levels : [Math.min(...x.nums.filter(v => v !== null)), Math.max(...x.nums.filter(v => v !== null))]).join('\n');
    const same = card.id === 'icc' ? () => false : (a, b) => said(a) === said(b), best = l.map((a, i) => [a, ...l.slice(i + 1).filter(b => wideNames([a.name, b.name]).y || same(a, b))]).sort((a, b) => (kind === 'answers' && takes('scores', a[0]) - takes('scores', b[0])) || b.length - a.length).find(x => x.length > 1) || []; return best.length >= (card.id === 'alpha' ? 3 : 2) ? best.map(x => x.name).slice(0, 12) : [];
  };
  const TIME = /(?<!\p{L})(time|days?|weeks?|months?|years?|follow|survival|duration|süre|gün|hafta|ay|yıl|takip|زمن|مدة|(ال)?متابعة|أيام|أشهر|سنوات)/iu;
  const prefer = (id, k, free, c) => (['km', 'cox'].includes(id) ? (k === 'time' ? free.find(i => TIME.test(c[i].name) && !/(?<!\p{L})(age|yaş|عمر)/iu.test(c[i].name)) : k === 'event' ? free.find(i => c[i].levels.length === 2 && c[i].levels.some(l => happened([l, 'x']) === l && happened(['x', l]) === l)) ?? free.find(i => c[i].levels.length === 2) : undefined) : ['logit', 'roc'].includes(id) && k === 'y' ? free.find(i => c[i].levels.length === 2) : undefined);
  // On an example, the columns of its own question are chosen first; the person can change them like any others.
  function seed(card) { const [id, at] = EG[card.id], c = cols(card); if (card.seeded === id || !c.length) return; card.pick = Object.fromEntries(Object.entries(at).map(([k, v]) => [k, Array.isArray(v) ? v.map(i => c[i].name) : c[v].name])); card.by = new Set(Object.keys(at)); card.seeded = id; }
  // The choices that belong to the example's own question, such as the weight its mean is compared with.
  const egStart = card => { const { id } = card, first = mode(card) === 'paper' || (EG[id][1].y !== undefined && card.pick.y === egg(EG[id][0]).cols[EG[id][1].y].name); return { ...(id === 't1' && { mu: first ? '3000' : '' }), ...(id === 'binom' && { share: first ? '25' : '' }), ...egOpts(id, t) }; };
  const withEg = card => { const a = egStart(card), o = card.opts; return { ...a, ...o, ...((a.ref || o.ref) && { ref: { ...a.ref, ...o.ref } }) }; };
  function picks(card) {
    if (!st.own) seed(card); if (apart(card)) return widePicks(card);
    const c = cols(card), T0 = testOf(card.id), names = card.pick, lost = [];
    const taken = new Set(), place = n => place_(c, n), out = {}, some = T0.id === 'cmat' ? 'rank' : 'any';
    // The same thing measured twice: two columns that share their first word (Pain before, Pain after), and for answers also the same two answers.
    const alike = (a, b, kind) => { const w = x => x.name.toLowerCase().match(/^\p{L}+/u)?.[0]; return w(a) && w(a) === w(b) && (kind !== 'grp' || a.levels.join('\n') === b.levels.join('\n')); };
    const both = ['chi', 'fisher'].includes(T0.id);   // the groups and the outcome are the same kind of column: most people write down who was treated before what happened. Guessed anew until it runs, for while a table is typed its second column can be ready first
    for (const [k, kind] of Object.entries(T0.needs).sort(([a], [b]) => (both ? (b === 'g') - (a === 'g') : 0))) {
      if (LISTS.includes(k)) {   // several columns in the order they were added; one that is gone stops the result, for the others would mean something else without it
        const l = names[k] || (k !== 'ms' ? [] : T0.id === 'rm' ? kin(card) : mates(card)), i = l.map(place); out[k] = i.filter(x => x !== undefined); const bad = l.findIndex((_, j) => i[j] === undefined || !fits(kind.replace('?', ''), c[i[j]])); if (bad >= 0) lost.push({ k, name: l[bad], kind: i[bad] !== undefined && (kind === 'answers' ? 'grp' : 'num') }); else out[k].forEach(x => taken.add(x)); continue;
      }
      if (kind === 'any') continue; const real = kind.replace('?', ''), was = place(names[k]), firm = card.done || card.by.has(k);
      if (was !== undefined && fits(real, c[was]) && (firm || !both)) { out[k] = was; taken.add(was); continue; }
      if (firm && names[k]) { lost.push({ k, name: names[k], kind: was !== undefined && real }); continue; }
      if (k === 's' || k === 'w' || (k === 'g' && T0.id === 'rm') || (kind.endsWith('?') && k in names)) continue;   // layers and counts are only what the person says
      const free = c.map((x, i) => i).filter(i => fits(real, c[i]) && !taken.has(i) && !c[i].personal && !counter(c[i])), best = 'before' in T0.needs ? free.find(i => (k === 'before' ? free : [out.before]).some(j => j !== undefined && (k === 'before' ? j > i : j < i) && alike(c[i], c[j], real))) : prefer(T0.id, k, free, c) ?? (T0.two && real === 'grp' ? free.find(i => c[i].levels.length === 2) : undefined) ?? free.find(i => real !== 'grp' || c[i].type === 'group') ?? free[0];
      if (best !== undefined) { out[k] = best; taken.add(best); names[k] = c[best].name; }
    }
    if (lost.length) out.lost = lost;
    if ('vars' in T0.needs) out.gone = (names.vars || []).filter(n => place(n) === undefined), out.vars = names.vars ? names.vars.map(place).filter(i => i !== undefined && fits(some, c[i])) : c.map((x, i) => i).filter(i => fits(some, c[i]) && i !== out.by && !c[i].personal && !counter(c[i]) && (c[i].type === 'number' || canGroup(c[i]))).slice(0, some === 'rank' ? 6 : 12);
    if (several(card) && names.ys?.length) { const ys = names.ys.map(place); out.gone = names.ys.filter((_, i) => ys[i] === undefined); out.ys = [...new Set([out.y, ...ys])].filter(i => i !== undefined && i !== out.g && fits(T0.needs.y, c[i])); }
    return out;
  }
  function options(card, p = picks(card)) {
    const { id } = card, o = { mu: '', ...(id === 'binom' && { share: '' }), ...((mode(card) === 'paper' ? !card.mine : !st.own) ? withEg(card) : card.opts) }, c = cols(card), levels = ({ levels: l, ordered }) => { const [a, b] = ordered ? [l[1], l[0]] : pair(l), second = l.includes(o.second) ? o.second : b; return { first: l.includes(o.first) && o.first !== second ? o.first : a !== second ? a : l.find(x => x !== second) ?? '', second }; };   // in an order of the person's own, the first is the control
    if (mode(card) === 'data' && ['t2', 'mw', 'chi', 'fisher'].includes(id) && p.g !== undefined) Object.assign(o, levels(c[p.g]));
    if (id === 'km' && p.g !== undefined && c[p.g].levels.length === 2 && !c[p.g].levels.includes(o.second)) o.second = pair(c[p.g].levels)[1];
    if (['km', 'cox'].includes(id) && p.event !== undefined && !c[p.event].levels.includes(o.event)) o.event = happened(c[p.event].levels);
    if (id === 'kappa') o.weight = weightOf(o, (p.ms || []).map(i => c[i]));
    const yes = id === 'mcnemar' ? (p.before === undefined ? [] : c[p.before].levels) : ['chi', 'fisher', 'binom', 'logit', 'roc'].includes(id) && mode(card) === 'data' && p.y !== undefined ? c[p.y].levels : []; if (yes.length && !yes.includes(o.event)) o.event = pair(yes)[0];
    return o;
  }

  // ---- around the sheet
  const act = (name, label, cls = '') => `<button class="btn sm ${cls}" type="button" data-act="${name}">${T(label)}</button>`, ic = (name, label, path, off = '') => `<button class="ic" type="button" data-act="${name}" aria-label="${T(label)}" title="${T(label)}"${off}><svg viewBox="0 0 16 16" aria-hidden="true">${path}</svg></button>`;
  const fileButton = (label, cls = '') => `<label class="btn sm file ${cls}">${T(label)}<input type="file" accept=".xlsx,.csv,.tsv,.txt" data-file></label>`;
  function topHTML() {
    const s = sheet.table, own = st.own, why = `<p class="cv-err" role="alert">${esc(st.why)}</p>`, undo = ic('undo', 'Undo', '<path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 4 0 010 8H7"/>', sheet.undoable ? '' : ' disabled') + ic('redo', 'Redo', '<path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a4 4 0 000 8H9"/>', sheet.redoable ? '' : ' disabled');
    const guide = `<button class="btn sm quiet" type="button" data-tour="st-sheet">${T('Show me how')}</button>`, of = own ? own.of : st.sample?.of;
    if (!own && !of) { const id = cur() && !COUNTS.includes(EG[cur().id][0]) ? EG[cur().id][0] : 'birth'; return `<p class="hint">${T('One row for each person, one column for each thing you measured. Type here, paste from Excel, or drop a file.')}</p>
      <div class="tools ws-chips">${act('paste', 'Paste from Excel', 'primary')}${fileButton('Open an Excel or CSV file')}${act('sample', t('Try an example ({what})', { what: short(id, t) }))}${act('paper', 'Use numbers from a paper')}${sheet.undoable || sheet.redoable ? undo : ''}${guide}</div>${why}`; }
    const pill = of ? `<p class="ws-from"><span class="ws-eg">${T(own && !own.pure ? 'Example data, changed' : 'Example data')}</span><span>${esc(source(of, t))}</span> <button class="linkish" type="button" data-act="blank" title="${T('Empty the sheet for your own data')}">${T('Clear')}</button></p>` : st.tour?.made ? `<p class="ws-from"><span class="ws-eg">${T('Practice data')}</span><span>${T(st.tour.source[0])}</span></p>` : '', has_ = own?.cols || [];
    const book = s.src?.book || [], sheets = book.length > 1 ? `<label class="ws-sheet"><span>${T('Sheet')}</span><select data-sheet>${book.map((b, i) => `<option value="${i}"${i === s.src.at ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>` : '';
    const risky = has_.filter(c => c.auto && (c.personal || c.type === 'id')), bad = has_.filter(c => c.bad.length);
    const who = risky.length ? `<p class="cv-note warn">${risky.length === 1 ? T('“{name}” may show who a person is. No test needs it.', { name: risky[0].name }) : T('{n} columns may show who a person is, and no test needs them: {list}', { n: risky.length, list: risky.slice(0, 6).map(c => c.name).join(', ') + (risky.length > 6 ? '…' : '') })} <button class="linkish" type="button" data-act="risky">${T(risky.length === 1 ? 'Remove this column' : 'Remove these columns')}</button></p>` : '';
    return `${pill}<div class="tools ws-tools">${undo}${ic('out', 'Leave the chosen rows out, or use them again', '<circle cx="8" cy="8" r="6"/><path d="M4 12l8-8"/>')}${ic('cut', 'Delete the chosen rows', '<path d="M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.7 9h6.6l.7-9M6.7 7v4M9.3 7v4"/>')}<label class="chk"><input type="checkbox" data-head${s.named ? ' checked' : ''}> ${T('First row is column names')}</label>${sheets}<span class="ws-gap"></span>${act('paste', 'Paste')}${fileButton('Open a file')}</div><div class="tools ws-tools">${act('calc', 'Compute a column')}${act('recode', 'Group values')}${act('filter', 'Filter rows')}${(s.filters || []).map((f, i) => `<label class="ws-pill ws-sift"><input type="checkbox" data-sift="${i}"${f.on ? ' checked' : ''}><bdi>${esc(filterText(f))}</bdi></label>`).join('')}<span class="ws-gap"></span>${guide}</div>${why}${who}${s.cols.filter(c => c.fault).slice(0, 3).map(c => `<p class="cv-note warn">${T('“{name}” cannot be worked out.', { name: c.name })} ${T(...c.fault)}</p>`).join('')}${bad.slice(0, 3).map(x => `<p class="cv-note warn">${T('“{name}” has values that are not numbers. They count as missing: {list}', { name: x.name, list: x.bad.slice(0, 5).join(', ') + (x.bad.length > 5 ? '…' : '') })}</p>`).join('')}`;
  }
  const sizeOf = ({ n, cols: { length: k } }) => t(n === 1 ? (k === 1 ? '{n} row, {k} column' : '{n} row, {k} columns') : k === 1 ? '{n} rows, {k} column' : '{n} rows, {k} columns', { n, k });
  const footHTML = () => `<p class="sta-name">${st.sample ? `${esc(sizeOf(sheet.view))}<br>` : ''}${st.own ? `${st.own.name ? `<b><bdi>${esc(st.own.name)}</bdi></b> · ` : ''}${esc(sizeOf(st.own))}${st.own.out ? ` · ${T('Rows you left out: {n}', { n: st.own.out })}` : ''}${st.own.off ? ` · ${T('Left out by filters: {n}', { n: st.own.off })}` : ''}<br>` : ''}<small>${T(st.kept ? 'Your data stays in this browser until you remove it.' : 'Your data stays in this browser, and is gone when you close or reload the page.')}${st.own && !st.tour ? ` <button class="linkish" type="button" data-act="clear">${T('Remove it now')}</button>` : ''}</small></p>${st.own && !st.tour ? `<div class="ws-keep"><label class="chk"><input type="checkbox" data-keep${st.kept ? ' checked' : ''}> ${T('Keep this table in this browser until I remove it')}</label><small>${T('Leave this off on a shared computer, such as one in a hospital or a university.')}</small></div>` : ''}<button class="btn sm${st.own ? ' primary' : ''}" type="button" data-left="test">${T(st.own && cur() ? 'Test and choices' : 'Choose a test')}</button>`;

  // ---- the test's card
  const choose = (label, attrs, list, now, none) => `<div class="f cv-f"><label><span>${T(label)}</span><select ${attrs}>${none === undefined ? '' : `<option value="">${esc(none)}</option>`}${list.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`;
  const sign = kinds => kinds.map(k => `<i class="sh-k" data-k="${k}" title="${T(KINDS[k])}">${SIGN[k]}</i>`).join(''), TAKES = { num: ['number'], rank: ['number', 'ordinal'], grp: ['group', 'ordinal'] }, AS = { num: 'number', rank: 'number', grp: 'group' };
  const boxed = (label, attrs, value, more = 'dir="auto"') => `<div class="f cv-f"><label><span>${T(label)}</span><input type="text" ${attrs} value="${esc(value ?? '')}" ${more}></label></div>`, tick = (attrs, on, label) => `<label class="chk"><input type="checkbox" ${attrs}${on ? ' checked' : ''}> ${T(label)}</label>`;
  const runLabel = ({ id }) => (id === 'table1' ? 'Make the table' : id === 'desc' ? 'Describe the data' : testOf(id).plan ? 'Work it out' : 'x1' in testOf(id).needs ? 'Run the model' : 'Run the test');
  const runButton = c => (byHand(c) ? `<button class="btn primary" type="button" data-act="run"${isExample(c) ? '' : paidMark('stats')}>${T(runLabel(c))}</button>` : `<button class="btn primary ws-see" type="button" data-see="out">${T('See the result')}</button>`);
  function formHTML(k) {
    const { id } = k, X = testOf(id), m = mode(k), p = picks(k), o = options(k, p), c = cols(k), raw = m === 'data', split = apart(k), more = []; let form = '';
    // The columns that fit a box, and with "Show all columns" those that would fit as another kind.
    const could = (kind, x) => !fits(kind, x) && x.type !== 'id' && fits(kind, retype(x, AS[kind])), list = (kind, skip = []) => { const l = c.map((x, i) => [i, `${SIGN[x.type]} ${x.name}`]).filter(([i]) => fits(kind, c[i]) && !skip.includes(i)); return X.two && kind === 'grp' ? [...l.filter(([i]) => c[i].levels.length === 2), ...l.filter(([i]) => c[i].levels.length !== 2)] : l; };
    const others = kind => (k.all && st.own ? c.map((x, i) => [`${i}:${AS[kind]}`, `${SIGN[x.type]} ${x.name}`]).filter(([, ], i) => could(kind, c[i])) : []);
    const picker = (label, attrs, kind, now, { none, skip } = {}) => { const all = others(kind), opt = ([v, n]) => `<option value="${esc(v)}"${String(v) === String(now ?? '') ? ' selected' : ''}>${esc(n)}</option>`; return `<div class="f cv-f"><label><span>${T(label)} ${sign(TAKES[kind])}</span><select ${attrs}>${none === undefined ? '' : `<option value="">${esc(none)}</option>`}${list(kind, skip).map(opt).join('')}${all.length ? `<optgroup label="${T('Of another kind')}">${all.map(opt).join('')}</optgroup>` : ''}</select></label></div>`; };
    const col = (key, label, none) => { const kind = X.needs[key].replace('?', ''), free = X.needs[key].endsWith('?') && !p.lost?.some(x => x.k === key); return picker(label, `data-pick="${key}"`, kind, p[key], { none: free ? none ?? t('No groups, everyone together') : p[key] === undefined ? t('Choose a column') : undefined }); };
    const lvl = key => (p[key] === undefined ? [] : c[p[key]].levels.map(l => [l, l]));
    if (raw) {
      if (id === 'mcnemar' && !st.own) form = `<p class="cv-note">${T('Open your data to compare two of its columns, or use the example under “Numbers from a paper”.')}</p>`;
      else if (isModel(id)) {
        const m = modelForm(id, { t, T, esc, sign, choose, boxed, tick, col, cols: c, p, o, fits, SIGN, needs: X.needs, names: key => k.pick[key] || [] }); form = m.form; more.push(...m.more);
      } else if ('vars' in X.needs) {
        const med = new Set(o.median || []), mat = id === 'cmat', shown = c.map((x, i) => i).filter(i => fits(mat ? 'rank' : 'any', c[i]) && i !== p.by);
        form = `${'by' in X.needs ? `<div class="cv-row">${col('by', 'Show separately for the groups of')}</div>` : ''}<fieldset class="cv-set"><legend>${T(id === 'table1' ? 'Rows of the table' : mat ? 'Columns to compare' : 'Columns to describe')}</legend><div class="tools sta-every"><button class="linkish" type="button" data-act="every">${T('Select all')}</button><button class="linkish" type="button" data-act="nothing">${T('Clear')}</button>${id === 'table1' && p.vars.some(i => c[i].type === 'number') ? `<button class="linkish" type="button" data-act="skew" title="${T('Median for columns with skewed values: a Shapiro-Wilk p below 0.05 and, with 50 people or more, a skewness beyond 0.5.')}">${T('Choose mean or median for me')}</button>` : ''}</div>
          <div class="sta-vars">${shown.map(i => { const x = c[i]; return `<div class="sta-var"><label class="chk"><input type="checkbox" data-var="${i}"${p.vars.includes(i) ? ' checked' : ''}> ${sign([x.type])} <bdi>${esc(x.name)}</bdi></label>${id === 'table1' && x.type === 'number' && p.vars.includes(i) ? `<select data-median="${esc(x.name)}" aria-label="${T('How to show “{name}”', { name: x.name })}"><option value="">${T('mean (SD)')}</option><option value="1"${med.has(x.name) ? ' selected' : ''}>${T('median (Q1 to Q3)')}</option></select>` : ''}</div>`; }).join('')}</div></fieldset>
          ${id === 'table1' && p.by !== undefined ? `${tick('data-opt="tests"', o.tests, 'Add p values')}<p class="hint">${T('Leave them out for a randomised trial: chance is the only thing that can make its groups differ, so the CONSORT guideline advises against these p values.')}</p>` : ''}`;
        if (mat) { const show = o.show || ['stars']; form += `<div class="cv-row">${choose('Correlation', 'data-opt="how"', CORR.map(([v, n]) => [v, t(n)]), o.how || 'pearson')}</div>`; more.push(tick('data-show="stars"', show.includes('stars'), 'Stars for small p values'), tick('data-show="ci"', show.includes('ci'), 'Intervals in the table')); }
        if (id === 'desc') more.push(tick('data-opt="shape"', o.shape, 'Skewness and kurtosis'), `<div class="cv-row">${boxed('Percentiles, such as 5, 95', 'data-opt="cuts"', o.cuts, 'dir="ltr" inputmode="decimal"')}</div>`);
      } else {
        const [a, b] = LABEL[id] || LABEL[{ mw: 't2', anova: 't2', kw: 't2', fisher: 'chi', gof: 'binom', wilcox: 'tpair', mcnemar: 'tpair' }[id]], keys = ['tpair', 'wilcox', 'mcnemar'].includes(id) ? ['before', 'after'] : id === 'corr' ? ['x', 'y'] : ['y', 'g'];
        if (X.many && st.own) form = `<div class="seg sta-shape" role="group" aria-label="${T('How is your table arranged?')}"><button type="button" data-wide="" aria-pressed="${!split}">${T('A column that names the group')}</button><button type="button" data-wide="1" aria-pressed="${split}">${T('A column for each group')}</button></div>`;
        if (split) {
          const names = p.cols.map(i => c[i]?.name).filter(Boolean), W = names.length > 1 ? wideNames(names) : { y: '', groups: names };
          form += X.two ? `<div class="cv-row">${['First group', 'Second group (the control group)'].map((l, i) => picker(l, `data-slot="${i}"`, 'num', p.cols[i], { none: p.cols[i] === undefined ? t('Choose a column') : undefined })).join('')}</div>` : `<fieldset class="cv-set"><legend>${T('The column of each group')}</legend><div class="sta-vars">${list('num').map(([i]) => `<div class="sta-var"><label class="chk"><input type="checkbox" data-group="${i}"${p.cols.includes(i) ? ' checked' : ''}> ${sign(['number'])} <bdi>${esc(c[i].name)}</bdi></label></div>`).join('')}</div></fieldset>`;
          form += `<div class="cv-row">${boxed('What was measured (for the text and the plot)', 'data-opt="measure"', o.measure ?? W.y)}</div>`;
          if (isTimes(W.groups)) form += `<p class="cv-note warn">${T('These columns look like the same people measured more than once. This test is for separate groups.')}${names.length === 2 ? ` <button class="linkish" type="button" data-act="paired">${T('Use the paired t test')}</button>` : ''}</p>`;
        } else {
          form += `<div class="cv-row">${keys.filter(x => x in X.needs).map((x, i) => col(x, [a, b][i])).join('')}</div>`;
          if (X.many && p.y !== undefined) { const ys = p.ys?.slice(1) || [], left = list(X.needs.y, [p.y, p.g, ...ys]); if (ys.length || left.length) form += `<div class="sta-ys">${ys.map(i => `<span class="sta-chip"><bdi>${esc(c[i].name)}</bdi><button type="button" data-less="y" data-i="${i}" aria-label="${T('Remove “{name}”', { name: c[i].name })}">×</button></span>`).join('')}${left.length ? `<label><span class="sr">${T('Add another outcome')}</span><select data-ymore><option value="">+ ${T('Add another outcome')}</option>${left.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>` : ''}</div>`; }
          const lack = st.own && Object.values(X.needs).find(kind => !kind.endsWith('?') && !c.some(x => fits(kind, x)));
          const alone = lack === 'grp' && c.find(x => ['group', 'ordinal'].includes(x.type) && x.levels.length === 1);
          if (lack) form += `<p class="cv-note warn">${lack === 'grp' && X.many && numeric(k).length > 1 ? `${T('Your columns are all numbers. Are your groups in separate columns?')} <button class="linkish" type="button" data-wide="1">${T('Yes, a column for each group')}</button>` : `${alone ? T('Only one group in “{name}” so far: {level}. Type a second one on the data sheet.', { name: alone.name, level: alone.levels[0] }) : T(lack === 'grp' ? 'No column of your table holds groups. If one does, press its name on the data sheet and choose Nominal or Ordinal.' : 'No column of your table holds numbers. If one does, press its name on the data sheet and choose Continuous.')} ${[alone && ['left="data"', 'Go to the data sheet'], !alone && lack === 'grp' && c.some(x => x.type === 'number') && ['act="recode"', 'Turn numbers into groups'], X.paper && ['mode="paper"', 'Type numbers from a paper']].filter(Boolean).map(([a, l]) => `<button class="linkish" type="button" data-${a}>${T(l)}</button>`).join(' · ')}`}</p>`;
          const g = lvl('g'), side = [];
          if (X.two && g.length) side.push(choose('Compare this group', 'data-opt="first"', g, o.first), choose('with (the control group)', 'data-opt="second"', g, o.second));
          if (['chi', 'fisher'].includes(id) && g.length > 1) side.push(choose('Control group', 'data-opt="second"', g, o.second));
          const said = id === 'mcnemar' ? lvl('before') : lvl('y'); if ((id === 'mcnemar' && said.length === 2) || (['chi', 'fisher'].includes(id) && g.length > 1 && said.length > 1) || (id === 'binom' && said.length)) side.push(choose('Answer to report', 'data-opt="event"', said, o.event));
          if (side.length) form += `<div class="cv-row">${side.join('')}</div>`;
          if (id === 'gof' && p.y !== undefined) form += `<fieldset class="cv-set"><legend>${T('What you expected: equal shares, or a ratio such as 2 to 1')}</legend><div class="sta-ratio">${c[p.y].all.map(l => `<label><bdi>${esc(l)}</bdi><input type="text" data-expect="${esc(l)}" value="${esc(o.expect?.[l] ?? '1')}" inputmode="decimal" dir="ltr"></label>`).join('')}</div></fieldset>`;
        }
        const kinds = split ? ['num'] : [...new Set(Object.values(X.needs).map(x => x.replace('?', '')))]; if (st.own && (k.all || kinds.some(kind => c.some(x => could(kind, x))))) form += `<p class="sta-all"><button class="linkish" type="button" data-act="all" aria-pressed="${!!k.all}">${T(k.all ? 'Show only the columns that fit' : 'Show all columns')}</button></p>`;
        if (['chi', 'fisher'].includes(id)) {
          const show = o.show || []; more.push(`<div class="cv-row">${col('s', 'Layers: a third column to allow for', t('No layers'))}${col('w', 'Counts, if a row stands for several people', t('No, a row is one person'))}</div>`, ...[['col', 'Percentages of each column'], ['all', 'Percentages of everyone'], ['expected', 'Expected counts']].map(([v, l]) => tick(`data-show="${v}"`, show.includes(v), l)));
        }
      }
    } else form = paperHTML(k, paper(k));
    if (id === 't1') form += `<div class="cv-row">${boxed('Compare the mean with', 'data-opt="mu"', o.mu, 'inputmode="decimal" dir="ltr"')}</div>`;
    if (id === 'binom') form += `<div class="cv-row">${boxed('Compare the percentage with (%)', 'data-opt="share"', o.share, 'inputmode="decimal" dir="ltr"')}</div>`;
    if (id === 'corr') form += `<div class="cv-row">${choose('Show first', 'data-opt="how"', CORR.map(([v, n]) => [v, t(n)]), o.how || 'pearson')}</div>`;
    if (['t2', 'anova'].includes(id)) form += tick('data-opt="equal"', o.equal, 'Take the spread as equal in all groups (the classic version)');
    // ---- what fewer people need
    const G = raw ? (split ? (p.cols.every(i => i !== undefined) && p.cols.length === 2 ? wideNames(p.cols.map(i => c[i].name)).groups : []) : [o.first, o.second]) : id === 't2' ? paper(k).rows.map(r => r[0]) : [], way = { t2: 1, mw: 1, tpair: 2, wilcox: 2, t1: 3, binom: 3, corr: 4, cmat: 4, pcor: 4 }[id];
    if (id === 't2' && raw) more.unshift(tick('data-opt="mw"', o.mw, 'Add the Mann-Whitney U test to the table'));
    if (['anova', 'kw'].includes(id)) more.unshift(`<div class="cv-row">${choose('Comparing every two groups', 'data-opt="post"', id === 'kw' ? [['', t('Dunn’s test, Holm’s method')], ['bonferroni', t('Dunn’s test, Bonferroni’s method')]] : [['', t(o.equal ? 'Tukey’s test' : 'Games-Howell test')], ['holm', t('t tests, Holm’s method')], ['bonferroni', t('t tests, Bonferroni’s method')]], o.post || '')}</div>`);
    if (p.ys?.length > 1 || id === 'cmat') more.unshift(`<div class="cv-row">${choose(id === 'cmat' ? 'Adjust the p values for the number of pairs' : 'Adjust the p values for the number of outcomes', 'data-opt="adjust"', FIX.map(([v, n]) => [v, t(n)]), o.adjust || '')}</div>`);
    if (way && !(way === 1 && G.length < 2)) { const v = { a: G[0], b: G[1] }; more.unshift(`<div class="cv-row">${choose('Direction', 'data-opt="tail"', [['', t(way === 4 ? 'Two-sided: a relation in either direction' : way === 2 ? 'Two-sided: a change in either direction' : 'Two-sided: a difference in either direction')], ['greater', t(['', 'One-sided: {a} is higher than {b}', 'One-sided: values rise', 'One-sided: above that value', 'One-sided: they rise together'][way], v)], ['less', t(['', 'One-sided: {a} is lower than {b}', 'One-sided: values fall', 'One-sided: below that value', 'One-sided: one falls as the other rises'][way], v)]], o.tail || '')}</div>`); }
    if (more.length) form += `<details class="cv-why sta-more"${k.more ? ' open' : ''}><summary>${T('More choices')}</summary>${more.join('')}</details>`;
    const eg = isExample(k) && setOf(k) ? `<p class="cv-note sta-eg">${id === 'size' ? '' : T('This is an example.')} ${esc(source(setOf(k), t))}${raw && !st.own && !st.sample ? ` <button class="linkish" type="button" data-act="sample">${T('Show it on the data sheet')}</button>` : ''}</p>` : '';
    return `<div class="card-h"><div><h2 id="sta-h">${T(X.name)}</h2><button class="linkish" type="button" data-act="tests">${T('Add another test')}</button> <button class="linkish" type="button" data-tour="st-${id}">${T('Show me how')}</button></div>${X.paper && !X.plan ? `<div class="seg" role="group" aria-label="${T('What do you have?')}"><button type="button" data-mode="data" aria-pressed="${raw}">${T('A table of people')}</button><button type="button" data-mode="paper" aria-pressed="${!raw}">${T('Numbers from a paper')}</button></div>` : ''}</div>
      <p class="hint">${T(LEAD[id])}</p>${eg}<div class="sta-form">${X.plan ? '' : shapeHTML(id, !raw, { t, T, esc, sign })}<div class="sta-picks">${form}</div></div>
      <div class="run-row">${runButton(k)}<p class="cv-err" role="alert" id="sta-stop"></p></div>`;
  }

  const BACK = () => `<button class="btn sm quiet" type="button" data-act="example">${T('Fill with example numbers')}</button>`;
  // Are all its boxes for numbers empty?
  const bare0 = c => { const v = paper(c), kind = testOf(c.id).paper; return c.mine && kind !== 'plan' && (kind === 'means' ? v.rows.flatMap(x => x.slice(1)) : kind === 'fit' ? v.rows.map(x => x[1]) : v.cells ? v.cells.flat() : kind === 'share' ? [v.x, v.n] : [v.mean, v.sd, v.n]).every(x => !String(x).trim()); };
  // The boxes for a paper's numbers. data-n: where the number goes in the kept object.
  function paperHTML(k, v) {
    const { id } = k, box = (path, val, label, kind = 'num') => `<input type="text" data-n="${path}" value="${esc(val)}" aria-label="${esc(label)}"${kind === 'num' ? ' inputmode="decimal" dir="ltr"' : ''}>`, kindOf = testOf(id).paper, wipe = `<button class="btn sm quiet" type="button" data-act="wipe">${T('Empty the boxes')}</button>`, back = isExample(k) ? '' : BACK();
    const gone = (what, i, on, name) => (on ? `<button class="btn sm quiet" type="button" data-less="${what}" data-i="${i}" aria-label="${T('Remove “{name}”', { name })}">×</button>` : '');
    // On a phone each group is a card of its own, and data-l names its boxes (site.css).
    const cell = (path, val, group, name) => `<td data-l="${name === 'N' ? 'N' : T(name)}">${box(path, val, `${group}: ${name === 'N' ? 'N' : t(name)}`)}</td>`, sheetOf = (heads, rows, least, most, add) => `<div class="table-wrap"><table class="grid sta-grid" data-most="${most}"><thead><tr>${heads.map(h => `<th scope="col">${h === 'N' ? 'N' : T(h)}</th>`).join('')}${rows.length > least ? '<td></td>' : ''}</tr></thead><tbody>${rows.map((r, i) => `<tr><td class="t">${box(`rows.${i}.0`, r[0], t('Name of group {n}', { n: i + 1 }), 'text')}</td>${heads.slice(1).map((h, j) => cell(`rows.${i}.${j + 1}`, r[j + 1], r[0], h)).join('')}${rows.length > least ? `<td class="x">${gone('row', i, true, r[0])}</td>` : ''}</tr>`).join('')}</tbody></table></div><div class="row-tools">${rows.length < most ? `<button class="btn sm" type="button" data-act="row">${T(add)}</button>` : ''}${back}${wipe}</div>`;
    if (kindOf === 'plan') return `${planForm(v, { t, T, esc, choose, open: k.more })}<div class="row-tools">${back}${wipe}</div>`;
    if (kindOf === 'means') return sheetOf(['Group', 'Mean', 'SD', 'N'], v.rows, 2, id === 'anova' ? 10 : 2, 'Add a group');
    if (kindOf === 'fit') return sheetOf(['Answer', 'Count', 'Expected share'], v.rows, 2, 12, 'Add an answer');
    if (kindOf === 'share') return `<div class="cv-row">${[['name', 'What was counted', 'text'], ['x', 'How many had it', 'num'], ['n', 'Out of how many', 'num']].map(([p, l, kind]) => `<div class="f cv-f"><label><span>${T(l)}</span>${box(p, v[p], t(l), kind)}</label></div>`).join('')}</div><div class="row-tools">${back}${wipe}</div>`;
    if (kindOf === 'counts' || kindOf === 'twice') {
      const twice = kindOf === 'twice', rows = twice ? v.cols : v.rows, side = i => (twice ? `<th scope="row">${esc(rows[i])}</th>` : `<td class="t">${box(`rows.${i}`, rows[i], t('Name of group {n}', { n: i + 1 }), 'text')}</td>`);
      const grid = `<div class="table-wrap"><table class="grid sta-grid"><thead><tr><th scope="col">${twice ? `<bdi>${esc(v.names[0])}</bdi> ↓ · <bdi>${esc(v.names[1])}</bdi>` : T('Group')}</th>${v.cols.map((c, j) => (twice ? `<th scope="col">${esc(c)}</th>` : `<td class="t">${box(`cols.${j}`, c, t('Name of answer {n}', { n: j + 1 }), 'text')}${gone('col', j, v.cols.length > 2, c)}</td>`)).join('')}${!twice && rows.length > 2 ? '<td></td>' : ''}</tr></thead><tbody>${rows.map((r, i) => `<tr>${side(i)}${v.cols.map((c, j) => `<td data-l="${esc(c)}">${box(`cells.${i}.${j}`, v.cells[i][j], `${r}, ${c}`)}</td>`).join('')}${!twice && rows.length > 2 ? `<td class="x">${gone('row', i, true, r)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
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
    const nums = kind === 'plan' ? planNumbers(v, n) : kind === 'share' ? { name: v.name.trim() || t('The event'), x: n(v.x, true), n: n(v.n, true) } : kind === 'fit' ? { rows: v.rows.map(([a, k, e], i) => ({ name: a.trim() || t('Answer {n}', { n: i + 1 }), n: n(k, true), e: n(e) })) } : kind === 'means' ? { rows: v.rows.map(([a, m, s, k], i) => ({ name: name(a, i), mean: n(m), sd: n(s), n: n(k, true) })) } : kind === 'counts' ? { rows: v.rows.map(name), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : kind === 'twice' ? { names: v.names.map((x, i) => x.trim() || t(['First', 'Second'][i])), cols: v.cols.map((x, j) => x.trim() || t('Answer {n}', { n: j + 1 })), cells: v.cells.map(r => r.map(x => n(x, true))) } : { mean: n(v.mean), sd: n(v.sd), n: n(v.n, true) };
    return wrong ? { stop: wrong } : { nums };
  }

  // ---- working it out: first the numbers of every card that needs it, then the plots, the card on the left before the others
  const LARGE = 5000, auto = () => st.auto ?? !(st.own?.n > LARGE), may = c => !!st.tour || isExample(c) || has('stats'), ran = c => !!st.tour || c.ran.has(mode(c)), byHand = c => !auto() || !may(c) || !ran(c), alive = c => st.cards.includes(c);
  const ids = new WeakMap(); let made = 0; const idOf = x => { if (!ids.has(x)) ids.set(x, ++made); return ids.get(x); };   // a column that changed is another object (stats-sheet.js), so its number tells which results it touches
  function wanted(c) {
    const p = picks(c), l = cols(c), use = [...Object.keys(testOf(c.id).needs), 'ys', 'cols'].map(k => (p[k] === undefined ? 0 : [].concat(p[k]).map(i => (l[i] ? idOf(l[i]) : 0))));
    return JSON.stringify([c.id, options(c, p), ...(mode(c) === 'paper' ? [paper(c)] : [use, p.lost, p.gone, st.own?.out, st.own?.filters])]);
  }
  const old = c => c.sig !== wanted(c);
  function input(c) {
    const p = picks(c), o = options(c, p), opts = { ...o, mu: null };
    if (c.id === 't1') { const x = readNumber(o.mu); if (Number.isNaN(x) || x === 'ambiguous') return { stop: ['“{x}” is not a number.', { x: o.mu }] }; opts.mu = x; }
    const n = x => { const r = readNumber(x); return Number.isNaN(r) || r === 'ambiguous' ? NaN : r; }, wrong = x => ({ stop: ['“{x}” is not a number.', { x }] });
    if (c.id === 'binom') { const x = n(o.share); if (Number.isNaN(x)) return wrong(o.share); opts.share = x === null ? null : x / 100; }
    if (c.id === 'gof') { opts.expect = {}; for (const [l, v] of Object.entries(o.expect || {})) { const x = n(v); if (Number.isNaN(x)) return wrong(v); if (x !== null) opts.expect[l] = x; } }
    if (c.id === 'desc') { const l = String(o.cuts || '').split(/[\s,;،؛]+/).filter(Boolean), bad = l.find(x => !(n(x) >= 0 && n(x) <= 100)); if (bad) return { stop: ['A percentile is a number from 0 to 100: “{x}” is not.', { x: bad }] }; opts.cuts = [...new Set(l.map(n))].slice(0, 9); }
    if (c.id === 'ba') { opts.most = n(o.most ?? ''); if (Number.isNaN(opts.most)) return wrong(o.most); }
    if (c.id === 'alpha') for (const k of ['low', 'high']) { opts[k] = n(o[k] ?? '') ?? undefined; if (Number.isNaN(opts[k])) return wrong(o[k]); }
    if (c.id === 'logit') opts.cut = (o.cut ?? 50) / 100;
    if (c.id === 'roc') { opts.cut = n(o.cut ?? ''); if (Number.isNaN(opts.cut)) return wrong(o.cut); }
    if (c.id === 'km') { const l = String(o.times ?? '').split(/[\s,;،؛]+/).filter(Boolean), bad = l.find(x => !(n(x) > 0)); if (bad) return { stop: ['A time is a number above 0: “{x}” is not.', { x: bad }] }; opts.times = [...new Set(l.map(n))].sort((a, b) => a - b).slice(0, 9); }
    if (mode(c) === 'paper') { const r = paperNumbers(c); return r.stop ? r : { nums: r.nums, opts }; }
    if (st.own && !st.own.n && (st.own.out || st.own.off)) return { stop: ['No row is left. Check your filters and the rows you left out.'] };
    if (p.lost) { const { name, kind } = p.lost[0]; return { stop: [!kind ? (sheet.table.cols.some(x => x.name === name) ? 'The column “{name}” has no values now.' : 'The column “{name}” is not in the table any more.') : kind === 'grp' ? 'The column “{name}” does not hold groups any more.' : 'The column “{name}” does not hold numbers any more.', { name }], lost: p.lost[0].k }; }
    return { cols: cols(c), pick: p, opts };
  }
  let timer = 0, working = false;
  // Something changed: the cards it touches are dimmed at once, and worked out again after ms.
  function refresh(ms = 0) { mark(); clearTimeout(timer); timer = setTimeout(work, ms); }
  function next() {
    const l = [cur(), ...st.cards.filter(c => c.uid !== st.now)].filter(Boolean), due = l.find(c => old(c) && may(c) && (c.go || !byHand(c))); if (due) return () => numbers(due);
    const plain = l.find(c => !c.shut && c.last?.b && !c.stop && !old(c) && callOf(c) !== c.call); return plain && (() => draw(plain));
  }
  async function work() { if (working || !sheet) return; working = true; try { for (let job; sheet && (job = next());) await job(); } finally { working = false; } }
  async function numbers(c) {
    const sig = wanted(c), inp = input(c), b = inp.stop ? inp : build(c.id, inp);
    const end = () => { c.sig = sig; c.go = c.busy = false; paintCard(c); mark(); };
    c.none = !!b.stop && mode(c) === 'paper' && bare0(c); if (c.none) { c.last = c.drawn = c.call = c.stop = c.lost = null; return end(); }
    if (b.stop) { c.stop = b.stop; c.lost = inp.lost; return end(); }
    const own = !isExample(c), l = inp.cols, p = inp.pick; let r;
    if (c.last?.b?.code === b.code) r = { ok: true, value: c.last.r }; else { c.busy = true; status(c); try { if (packagesOf(c.id).length) await packages(packagesOf(c.id)); r = await run(b.code); } catch (e) { r = { ok: false, error: e?.message }; } }
    if (!alive(c) || wanted(c) !== sig) { c.busy = false; if (alive(c)) paintCard(c); return; }   // taken away, or changed meanwhile: work() comes back to it, unless it waits for a press now
    c.stop = c.lost = null; if (!r.ok) { c.last = { error: r.error }; c.drawn = c.call = null; return end(); }
    const names = l ? (c.id === 'rm' ? { y: inp.opts.measure ?? wideNames(p.ms.map(i => l[i].name)).y, g: l[p.g]?.name } : c.id === 'pcor' ? { x: l[p.x].name, y: l[p.y].name } : p.cols ? { y: inp.opts.measure ?? wideNames(p.cols.map(i => l[i].name)).y, g: '' } : c.id === 'corr' || c.id === 'ba' ? { x: l[p.x].name, y: l[p.y].name } : { y: l[p.y]?.name, g: l[p.g]?.name }) : {};
    c.fresh = c.hint?.labels.length ? c.hint : null; c.hint = null;
    c.last = { id: c.id, r: r.value, b, inp, names, left: own && l ? st.own.out : 0, sieve: own && l && st.own.off ? { n: st.own.off, list: st.own.filters } : null, made: own && l ? sheet.table.cols.filter(x => x.made && !x.fault) : [], gone: p?.gone || [], example: !own, kinds: kindsOf(c.id, !inp.nums) };
    if (own && !c.done) { c.done = true; if (p?.vars) c.pick.vars ??= p.vars.map(i => l[i].name); if (several(c)) c.wide = !!p?.cols; }
    end(); if (c.fresh && (!small.matches || st.view === 'out')) { if (c === cur()) leadFirst(c); else glow(c); } if (st.view !== 'out') $('.ws-tab[data-see="out"]').classList.add('new');
    if (c === cur()) { const w = said(c); $('#sta-say').textContent = [w.label, w.big, w.unit, w.ci, w.note, c.marks?.length && `${t(c.marks.some(x => x.is === 'new') ? 'New' : 'Changed')}: ${c.marks.filter((x, i, l) => x.is === (l.some(y => y.is === 'new') ? 'new' : 'changed')).map(x => x.name).join(', ')}`].filter(Boolean).join(' ') || t('The table is ready.'); }
  }

  // ---- the result
  const iso = s => (lang() === 'ar' ? `\u2066${s.replace(/ /g, '\u00a0')}\u2069` : s), bare = s => String(s).replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' ');
  const of_ = c => { const l = c.last.b.parts; return !l ? undefined : l[c.of] && !l[c.of].stop ? c.of : l.findIndex(x => !x.stop); };   // the outcome whose details are shown
  const said = c => { const { last } = c, h = { t, iso, rtl: lang() === 'ar', names: last.names }, w = last.b.parts ? wordsMany(last.id, last.r, last.b.parts, last.inp.opts, h, of_(c)) : words(last.id, last.r, last.b.facts, last.inp.opts, h), more = [last.left && t('Rows you left out: {n}', { n: last.left }), last.sieve && t('Only rows with {list}. Rows left out: {n}.', { list: last.sieve.list.join('; '), n: last.sieve.n }), last.gone.length && t('Not in the table any more: {list}', { list: last.gone.join(', ') })].filter(Boolean).map(text => ({ is: 'info', text })); return { ...w, checks: [...w.checks, ...more] }; };
  const tableHTML = x => `<div class="sta-t"><h3 class="h3 sub-h">${esc(x.title)}</h3><div class="scroll"><table class="data${x.wide ? ' sta-wide' : ''}"><thead><tr>${x.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => (j ? `<td>${esc(v)}</td>` : `<th scope="row"><bdi>${esc(v)}</bdi></th>`)).join('')}</tr>`).join('')}</tbody></table></div>${x.foot ? `<p class="hint">${esc(x.foot)}</p>` : ''}</div>`;
  const PEN = '<path d="M10.5 3l2.5 2.5L6 12.5l-3 .5.5-3z"/>', TWO = '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-1h-8v8h1"/>', UP = '<path d="M3 10l5-5 5 5"/>', DOWN = '<path d="M3 6l5 5 5-5"/>', BIN = '<path d="M4 4l8 8M12 4l-8 8"/>';
  const nameOf = c => t(testOf(c.id).name);
  const uses = c => { if (testOf(c.id).plan) return t(GOALS[paper(c).goal]); if (!c.last) picks(c); const n = c.last?.b ? c.last.names : {}, p = c.pick, b = c.last?.b, vars = isModel(c.id) ? b && Object.keys(testOf(c.id).needs).flatMap(k => c.last.inp.pick[k] ?? []).map(i => c.last.inp.cols[i].name) : b?.parts ? b.parts.map(x => x.name) : c.id === 'cmat' ? b?.facts.names : apart(c) ? p.cols?.filter(Boolean) : b?.facts.vars?.map(v => v.name); if (c.id === 'binom' && mode(c) === 'data') return n.y || p.y || ''; return mode(c) === 'paper' ? t('Numbers from a paper') : vars ? vars.slice(0, 4).join(', ') + (vars.length > 4 ? '…' : '') : (c.last?.b?.facts.names || [n.x, n.y, n.g].some(Boolean) ? c.last.b.facts.names || [n.x, n.y, n.g] : [p.before, p.after, p.x, p.y, p.g]).filter(Boolean).join(' · '); };
  // Which data a result stands on: results of several examples can stand together.
  const tagOf = c => { const of = setOf(c), what = of && of !== 'size' ? short(of, t) : '', s = isExample(c) ? (what ? t('Example: {what}', { what }) : t('Example')) : mode(c) === 'data' && what ? t('Example, changed: {what}', { what }) : st.cards.length < 2 ? '' : t(mode(c) === 'paper' ? 'Your numbers' : 'Your data'); return s && `<small class="ws-eg">${esc(s)}</small>`; };
  function cardHTML(c) {
    const h = `ws-c${c.uid}`, b = (name, label, path, off) => ic(name, label, path, off ? ' disabled' : ''), i = st.cards.indexOf(c);
    return `<header class="ws-ch"><button class="ws-ct" type="button" data-act="edit"><b id="${h}">${esc(nameOf(c))}</b><span><bdi>${esc(uses(c))}</bdi></span></button>${tagOf(c)}<span class="ws-state"></span>
      <div class="ws-acts">${b('edit', 'Change the choices', PEN)}${b('twin', 'Make a copy', TWO)}${b('higher', 'Move up', UP, !i)}${b('lower', 'Move down', DOWN, i === st.cards.length - 1)}<button class="ic" type="button" data-act="fold" aria-expanded="${!c.shut}" aria-label="${T('Show the result')}" title="${T(c.shut ? 'Show the result' : 'Hide the result')}"><svg viewBox="0 0 16 16" aria-hidden="true">${c.shut ? '<path d="M8 3v10M3 8h10"/>' : '<path d="M3 8h10"/>'}</svg></button>${b('remove', 'Remove this result', BIN)}</div></header>`;
  }
  // The parts of a result: [what it depends on, its HTML]. Only a part that changed is written again, so nothing jumps and an open drawer stays open.
  function partsOf(c) {
    const { last, id } = c, out = { note: '', sum: '', bar: '', article: '', checks: '', plot: '', tables: '', files: '' }, one = h => [h, h];
    if (!may(c)) out.note = `<p class="cv-note">${T('Running tests on your own data comes with the Researcher plan.')} ${act('run', 'Run the test').replace('data-act', `${paidMark('stats')} data-act`)}</p>`;
    else if (c.stop) out.note = `<p class="cv-note warn" role="status">${T(...c.stop)}${c.lost ? ` <button class="linkish" type="button" data-repick="${c.lost}">${T('Choose a column')}</button>` : ''}</p>`;
    else if (last?.error !== undefined) out.note = `<div class="err-box" role="alert"><b>${T('R could not finish this test.')}</b>${esc(last.error || '')}</div>`;
    else if (c.none) out.note = `<p class="ph">${T('Fill in the boxes, and the result appears here.')}</p>`;
    else if (!last) out.note = byHand(c) && !c.go && !c.busy ? `${auto() ? `<p class="cv-wait">${T('Nothing runs until you press the button. After that, every change to the data or the choices updates the result by itself.')}</p>` : ''}<div class="tools">${act('run', runLabel(c), 'primary')}</div>` : `<p class="cv-wait">${T(engine().phase === 'ready' ? 'Working in R…' : 'Working in R… The first time takes up to a minute.')}</p>`;
    if (last?.b && may(c) && !c.lost) {
      const w = said(c), L = c.look, k = kindsFor(c), kind = k.includes(c.kind) ? c.kind : k[0], free = last.example ? '' : paidMark('stats');
      if (w.sum) out.sum = `${tableHTML(w.sum)}<div class="sta-of" role="group" aria-label="${T('Details of')}"><span>${T('Details of')}</span>${last.b.parts.map((x, i) => (x.stop ? '' : `<button type="button" class="ws-pill" data-of="${i}" aria-pressed="${i === of_(c)}"><bdi>${esc(x.name)}</bdi></button>`)).join('')}</div>`;
      if (w.big) out.bar = `<div class="key"><div><p class="lbl">${esc(w.label)}</p><p class="big" dir="ltr">${esc(w.big)}${w.unit ? `<small dir="auto">${esc(w.unit)}</small>` : ''}</p><p class="ci">${esc(w.ci)}</p><p class="p" dir="${/[\u0621-\u064a]/.test(w.note) ? 'rtl' : 'ltr'}">${esc(w.note)}</p></div><p class="read">${esc(w.read.join(' '))}</p></div>`;
      if (w.article) out.article = `<div class="rtext"><div class="rtext-h"><b>${T('For your article')}</b><button class="btn sm" type="button" data-act="copy">${T('Copy')}</button></div><p class="sta-article">${esc(w.article)}</p></div>`;
      if (w.checks.length) out.checks = `<h3 class="h3 sub-h">${T('Checks')}</h3><ul class="checks">${w.checks.map(x => `<li class="${x.is}">${icon[x.is]}<span>${esc(x.text)}${x.go ? ` <button class="linkish" type="button" data-go="${x.go}">${T('Also run: {name}', { name: t(testOf(x.go).name) })}</button>` : ''}</span></li>`).join('')}</ul>`;
      const { nums, at } = column_(c);
      if (k.length) out.plot = [JSON.stringify([k, nums, !!w.sub, free, last.example, LAYERS_OF[kind], lang()]), `<h3 class="h3 sub-h">${T('Plot')}</h3><figure class="plate result-plate"><div class="plot-host sta-fig"><p class="ph">${T('Drawing the plot…')}</p></div></figure>
      <div class="tools sta-files">${['png', 'svg', 'pdf', 'tiff'].map(f => `<button class="btn sm" type="button" data-fig="${f}"${free}>${f.toUpperCase()}</button>`).join('')}</div>
      <details class="cv-why sta-look"><summary>${T('Change the plot')}</summary><div class="cv-row">${(id === 'desc' || kind === 'emm') && nums.length > 1 ? choose('Column', 'data-at', nums, at) : ''}${k.length > 1 ? choose('Kind of plot', 'data-kind', k.map(x => [x, t(KIND[x])]), kind) : ''}${choose('Colours', 'data-look="colours"', Object.keys(COLOURS).map(x => [x, t(PAINT[x])]), L.colours)}${choose('Size', 'data-look="size"', Object.entries(SIZES).map(([x, s]) => [x, t(s[0])]), L.size)}</div>
      <div class="cv-row">${[['title', 'Title'], ['x', 'Name of the horizontal axis'], ['y', 'Name of the vertical axis']].map(([x, l]) => `<div class="f cv-f"><label><span>${T(l)}</span><input type="text" data-look="${x}" value="${esc(L[x])}" dir="auto"></label></div>`).join('')}</div>${LAYERS_OF[kind] ? `<fieldset class="cv-set"><legend>${T('Show')}</legend>${Object.entries(PARTS).map(([x, l]) => tick(`data-layer="${x}"`, (L.show?.[kind] || LAYERS_OF[kind]).includes(x), l)).join('')}</fieldset>` : ''}${w.sub ? `<label class="chk"><input type="checkbox" data-look="result"${L.result ? ' checked' : ''}> ${T('Write the result on the plot')}</label>` : ''}</details>`];
      out.tables = w.tables.filter(x => x !== w.sum).map(tableHTML).join('');
      out.files = `<h3 class="h3 sub-h">${T('Take it with you')}</h3><div class="tools sta-files">${found(c).length ? `<button class="btn sm primary" type="button" data-act="send"${free}>${T('Send to meta-analysis')}</button>` : ''}<button class="btn sm" type="button" data-act="copytable"${free}>${T(w.tables.length > 1 ? 'Copy the tables for Word or Excel' : 'Copy the table for Word or Excel')}</button><button class="btn sm" type="button" data-act="csv"${free}>${T('Results (CSV)')}</button><button class="btn sm" type="button" data-act="script"${free}>${T('R script')}</button>${last.inp.cols ? `<button class="btn sm" type="button" data-act="data"${free}>${T('Data for the script (CSV)')}</button>` : ''}</div>
      <details class="cv-why"><summary>${T('See the R code')}</summary><pre class="listing code" dir="ltr">${highlight(last.b.script(nameOf(c), figure(c)))}</pre></details>`;
    }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v : one(v)]));
  }
  const NUMS = '.big, .ci, .p, td';
  function paintCard(c) {
    const el = $(`[data-card="${c.uid}"]`); if (!el) return; const head = cardHTML(c), body = el.lastElementChild, tab = ['table1', 'desc', 'cmat'].includes(c.id); body.classList.toggle('tab', tab);
    if (el.was !== head) { const f = el.contains(document.activeElement) && document.activeElement.closest('.ws-ch') ? document.activeElement.dataset.act : ''; el.firstElementChild.outerHTML = head; el.was = head; if (f) el.querySelector(`.ws-acts [data-act="${f}"]`)?.focus(); }
    for (const [k, [key, html]] of Object.entries(partsOf(c))) {
      const d = body.querySelector(`[data-part="${k}"]`); if (d.was === key) continue; const before = d.was && [...d.querySelectorAll(NUMS)].map(x => x.textContent), open = [...d.querySelectorAll('details')].map(x => x.open); d.was = key; d.innerHTML = html;
      d.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; }); if (before) { const now = [...d.querySelectorAll(NUMS)]; if (now.length === before.length) now.forEach((x, i) => x.classList.toggle('hit', x.textContent !== before[i])); }
      if (k === 'plot' && c.drawn) show(c);
    }
    paintMarks(c, body); status(c);
  }
  // What the last choice added or changed, marked in the result, and a line above it that says what the choice does and leads there.
  function paintMarks(c, body) {
    const box = body.firstElementChild, f = c.last?.b && !c.stop ? c.fresh : null; let html = '';
    if (!f) { if (box.was) unlight(body); c.marks = null; } else {
      c.marks = light(body, f.base, { t, lang: lang() }); const go = is => { const l = c.marks.map((x, i) => [x, i]).filter(([x]) => x.is === is); return l.length ? `<p class="sta-go"><span class="is-${is}">${T(is === 'new' ? 'New' : 'Changed')}</span>${l.slice(0, 5).map(([x, i]) => `<button class="linkish" type="button" data-mark="${i}"><bdi>${esc(x.name)}</bdi></button>`).join('')}${l.length > 5 ? '<span>…</span>' : ''}</p>` : ''; };
      html = `<div><p><b>${f.labels.map(x => `<bdi>${esc(x)}</bdi>`).join(' + ')}</b>${f.says ? `: ${T(f.says)}` : ''}</p>${go('new')}${go('changed')}${c.marks.length ? '' : `<p>${T('Nothing in this result changed.')}</p>`}</div>${ic('unmark', 'Hide the highlight', BIN)}`;
    }
    if ((box.was || '') !== html) { box.was = html; box.innerHTML = html; box.hidden = !html; }
  }
  // Leads to a marked part, under the line, which stays in sight. gently: not when it can be seen already.
  function lead(c, x, gently) {
    const o = $('.sta-out'), el = x?.el; if (!el?.offsetParent) return; const wide = el.closest('.scroll'), a = el.getBoundingClientRect(), behavior = matchMedia('(prefers-reduced-motion:no-preference)').matches ? 'smooth' : 'auto';
    if (wide) { const b = wide.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) wide.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; }
    if (getComputedStyle(o).overflowY === 'visible') return el.scrollIntoView({ block: 'center', behavior });
    const b = o.getBoundingClientRect(), top = b.top + $(`[data-card="${c.uid}"] .sta-marks`).offsetHeight + 12; if (!gently || a.top < top || Math.min(a.bottom, a.top + 160) > b.bottom) o.scrollTo({ top: o.scrollTop + a.top - top, behavior });
  }
  // The marks are bright for ten seconds, then only the line above the result is left. Its links light them again.
  function glow(c) { const body = $(`[data-card="${c.uid}"] .ws-cb`); clearTimeout(c.fading); body.classList.remove('dim'); c.fading = setTimeout(() => body.classList.add('dim'), 10000); }
  const leadFirst = c => { c.fresh.seen = true; glow(c); lead(c, c.marks?.find(x => x.is === 'new') || c.marks?.[0], true); };
  // A choice is about to be made with x: the result as it stands is kept, to be compared with the new one. Choices made before that is there belong together.
  const only = (el, skip) => { const x = el.cloneNode(true); x.querySelectorAll(skip).forEach(y => y.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); };
  function hint(c, x) {
    const d = x.dataset, needs = testOf(c.id).needs, box = x.type === 'checkbox', typed_ = ['text', 'range'].includes(x.type), was = c.fresh, list = 'xadd' in d || 'ymore' in d;
    const counts = x.matches('button') || (d.n ? testOf(c.id).plan : d.pick ? needs[d.pick]?.endsWith('?') : d.opt ? !['first', 'second', 'event', 'measure'].includes(d.opt) : ['show', 'median', 'var', 'rep', 'back', 'group', 'ref', 'expect'].some(k => k in d) || list);
    const gone = () => { c.hint = c.fresh = null; }; if (!counts || (box ? !x.checked : d.pick && !x.value)) return gone();
    const value = x.tagName === 'SELECT' ? x.selectedOptions[0].text.replace(/^(ID|[#≡●]) /, '') : typed_ ? x.value : '', lab = x.closest('label'), name = x.matches('button') ? x.textContent : box ? only(lab, 'i') : x.ariaLabel || only(lab.querySelector('span') || lab, 'i, output').replace(typed_ ? / ?\([^)]*\)$/ : '', '');
    const key = Object.entries(d).filter(([k]) => k !== 'act' || x.matches('button')).map(l => l.join('=')).join(), label = list ? value : [name, value].filter(Boolean).join(' · '), labels = typed_ && !value.trim() ? [] : [label];   // an emptied box marks nothing, but what is typed next is compared with what stood there before
    if (c.hint?.key === key) { c.hint.labels = labels; return; }
    if (typed_ && was?.key === key) { c.hint = { ...was, labels, seen: false }; return; }   // still typing
    if (!c.last?.b || c.stop) return gone();
    if (c.hint) { Object.assign(c.hint, { key, says: '', labels: [...new Set([...c.hint.labels, ...labels])] }); return; }
    c.hint = c.sig === null || c.busy || old(c) ? null : { key, labels, says: SAYS[key], base: snap($(`[data-card="${c.uid}"] .ws-cb`), lang()) };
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
  const byHandList = () => (auto() ? [] : st.cards.filter(c => may(c) && ran(c) && old(c)));
  function mark() { if (!sheet) return; for (const c of st.cards) if (c.last) status(c); else paintCard(c); paintLine(); const some = st.cards.some(c => c.last?.b && !c.stop); host.querySelectorAll('.ws-all').forEach(x => { x.hidden = !some; }); const c = cur(), s = $('#sta-stop'); if (s) { const x = c && !old(c) && c.stop ? t(...c.stop) : ''; if (s.textContent !== x) s.textContent = x; } }
  function paintOut() {
    const o = $('.sta-out'), have = new Map([...o.children].map(x => [x.dataset.card, x]));
    if (!st.cards.length) o.innerHTML = `<ol class="ws-start"><li><b>${T('Your table')}</b>${T('Type it, paste it from Excel, or open a file.')}</li><li><b>${T('Your question')}</b>${T('Choose a test, and the columns it should use.')}</li><li><b>${T('Your answer')}</b>${T('The result, a plot and a text for your article appear here.')}</li></ol><div class="tools">${act('tests', 'Choose a test', 'primary')}</div>`;
    else { for (const x of [...o.children]) if (!st.cards.some(c => String(c.uid) === x.dataset.card)) x.remove(); st.cards.forEach((c, i) => { let el = have.get(String(c.uid)); if (!el) { el = document.createElement('article'); el.className = 'ws-card'; el.dataset.card = c.uid; el.setAttribute('aria-labelledby', `ws-c${c.uid}`); el.innerHTML = `<header></header><div class="ws-cb"><div class="sta-marks" hidden></div>${['note', 'sum', 'bar', 'article', 'checks', 'plot', 'tables', 'files'].map(p => `<section data-part="${p}"></section>`).join('')}</div>`; } if (o.children[i] !== el) o.insertBefore(el, o.children[i] || null); el.classList.toggle('shut', !!c.shut); paintCard(c); }); }
    mark();
  }

  // The plot's names: what was typed, or what the columns are called.
  const column_ = c => { const nums = (c.last.b.facts.vars || c.last.b.facts.terms)?.map((v, i) => [i, v.name, v.kind]) || []; return { nums, at: nums.some(v => v[0] === c.at) ? c.at : nums[0]?.[0] }; };   // one column is drawn for the descriptives
  const kindsFor = c => { const k = c.last.kinds; if (c.id !== 'desc') return k; const { nums, at } = column_(c), count = nums.find(v => v[0] === at)?.[2] === 'count'; return k.filter(x => (x === 'bars') === count); };
  function modelAxes(id, F, n, term, normal) {
    if (!isModel(id)) return {}; const y = n.y || '', e = F.ys?.[0];
    const by = n.x && n.y ? t('{a} minus {b}', { a: unitOf(n.x)[0], b: unitOf(n.y)[0] }) : '', plan = F.goal && ['share', 'mean'].includes(F.goal);
    return { agree: F.names?.length === 2 ? [F.names[1], F.names[0]] : ['', ''], answers: ['', t('Percentage of the ratings')], raters: [t('Rated people, from the lowest mean to the highest'), t('Rating')], ba: [t('Mean of the two methods'), F.percent ? `${by}, %` : by], same: [n.x, y], drop: [t('Cronbach’s alpha without the question'), ''], power: [t('People in all'), plan ? t(F.goal === 'share' ? 'Margin of error, percentage points' : 'Margin of error') : t('Power, %')], partial: [n.x, y].map(x => t('{x}, adjusted', { x: x || '' })), emm: [term, id === 'logit' ? t('Chance of “{e}”, %', { e }) : t('{y}, adjusted mean', { y })], rvf: [t('Fitted value'), t('Residual')], qqr: [normal, t('Residual, in SDs')], cook: [t('Row of the table'), t('Cook’s distance')], odds: [t(id === 'cox' ? 'Hazard ratio (95% CI)' : 'Odds ratio (95% CI)'), ''],
      roc: [t('100 − specificity, %'), t('Sensitivity, %')], spread: [y, F.name], ph: [F.time, t('Log hazard ratio')], surv: [F.time, t('Still free of the event')], fell: [F.time, t('Had the event')], course: ['', y ? t('{y}, mean and 95% CI', { y }) : t('Mean and 95% CI')], people: ['', y] };
  }
  function figure(c) {
    const { last } = c; if (!last?.kinds.length) return null; const { id, names, b } = last, L = c.look, k = kindsFor(c), of = of_(c), F = of === undefined ? b.facts : b.parts[of].facts, kind = k.includes(c.kind) ? c.kind : k[0], [, w, h] = SIZES[L.size], { nums, at } = column_(c);
    const y = id === 'desc' ? nums.find(v => v[0] === at)[1] : of !== undefined ? b.parts[of].name : names.y || '', people = t('Number of people'), normal = t('Expected if normal'), g = names.g || (id === 'desc' ? b.facts.by : '') || '';
    const axis = { box: [g, y], violin: [g, y], violin1: [g, y], bars: [y, t(g ? 'Percentage of the group' : 'Percentage of people')], share: ['', `${F.names?.[0]}, %`], fitted: [y, people], pairs: ['', ''], heat: ['', ''], box1: [g, y], pbox: ['', ''], lines: ['', ''], means: [g, y ? t('{y}, mean and 95% CI', { y }) : t('Mean and 95% CI')], qq: [normal, y], qq1: [normal, y], dqq: [normal, t('The change')], dhist: [t('The change'), people], hist: [y, people], dodge: [g, t('Percentage of the group')], stack: [g, t('Percentage of the group')], twice: ['', F.ys ? `${F.ys[0]}, %` : ''], fit: [names.x, y], points: [names.x, y], ...modelAxes(id, F, names, nums.find(v => v[0] === at)?.[1], normal) }[kind];
    return { kind, at, of, show: L.show?.[kind], ...(isModel(id) && { risk: t('At risk'), area: t('AUC') }), title: L.title, sub: L.result && !['qq', 'qq1', 'dqq', 'qqr', 'rvf', 'cook', 'ph', 'spread', 'roc', 'answers', 'same', 'drop'].includes(kind) ? bare(said(c).sub) : '', x: L.x || bare(axis[0]), y: L.y || bare(axis[1]), legend: id === 'size' ? t({ corr: 'Correlation', surv: 'Hazard ratio', anova: 'Cohen’s f' }[F.goal] || 'Difference') : isModel(id) ? names.g : names.y, colours: L.colours, w, h };
  }
  function request(c) { const p = figure(c); if (p) for (const k of ['title', 'sub', 'x', 'y', 'legend']) if (/[\u0590-\u08ff]/.test(p[k])) p[k] = `\u202b${p[k]}\u202c`; return p; }   // Arabic is read from the right inside the plot too
  const callOf = c => { const p = request(c); return p ? c.last.b.draw(p) : ''; };
  async function draw(c) {
    const p = request(c), call = p ? c.last.b.draw(p) : ''; if (!p) { c.call = call; c.drawn = null; return; } let r; $(`[data-card="${c.uid}"] [data-part="plot"]`)?.classList.add('busy');
    try { for (const k of packagesOf(c.id, p.kind)) await packages([k]); if (!isModel(c.id)) await packages(['ggplot2']); r = await svg(call, p.w, p.h); } catch (e) { r = { ok: false, error: e?.message }; }
    if (!alive(c) || !c.last?.b || callOf(c) !== call) return; c.call = call; c.drawn = r.ok ? { svg: r.value, size: r.size, call, label: `${nameOf(c)}: ${t(KIND[p.kind])}` } : { error: r.error }; paintCard(c); show(c);
  }
  function show(c) { const f = $(`[data-card="${c.uid}"] .sta-fig`), d = c.drawn; if (!f || !d) return; f.closest('[data-part]').classList.remove('busy'); if (d.error !== undefined) { f.innerHTML = `<p class="ph">${T('The plot could not be drawn.')} ${esc(d.error)}</p>`; return; } d.svg = mount(f, d.svg, d.size, d.label) || d.svg; f.closest('.result-plate').style.maxWidth = `${Math.round(d.size.w * 118)}px`; }

  // ---- drawing the page
  const listHTML = () => SETS.map(g => `<section><p class="tg-h">${T(g)}</p><div class="cv-menu">${TESTS.filter(x => x.set === g).map(x => `<button type="button" data-test="${x.id}"><span>${T(x.name)}</span><small>${T(x.sub)}</small></button>`).join('')}</div></section>`).join('');
  function paintForm(to) { const c = cur(); $('.sta-test').innerHTML = c ? formHTML(c) : `<h2>${T('Choose a test')}</h2><button class="btn sm" type="button" data-act="help">${T('Not sure? Pick your columns')}</button><div class="ws-list cv">${listHTML()}</div>`; if (to) $(to)?.focus(); }
  function paintData() { $('.ws-top').innerHTML = topHTML(); $('.ws-foot').innerHTML = footHTML(); }
  // What the left side shows (data or test), or on a phone also the result.
  function show_(v) {
    st.view = v; if (v !== 'out') { st.left = v; if (st.max === 'out') maximize(''); } else if (st.max === 'left') maximize(''); const w = $('.ws'); w.dataset.see = v; w.dataset.left = st.left; if (v === 'out') $('.ws-tab[data-see="out"]').classList.remove('new');
    if (v === 'out' && small.matches && cur()?.fresh && !cur().fresh.seen) leadFirst(cur());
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
      <section class="ws-right" aria-label="${T('Results')}"><div class="ws-bar"><h2>${T('Results')}</h2><span class="ws-all" hidden>${ALL()}</span>${wide('out')}</div><div class="ws-list-up" role="group" aria-label="${T('Results')}"></div><p class="sr" role="status" id="sta-say"></p><div class="ws-out sta-out" tabindex="0"></div><div class="ws-all ws-all-foot" hidden>${ALL()}</div></section>
      </div><dialog class="ws-tests" aria-labelledby="ws-tests-h"><div class="ws-tests-top"><h2 id="ws-tests-h">${T('Choose a test')}</h2><button class="ic" type="button" data-act="shut" aria-label="${T('Close')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button><button class="btn sm ws-help" type="button" data-act="help" aria-expanded="false">${T('Not sure? Pick your columns')}</button><input type="search" id="ws-find" placeholder="${T('Search, such as paired or chi')}" aria-label="${T('Search for a test')}"></div>
        <div class="ws-advise" hidden></div><div class="ws-list cv">${listHTML()}<p class="hint" id="ws-none" hidden>${T('No test has that word.')}</p></div></dialog>
      <dialog class="ws-ask" aria-labelledby="ws-ask-h"><h2 id="ws-ask-h">${T('Keep your tests?')}</h2><p>${T('They can run again on the new table. Columns are found by their names.')}</p><div class="tools"><button class="btn primary" type="button" data-ask="keep">${T('Replace the data and run them again')}</button><button class="btn" type="button" data-ask="fresh">${T('Start fresh')}</button><button class="btn quiet" type="button" data-ask="">${T('Cancel')}</button></div></dialog>
      <dialog class="ws-ask ws-paste" aria-labelledby="ws-paste-h"><h2 id="ws-paste-h">${T('Paste your table')}</h2><p id="ws-paste-p">${T('Copy the cells in Excel, then press Ctrl+V here (⌘V on a Mac). On a phone, hold the box and choose Paste.')}</p><textarea rows="5" dir="auto" spellcheck="false" aria-labelledby="ws-paste-h" aria-describedby="ws-paste-p"></textarea><div class="tools"><button class="btn primary" type="button" data-act="pasted">${T('Use this table')}</button><button class="btn quiet" type="button" data-act="unpaste">${T('Cancel')}</button></div></dialog>`;
    sheet = initSheet({ box: $('.sh'), t, rtl: () => document.documentElement.dir === 'rtl', changed, fresh: () => !!st.sample || !!st.own?.pure, whole: rows => load({ ...sheet.table.src, name: st.own?.name, book: [{ rows }], at: 0 }), head: i => column.open(i), locked: () => toast(t('A worked-out column cannot be pasted over. Choose a cell beside it.')), leave: () => $('.ws-foot button').focus() }); column = initColumn({ host, t, sheet: () => sheet, make: () => maker }); maker = initMake({ host, t, sheet: () => sheet, say: x => toast(x) }); sender = initSend({ host, t, send });
    if (table) sheet.load(table); if (st.own) read(); split(st.split ?? 45); maximize(st.max); paintData(); paintForm(); paintOut(); show_(st.view);
  }
  // "Not sure? Pick your columns": the tests that fit them, each ready with those columns.
  let chosen = new Set(), advice = [];
  function paintAdvice() {
    const l = st.own ? st.own.cols : egg('birth').cols, on = l.filter(c => chosen.has(c.name)), box = $('.ws-advise'); advice = advise(on);
    box.innerHTML = `<p class="hint">${T('Press the columns your question is about, such as the outcome and the groups.')}</p><div class="sta-choices">${l.filter(c => c.type !== 'id' && c.levels.length).map(c => `<button type="button" class="ws-pill sta-choice" data-choice="${esc(c.name)}" aria-pressed="${chosen.has(c.name)}">${sign([c.type])} <bdi>${esc(c.name)}</bdi></button>`).join('')}</div>${advice.length ? `<ol class="ws-fit">${advice.map((x, i) => `<li><button type="button" data-advice="${i}"><b>${T(testOf(x.id).name)}</b>${i ? '' : `<em>${T('Fits best')}</em>`}<span>${T(x.why)}</span></button></li>`).join('')}</ol>` : on.length ? `<p class="hint">${T('No test here fits these columns together. Try two or three.')}</p>` : ''}`;
  }
  function help(on) { $('.ws-advise').hidden = !on; $('.ws-help').ariaExpanded = String(on); $('.ws-tests .ws-list').hidden = $('#ws-find').hidden = on; if (on) { const l = st.own?.cols.map(c => c.name) || []; chosen = new Set([...chosen].filter(n => !st.own || l.includes(n))); paintAdvice(); } }
  const address = () => { const c = cur(); if (!st.tour && c?.asked && host.offsetParent) history.replaceState(history.state, '', `#stats/${c.id}`); };
  // The card whose choices stand on the left.
  function pick(c, { to, scroll = true } = {}) {
    st.now = c?.uid ?? 0; address(); sample(); paintData(); paintForm(to); paintOut(); refresh();
    if (scroll && c) { const o = $('.sta-out'), el = $(`[data-card="${c.uid}"]`), soft = matchMedia('(prefers-reduced-motion:no-preference)').matches ? 'smooth' : 'auto'; if (el?.offsetParent) { if (getComputedStyle(o).overflowY === 'visible') el.scrollIntoView({ block: 'start', behavior: soft }); else o.scrollTo({ top: el.offsetTop - o.offsetTop - 14, behavior: soft }); } }
  }
  // Another test, in a card of its own. The example that was there from the start makes room for the first test the person chooses.
  function add(id, more = {}, { after = null, ...o } = {}) {
    const c = make(id, { asked: true, ...more }), first = st.cards.length === 1 && !st.cards[0].asked ? 0 : -1, at = after ? st.cards.indexOf(after) + 1 : st.cards.length;
    if (first === 0 && !after) st.cards = [c]; else st.cards.splice(at, 0, c); pick(c, o); return c;
  }
  const landing = () => { if (!st.cards.length && !st.own) st.cards = [make('t2')]; if (!cur()) st.now = st.cards.at(-1)?.uid ?? 0; };

  // ---- the person's table
  let eg = null;   // the example's table as it was put on the sheet
  const pure = s => !!s.of && s.of === eg?.of && s.cols.every(c => c.made || !c.cells.some(Boolean) || eg.cols.some(x => x.cells === c.cells));   // a list of cells is never changed in place, so the same list holds the same values
  const read = () => { const s = sheet.table, v = sheet.view, kept = st.own && st.cards.some(c => mode(c) === 'data'); st.sample = s === eg ? eg : null; st.own = (v.cols.length || kept) && !st.sample ? { name: s.src?.name, cols: v.cols, n: v.n, out: v.out, off: v.off, of: s.of, pure: pure(s), filters: (s.filters || []).filter(f => f.on && s.cols.some(c => c.name === f.col)).map(filterText) } : null; };
  const lay = (id, rows, order) => { const s = fromRows(rows, sheet.nameOf, true); eg = { ...s, of: id, cols: s.cols.map(c => (!c.cells.some(Boolean) ? c : order ? { ...c, type: 'ordinal', order } : id === 'judges' ? { ...c, type: 'number' } : c)) }; sheet.load(eg); read(); };
  // The example of the test on the left stands on the sheet, to be changed like any table, until the person has a table or empties the sheet.
  function sample(asked = false) {
    const c = cur(), id = c ? EG[c.id][0] : ''; if (st.own || st.tour || !id || COUNTS.includes(id) || st.sample?.of === id || (!asked && !st.sample && (st.blank || !c.asked || mode(c) === 'paper'))) return;
    lay(id, example(id, t), ORDER[id]?.map(x => t(x)));
  }
  // Only if the person asks, the table is kept in this browser (st.kept: where, see owner.js). The other sheets of a file are not.
  let keeper = 0;
  const write = () => { clearTimeout(keeper); keeper = 0; const { src, out, ...rest } = sheet.table; st.kept.write({ ...rest, out: [...out], src: src && { name: src.name } }); };
  function keepNow() {
    if (!st.kept || !sheet) return; const s = store(); if (st.kept.key !== s.key) { st.kept.drop(); st.kept = s; }   // the person signed in since: it is theirs now
    try { write(); } catch { unkeep(); paintData(); toast(t('This browser has no room to keep the table. It stays until you close or reload the page.')); }
  }
  function unkeep() { clearTimeout(keeper); keeper = 0; try { st.kept?.drop(); } catch { /* storage unavailable */ } st.kept = null; }
  addEventListener('pagehide', () => { if (keeper) keepNow(); });
  function restore() { const at = store(), s = at.read(), was = sheet.table; if (!s?.cols?.some(c => c.cells?.some(Boolean))) return; st.kept = at; const now = { ...s, out: new Set(s.out) }; sheet.load(now); changed(now, was); }
  // Its result goes. It comes back after a press, or by itself if the person has pressed Run for this kind of data before.
  const rest = c => Object.assign(c, { last: null, drawn: null, call: null, sig: null, stop: null, lost: null, none: false, go: false, busy: false, hint: null, fresh: null });
  const turn = (c, to) => { c.mode = to; c.asked = true; if (!ran(c)) rest(c); };   // a table of people, or numbers from a paper
  const renew = c => Object.assign(rest(c), { ran: new Set([...c.ran].filter(x => x !== 'data')), pick: {}, by: new Set(), opts: {}, look: { ...c.look, title: '', x: '', y: '' }, seeded: '', wide: undefined, all: false, done: false });   // the names on its plot told of the other table
  // After every edit: the cards that use what changed are worked out again (refresh).
  function changed(now, was) {
    const had = !!st.own; read(); st.why = ''; if (st.kept) { clearTimeout(keeper); keeper = setTimeout(keepNow, 400); }
    if (had || now.of) now.cols.forEach((c, i) => { const o = was.cols[i]; if (!o || o.name === c.name || o.cells !== c.cells || now.cols.some(x => x.name === o.name)) return; const swap = n => (n === o.name ? c.name : n); for (const { pick: p, opts } of st.cards) { if (opts.ref?.[o.name]) opts.ref = { ...opts.ref, [c.name]: opts.ref[o.name] }; for (const k in p) p[k] = Array.isArray(p[k]) ? p[k].map(swap) : swap(p[k]); if (opts.median) opts.median = opts.median.map(swap); } });
    // Another table: the tests stay and look for their columns in it. Those of an example that was only changed keep theirs.
    if (had !== !!st.own || was.of !== now.of) {
      const same = c => !!now.of && was.of === now.of && EG[c.id][0] === now.of; st.cards = st.cards.filter(c => (mode(c) === 'paper' ? c.mine : c.asked || same(c)));
      for (const c of st.cards) if (mode(c) === 'data') { if (same(c)) { if (!had) c.opts = withEg(c); c.asked = true; } else renew(c); } landing(); paintOut();
    }
    for (const c of st.cards) if (c.hint || c.fresh) { c.hint = c.fresh = null; paintCard(c); }   // the data changed, not a choice
    paintData(); paintForm(); refresh(now.cols === was.cols ? 150 : 300);
  }
  // Another table in the place of this one. fresh: without the tests either.
  function load(src, { head, fresh = false } = {}) {
    const was = sheet.table, had = !!st.own && !st.own.of, cards = st.cards, now = st.now; let s = { ...fromRows(src.book[src.at].rows, sheet.nameOf, head), src }; if (fresh) { st.cards = cards.filter(c => mode(c) === 'paper' && c.mine); landing(); } else if (had) s = carry(was, s, sheet.nameOf);
    sheet.commit(s); if (fresh) pick(cur(), { scroll: false }); show_('data'); if (had) toast(t(fresh ? 'The new table is in place.' : 'The new table is in place. The columns kept their choices.'), { label: t('Undo'), fn: () => { if (fresh) { st.cards = cards; st.now = now; } sheet.undo(); pick(cur(), { scroll: false }); } });
  }
  const ask = () => new Promise(res => { const d = $('.ws-ask'); d.returnValue = ''; d.addEventListener('close', () => res(d.returnValue), { once: true }); d.showModal(); });
  async function openFile(f) {
    try { const book = (await readFile(f.name, await f.arrayBuffer(), { lang: lang() })).filter(s => !s.hidden && s.rows.length); if (!book.length) throw { why: 'empty' }; const keep = st.own && !st.own.of && st.cards.some(c => mode(c) === 'data') ? await ask() : 'keep'; if (keep) load({ name: f.name, book, at: 0 }, { fresh: keep === 'fresh' }); }
    catch (e) { st.why = t(WHY[e?.why] || WHY.kind); paintData(); }
  }
  // The Paste button reads what was copied. Where the browser does not allow that, a box takes it from the keys.
  async function pasteFrom() {
    let s = ''; try { s = await navigator.clipboard.readText(); } catch { /* not allowed */ } if (s.trim() && sheet.paste(s)) return sheet.focus();
    const d = $('.ws-paste'); d.querySelector('textarea').value = ''; d.showModal(); d.querySelector('textarea').focus();
  }
  function pasted(s) { if (!s.trim()) return $('.ws-paste textarea').focus(); $('.ws-paste').close(); sheet.paste(s); sheet.focus(); }
  // all: the tests go too. Otherwise those the person chose stay, on their examples.
  function forget(all) {
    unkeep(); const own = !!st.own; st.own = st.sample = null; st.blank = true; st.cards = st.cards.filter(c => (c.mine && mode(c) === 'paper') || (!all && c.asked)); if (own) for (const c of st.cards) if (mode(c) === 'data') renew(c);
    st.why = ''; sheet?.load(empty(sheet.nameOf)); landing();
  }

  // ---- what people do
  const small = matchMedia('(max-width:899px)'), set = (o, path, v) => { const l = path.split('.'), end = l.pop(); l.reduce((x, k) => x[k], o)[end] = v; };
  host.addEventListener('change', e => {
    const x = e.target, d = x.dataset, c = of(x), o = c?.opts;
    if (x.matches('[data-file]')) { const f = x.files[0]; x.value = ''; if (f) openFile(f); return; }
    if ('sheet' in d) return load({ ...sheet.table.src, at: +x.value });
    if ('keep' in d) { if (x.checked) { st.kept = store(); keepNow(); } else unkeep(); paintData(); return $('[data-keep]')?.focus(); }
    if ('sift' in d) return sheet.commit({ ...sheet.table, filters: sheet.table.filters.map((f, i) => (i === +d.sift ? { ...f, on: x.checked } : f)) });
    if ('head' in d) return sheet.commit(promote(sheet.table, x.checked, sheet.nameOf));
    if (x.type !== 'text' && !d.n && x.closest('.sta-form')) hint(c, x);
    if ('auto' in d) { st.auto = x.checked; paintForm(); paintOut(); return refresh(); }
    // A column of another kind, from "Show all columns": it becomes the kind this box needs, on the sheet too.
    if ((d.pick || d.slot) && x.value.includes(':')) { const [i, type] = x.value.split(':'), at = cols(c)[i], key = d.pick; if (key) c.pick[key] = at.name, c.by.add(key); else { const l = picks(c).cols.map(j => cols(c)[j]?.name); l[d.slot] = at.name; c.pick.cols = l; } if (key === 'g') delete o.first, delete o.second; sheet.commit(setColumn(sheet.table, at.at, { type })); return toast(t('“{name}” is now {kind}.', { name: at.name, kind: t(KINDS[type]) }), { label: t('Undo'), fn: () => sheet.undo() }); }
    if ('ymore' in d) { if (x.value !== '') c.pick.ys = [...(c.pick.ys || []), cols(c)[x.value].name]; paintForm('[data-ymore]'); return refresh(); }
    if (d.slot) { const l = picks(c).cols.map(i => cols(c)[i]?.name), was = l[d.slot], v = cols(c)[x.value]?.name; if (l[1 - d.slot] === v) l[1 - d.slot] = was; l[d.slot] = v; c.pick.cols = l; delete o.measure; paintForm(`[data-slot="${d.slot}"]`); return refresh(); }
    if (d.group) { const i = +d.group, l = picks(c).cols.filter(j => j !== undefined); c.pick.cols = (x.checked ? [...l, i] : l.filter(j => j !== i)).sort((a, b) => a - b).map(j => cols(c)[j].name); delete o.measure; paintForm(`[data-group="${i}"]`); return refresh(); }
    if (d.xadd) { const p = picks(c), n = cols(c)[x.value].name; c.pick[d.xadd] = [...(c.pick[d.xadd] || (p[d.xadd] || []).map(i => cols(c)[i].name)), n]; paintForm(`[data-xadd="${d.xadd}"]`); return refresh(); }
    if (d.ref) { o.ref = { ...o.ref, [d.ref]: x.value }; return refresh(); }
    if (d.rep) { const i = +d.rep, now = picks(c).ms.filter(j => j !== i); c.pick.ms = (x.checked ? [...now, i] : now).sort((a, b) => a - b).map(j => cols(c)[j].name); delete o.measure; paintForm(`[data-rep="${i}"]`); return refresh(); }
    if (d.back !== undefined) { o.back = [...(options(c).back || []).filter(n => n !== d.back), ...(x.checked ? [d.back] : [])]; paintForm(`[data-back="${CSS.escape(d.back)}"]`); return refresh(); }
    if (d.n && x.tagName === 'SELECT') return paintForm(`[data-n="${d.n}"]`);
    if (d.show) { const l = o.show || (c.id === 'cmat' ? ['stars'] : []); o.show = x.checked ? [...l, d.show] : l.filter(v => v !== d.show); return refresh(); }
    if (d.layer) { const kind = kindsFor(c).includes(c.kind) ? c.kind : kindsFor(c)[0], now = Object.keys(PARTS).filter(k => $(`[data-card="${c.uid}"] [data-layer="${k}"]`).checked); if (!now.length) { x.checked = true; return; } c.look.show = { ...c.look.show, [kind]: now }; return refresh(); }
    if (d.pick) { c.pick[d.pick] = x.value === '' ? null : cols(c)[x.value].name; c.by.add(d.pick); if (d.pick === 'g') delete o.first, delete o.second; if (['y', 'before', 'event'].includes(d.pick)) delete o.event; paintForm(`[data-pick="${d.pick}"]`); return refresh(); }
    if (d.var !== undefined) { const i = +d.var, now = picks(c).vars; c.pick.vars = (x.checked ? [...now, i] : now.filter(j => j !== i)).sort((a, b) => a - b).map(j => cols(c)[j].name); paintForm(`[data-var="${i}"]`); return refresh(); }
    if (d.median !== undefined) { o.median = (o.median || []).filter(n => n !== d.median); if (x.value) o.median.push(d.median); return refresh(); }
    if (d.opt && x.type !== 'text') {
      const was = options(c); o[d.opt] = x.type === 'checkbox' ? x.checked : x.value;
      if (['first', 'second'].includes(d.opt)) { const other = d.opt === 'first' ? 'second' : 'first'; o[other] = was[other] === x.value ? was[d.opt] : was[other]; paintForm(`[data-opt="${d.opt}"]`); } else if (d.opt === 'equal' && c.id === 'anova') paintForm('[data-opt="equal"]');
      return refresh();
    }
    if (d.kind !== undefined) c.kind = x.value; else if (d.at !== undefined) c.at = +x.value; else if (d.look === 'result') c.look.result = x.checked; else if (d.look && x.tagName === 'SELECT') c.look[d.look] = x.value; else return; refresh();
  });
  host.addEventListener('input', e => {
    const x = e.target, d = x.dataset, c = of(x);
    if (x.id === 'ws-find') return find(x.value); if (x.type === 'range') { x.closest('label').querySelector('output').textContent = t('{n}%', { n: x.value }); return; } if (x.closest('.sta-form') && (d.n || x.type === 'text')) hint(c, x); if (d.n) { const was = isExample(c); touch(c); set(paper(c), d.n, x.value); if (was) mineNow(c); refresh(300); } else if (d.opt && x.type === 'text') { c.opts[d.opt] = x.value; refresh(300); } else if (d.expect !== undefined) { c.opts.expect = { ...c.opts.expect, [d.expect]: x.value }; refresh(300); } else if (d.look && x.type === 'text') { c.look[d.look] = x.value; refresh(150); }
  });
  // The first number typed over an example: its note goes, and the way back to it appears.
  function mineNow(c) { $('.sta-test .sta-eg')?.remove(); if (!$('.sta-test [data-act="example"]')) $('.sta-test [data-act="wipe"]')?.insertAdjacentHTML('beforebegin', BACK()); paintCard(c); }
  host.addEventListener('toggle', e => { if (e.target.matches('.sta-more')) cur().more = e.target.open; }, true);
  // A block of numbers copied from a paper or from Excel goes into the boxes, from the one that has the cursor.
  host.addEventListener('paste', e => {
    if (e.target.matches?.('.ws-paste textarea')) { const s = e.clipboardData.getData('text/plain'); if (s.trim()) { e.preventDefault(); pasted(s); } return; }
    const grid = e.target.closest?.('.sta-grid'), block = grid && cellsOf(e.clipboardData.getData('text/plain')).filter(r => r.some(x => x.trim())); if (!grid || block.flat().length < 2) return; e.preventDefault();
    const c = cur(), v = paper(c), r0 = e.target.closest('tr').rowIndex - 1, c0 = [...e.target.closest('tr').querySelectorAll('input')].indexOf(e.target); touch(c); if (r0 < 0) { block[0].forEach((x, j) => { const i = grid.rows[0].querySelectorAll('input')[c0 + j]; if (i) set(v, i.dataset.n, x.trim()); }); paintForm(`[data-n="${e.target.dataset.n}"]`); return refresh(300); }
    const most = +grid.dataset.most || v.rows?.length || 2, width = v.rows?.[0]?.length; if (Array.isArray(v.rows?.[0])) while (v.rows.length < Math.min(most, r0 + block.length)) v.rows.push([t('Group {n}', { n: v.rows.length + 1 }), ...Array(width - 1).fill('')]);
    const path = (i, j) => (Array.isArray(v.rows?.[0]) ? (i < v.rows.length && j < width ? `rows.${i}.${j}` : '') : grid.rows[i + 1]?.querySelectorAll('input')[j]?.dataset.n); block.forEach((row, i) => row.forEach((x, j) => { const p = path(r0 + i, c0 + j); if (p) set(v, p, x.trim()); })); paintForm(`[data-n="${e.target.dataset.n}"]`); refresh(300);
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
  // The script says how the columns it reads were made and which rows were left out: data.csv already holds the result.
  const scriptOf = c => { const { last: l } = c, use = new Set(Object.values(l.inp.pick || {}).flat().map(i => l.inp.cols?.[i]?.name)), notes = [...l.made.filter(x => use.has(x.name)).map(x => `${x.name}: ${recipe(x)}`), ...(l.sieve ? [`Only rows with ${l.sieve.list.join('; ')} (${l.sieve.n} left out)`] : [])].map(x => `# ${x.replace(/\s+/g, ' ')}\n`).join(''), s = l.b.script(nameOf(c), figure(c)), i = s.search(/^(?!#)/m); return s.slice(0, i) + notes + s.slice(i); };
  // ---- every result at once: one Word file, or one script with the tables it reads
  const found = c => (c.last?.b ? studies(c.last) : []), ready = () => st.cards.filter(c => c.last?.b && !c.stop && !old(c)), ALL = () => `<button class="btn sm" type="button" data-act="allword">${T('All to Word')}</button><button class="btn sm" type="button" data-act="allscript">${T('One R script')}</button>`;
  const every = () => { const l = ready(); if (!l.length) { toast(t('No result is ready yet.')); return null; } if (l.some(c => !c.last.example) && !allow('stats')) return null; if (l.length < st.cards.length) toast(t('Results left out because they are not up to date: {n}', { n: st.cards.length - l.length })); return l; };
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  async function allWord(b) {
    const l = every(); if (!l) return; b.disabled = true;
    try {
      const out = []; for (const c of l) { if (kindsFor(c).length && c.call !== callOf(c)) await draw(c); const d = c.drawn; out.push({ name: nameOf(c), uses: uses(c), words: said(c), ...(d?.svg && { png: await png(d.svg, d.size.w * 300, d.size.h * 300), w: d.size.w, h: d.size.h }) }); }
      save('pooled-statistics.docx', new Blob([await toWord(out, { t, lang: lang(), today: new Date().toLocaleDateString('en-CA') })], { type: DOCX }), DOCX);
    } catch { toast(t('The Word file could not be made. Try again.')); } b.disabled = false;
  }
  function allScript() {
    const l = every(); if (!l) return; const tables = new Map(), name = c => { if (!c.last.inp.cols) return ''; const s = dataCSV(c.last.inp.cols); if (!tables.has(s)) tables.set(s, tables.size ? `data-${tables.size + 1}.csv` : 'data.csv'); return tables.get(s); };
    const s = together(l.map(c => ({ title: nameOf(c), text: scriptOf(c), file: name(c) }))); if (!tables.size) return save('pooled-statistics.R', s, 'text/plain');
    save('pooled-statistics.zip', new Blob([bundle(s, Object.fromEntries([...tables].map(([a, b]) => [b, a])))], { type: 'application/zip' }), 'application/zip');
  }
  const file = c => `pooled-${testOf(c.id).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const resultCSV = w => { const q = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v), safe = v => bare(v).replace(/^(?=[=@\t])/, "'"); return '\ufeff' + [...(w.big ? [[w.label, w.big + (w.unit ? ` ${w.unit}` : ''), w.ci, w.note], []] : []), ...w.tables.flatMap(x => [[x.title], x.head, ...x.rows, ...(x.foot ? [[x.foot]] : []), []])].map(r => r.map(v => q(safe(v))).join(',')).join('\r\n'); };
  async function copyTable(c) {
    const w = said(c), cell = (tag, v, j) => `<${tag} style="padding:2px 8px;text-align:${j ? 'center' : 'start'}">${esc(bare(v))}</${tag}>`, line = 'border-top:1px solid;border-bottom:1px solid';
    const html = w.tables.map(x => `<p><b>${esc(x.title)}</b></p><table dir="${lang() === 'ar' ? 'rtl' : 'ltr'}" style="border-collapse:collapse;border-bottom:1px solid"><thead style="${line}"><tr>${x.head.map((v, j) => cell('th', v, j)).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((v, j) => cell('td', v, j)).join('')}</tr>`).join('')}</tbody></table>${x.foot ? `<p>${esc(x.foot)}</p>` : ''}`).join(''), text = w.tables.map(x => [x.head, ...x.rows].map(r => r.map(bare).join('\t')).join('\n')).join('\n\n');
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]); toast(t('Copied to the clipboard')); } catch { copy(text); }
  }
  // Enter, or the button: the first run of a test, and later ones where results wait for a press.
  function start(c) {
    if (!c || (!isExample(c) && !allow('stats'))) return; const first = byHand(c), had = document.activeElement?.dataset.act === 'run'; c.ran.add(mode(c)); c.go = old(c); paintCard(c);
    if (c === cur()) $('.sta-test .run-row .btn').outerHTML = runButton(c); refresh(); if (first) show_('out'); if (had) $('.sta-out').focus({ preventScroll: true });   // the button that was pressed is gone
  }
  host.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return; const d = b.dataset, c = of(b);
    if (d.see) return show_(d.see); if (d.left) return show_(d.left); if (d.max) return maximize(st.max === d.max ? '' : d.max); if (b.closest('.sh, .sh-col')) return;
    if ('ask' in d) return $('.ws-ask').close(d.ask);
    if ('choice' in d) { if (!chosen.delete(d.choice)) chosen.add(d.choice); paintAdvice(); return $(`[data-choice="${CSS.escape(d.choice)}"]`)?.focus(); }
    if (d.advice) { const { id, pick: p, wide: w } = advice[d.advice]; $('.ws-tests').close(); show_('test'); return void add(id, st.own || EG[id][0] === 'birth' ? { pick: structuredClone(p), by: new Set(Object.keys(p)), seeded: 'birth', ...(w && st.own && { wide: true }) } : {}, { to: '[data-act="tests"]' }); }
    if ('mark' in d) { glow(c); return lead(c, c.marks?.[d.mark]); }
    if (['every', 'skew'].includes(d.act)) hint(c, b); else if ('wide' in d || d.xless || d.less || ['nothing', 'row', 'col', 'example'].includes(d.act)) c.hint = c.fresh = null;
    if ('wide' in d) { c.wide = !!d.wide; c.done = false; c.asked = true; paintForm(`.sta-shape [data-wide="${d.wide}"]`); paintOut(); return refresh(); }
    if (d.of) { c.of = +d.of; c.hint = c.fresh = null; paintCard(c); $(`[data-card="${c.uid}"] [data-of="${d.of}"]`)?.focus(); return refresh(); }
    if (d.test) { $('.ws-tests').close(); show_('test'); return void add(d.test, {}, { to: '[data-act="tests"]' }); }
    if (d.jump) { const to = st.cards.find(x => x.uid === +d.jump); if (st.view !== 'out' || !small.matches) show_(small.matches ? 'out' : 'test'); return pick(to); }
    if (d.repick) { show_('test'); return pick(c, { to: d.repick === 'cols' ? '[data-slot], [data-group]' : LISTS.includes(d.repick) ? `[data-xadd="${d.repick}"], [data-rep]` : `[data-pick="${d.repick}"]`, scroll: false }); }
    // The other test for the same columns, beside this one: names of columns that fit there too are kept.
    if (d.go) { const same = testOf(d.go).paper === testOf(c.id).paper && c.mine && mode(c) === 'paper'; return start(add(d.go, { seeded: c.seeded, pick: { ...c.pick }, by: new Set(c.by), opts: { ...c.opts }, look: { ...c.look }, wide: c.wide, ...(mode(c) === 'paper' && testOf(d.go).paper && { mode: 'paper' }), ...(same && { paper: structuredClone(paper(c)), mine: true }) }, { after: c })); }
    if (d.mode) { turn(c, d.mode); return pick(c, { to: `[data-mode="${d.mode}"]`, scroll: false }); }
    if (d.xless) { c.pick[d.xless] = c.pick[d.xless].filter(n => n !== d.name); paintForm(`[data-xadd="${d.xless}"]`); return refresh(); }
    if (d.less === 'y') { const n = cols(c)[d.i].name; c.pick.ys = c.pick.ys.filter(x => x !== n); paintForm('[data-ymore]'); return refresh(); }
    if (d.less) { touch(c); const v = paper(c), i = +d.i; if (d.less === 'row') { v.rows.splice(i, 1); v.cells?.splice(i, 1); } else { v.cols.splice(i, 1); v.cells.forEach(r => r.splice(i, 1)); } paintForm('[data-act="wipe"]'); return refresh(); }
    if (d.fig) { if (!c.drawn?.svg || !mayTake(c)) return; b.disabled = true; try { await download(c.drawn, file(c), d.fig); } finally { b.disabled = false; } return; }
    const at = st.cards.indexOf(c), swap = by => { const o = $('.sta-out'), top = b.getBoundingClientRect().top; [st.cards[at], st.cards[at + by]] = [st.cards[at + by], c]; paintOut(); const to = $(`[data-card="${c.uid}"] [data-act="${d.act}"]:not([disabled])`) || $(`[data-card="${c.uid}"] [data-act="edit"]`); to.focus({ preventScroll: true }); o.scrollTop += to.getBoundingClientRect().top - top; };
    switch (d.act) {
      case 'paste': return pasteFrom();
      case 'undo': case 'redo': sheet[d.act](); return ($(`[data-act="${d.act}"]:not([disabled])`) || $('.sh-in')).focus();
      case 'out': return sheet.outSelected();
      case 'calc': case 'recode': case 'filter': sheet.keep(); return maker[d.act]();
      case 'risky': return sheet.commit(dropColumns(sheet.table, st.own.cols.filter(x => x.auto && (x.personal || x.type === 'id')).map(x => x.at), sheet.nameOf));
      case 'pasted': return pasted($('.ws-paste textarea').value);
      case 'unpaste': return $('.ws-paste').close();
      case 'cut': { const n = sheet.deleteSelected(); toast(n ? t('Rows deleted: {n}', { n }) : t('Choose a cell in the row first.'), n ? { label: t('Undo'), fn: () => sheet.undo() } : undefined); return sheet.focus(); }
      case 'sample': if (!c || COUNTS.includes(EG[c.id][0])) { st.now = st.cards.find(x => !COUNTS.includes(EG[x.id][0]))?.uid ?? 0; if (!st.now) { const x = make('t2', { asked: true }); st.cards.push(x); st.now = x.uid; } } st.blank = false; sample(true); show_('data'); return pick(cur(), { scroll: false });
      case 'blank': case 'clear': forget(d.act === 'clear'); pick(cur(), { scroll: false }); return sheet.focus();
      case 'paper': show_('test'); if (c && isExample(c) && testOf(c.id).paper) { turn(c, 'paper'); return pick(c, { to: '[data-n]' }); } return void add('t2', { mode: 'paper' }, { to: '[data-n]' });
      case 'help': if (!$('.ws-tests').open) { $('.ws-tests').showModal(); return help(true); } return help($('.ws-advise').hidden);
      case 'all': c.all = !c.all; return paintForm('[data-act="all"]');
      case 'every': case 'nothing': { const l = cols(c), p = picks(c); c.pick.vars = d.act === 'nothing' ? [] : l.filter((x, i) => fits(c.id === 'cmat' ? 'rank' : 'any', x) && i !== p.by).map(x => x.name); paintForm(`[data-act="${d.act}"]`); return refresh(); }
      case 'skew': { if (!isExample(c) && !allow('stats')) return; const l = cols(c), v = picks(c).vars.map(i => l[i]).filter(x => x.type === 'number'), code = `lapply(list(${v.map(x => `c(${x.nums.filter(n => n !== null).join(', ')})`).join(', ')}), function(x) { n <- length(x); s <- if (n > 2 && sd(x) > 0) mean((x - mean(x))^3) / mean((x - mean(x))^2)^1.5 else 0; list(n = n, s = s, p = if (n > 2 && sd(x) > 0) shapiro.test(if (n > 5000) x[seq_len(5000)] else x)$p.value else 1) })`; b.disabled = true;
        const r = await run(code); b.disabled = false; if (!r.ok || !alive(c)) return; c.opts.median = v.filter((x, i) => { const z = [].concat(r.value)[i]; return z.p < 0.05 && (z.n < 50 || Math.abs(z.s) > 0.5); }).map(x => x.name); paintForm('[data-act="skew"]'); toast(t('Shown as a median: {list}', { list: c.opts.median.join(', ') || t('none') })); return refresh(); }
      case 'paired': { const [x, y] = picks(c).cols.map(i => cols(c)[i].name).sort((m, n) => place_(cols(c), m) - place_(cols(c), n)); return void add('tpair', { pick: { before: x, after: y }, by: new Set(['before', 'after']) }, { after: c }); }
      case 'tests': help(false); $('#ws-find').value = ''; find(''); $('.ws-tests').showModal(); return;
      case 'shut': return $('.ws-tests').close();
      case 'run': return start(c);
      case 'update': for (const x of byHandList()) x.go = true; return refresh();
      case 'edit': show_('test'); return pick(c, { to: small.matches ? undefined : '#sta-h', scroll: false });
      case 'twin': return void add(c.id, { seeded: c.seeded, mode: c.mode, wide: c.wide, of: c.of, more: c.more, pick: structuredClone(c.pick), by: new Set(c.by), opts: structuredClone(c.opts), look: { ...c.look }, kind: c.kind, at: c.at, ran: new Set(c.ran), mine: c.mine, paper: c.mine ? structuredClone(c.paper) : null }, { after: c });
      case 'higher': return swap(-1);
      case 'lower': return swap(1);
      case 'fold': c.shut = !c.shut; c.asked = true; paintOut(); return refresh();
      case 'remove': { st.cards.splice(at, 1); if (c === cur()) st.now = (st.cards[at] || st.cards[at - 1])?.uid ?? 0; pick(cur(), { scroll: false }); toast(t('Removed: {name}', { name: nameOf(c) }), { label: t('Undo'), fn: () => { st.cards.splice(at, 0, c); c.sig = null; pick(c); } }); return; }
      case 'row': { touch(c); const v = paper(c), fit = c.id === 'gof', n = t(fit ? 'Answer {n}' : 'Group {n}', { n: v.rows.length + 1 }); if (v.cells) { v.rows.push(n); v.cells.push(v.cols.map(() => '')); } else v.rows.push(fit ? [n, '', ''] : [n, '', '', '']); paintForm(`[data-n="rows.${v.rows.length - 1}${v.cells ? '' : '.0'}"]`); return refresh(300); }
      case 'col': { touch(c); const v = paper(c); v.cols.push(t('Answer {n}', { n: v.cols.length + 1 })); v.cells.forEach(r => r.push('')); paintForm(`[data-n="cols.${v.cols.length - 1}"]`); return refresh(300); }
      case 'wipe': touch(c); rest(c).ran.delete('paper'); if (c.id === 't1') c.opts.mu = ''; if (c.id === 'binom') c.opts.share = ''; c.paper = { ...emptied(paperEG(t)[c.id]), ...(c.id === 'size' && { goal: paper(c).goal, find: paper(c).find, means: '', alpha: '5', ratio: '1', drop: '0' }) }; paintForm('[data-n]'); return refresh(300);
      case 'example': c.mine = false; c.paper = null; c.opts = {}; return pick(c, { to: '[data-act="wipe"]', scroll: false });
      case 'unmark': c.fresh = null; paintCard(c); return $('.sta-out').focus({ preventScroll: true });
      case 'copy': return copy(bare(said(c).article.replace(/\u2066([^\u2066-\u2069]*)\u2069/g, '\u200e$1\u200e')));   // marks that Word knows keep a minus sign in its place
      case 'send': return mayTake(c) && sender(found(c)); case 'allword': return allWord(b); case 'allscript': return allScript();
      case 'copytable': return mayTake(c) && copyTable(c);
      case 'csv': return mayTake(c) && save(`${file(c)}.csv`, resultCSV(said(c)), 'text/csv');
      case 'script': return mayTake(c) && save(`${file(c)}.R`, scriptOf(c), 'text/plain', `${file(c)}.R.txt`);
      case 'data': return mayTake(c) && save('data.csv', dataCSV(c.last.inp.cols), 'text/csv');
    }
  });

  // ---- a guided tour (tours in stats-tours.js, played by tour.js): the table and the tests of the person are put away as they are, and come back untouched
  for (const [id, T] of Object.entries(STATS_TOURS)) T.source ??= [source(EG[id.slice(3)][0], x => x)];
  let away = null;
  // The practice table after n steps of its tour; going back takes the steps back too.
  function stage(n) {
    const c = cur(), s = sheet.table; if (!st.tour?.made || !c || st.stage === n) return; const was = st.stage; st.stage = n; let x = st.tour.base;
    if (n > 1) x = put(x, SLIP.row, SLIP.col, [[SLIP.right]], sheet.nameOf); if (n > 2) x = { ...x, out: new Set([FAR]) }; if (n > 3) x = addColumn(x, { name: 'Change', type: 'number', made: { calc: '[SBP_After] - [SBP_Before]' } }, sheet.nameOf);
    c.pick = { y: n > 4 ? 'Change' : 'SBP_After', g: 'Group' }; c.done = false; if (was) { if (x !== s) sheet.commit(x); } else sheet.load(x);
  }
  const tour = {
    open(T) {
      tour.close(); sheet.keep(); if (keeper) keepNow(); for (const d of host.querySelectorAll('dialog[open]')) d.close();
      away = { st: { ...st }, held: sheet.held(), eg, top: $('.sta-out').scrollTop }; clearTimeout(timer);
      Object.assign(st, { tour: { ...T }, stage: 0, kept: null, own: null, sample: null, why: '', blank: false, max: '', auto: true, cards: [] }); eg = null;
      const c = make(T.stats, { asked: true }), id = EG[T.stats][0]; st.cards = [c]; st.now = c.uid;
      if (T.made) { const x = fromRows(PATIENTS, sheet.nameOf, true); st.tour.base = { ...x, cols: x.cols.map((y, i) => (i ? y : { ...y, type: 'id' })) }; Object.assign(c, { by: new Set(['y', 'g']), opts: { first: 'Drug', second: 'Placebo' } }); stage(1); read(); } else if (COUNTS.includes(id)) sheet.load(empty(sheet.nameOf)); else lay(id, example(id, t), ORDER[id]?.map(x => t(x)));
      maximize(''); paintData(); paintForm(); paintOut(); refresh();
    },
    see({ see, stage: n }) { if (!away) return; if (n) { stage(n); paintForm(); refresh(); } if (see) show_(see); },
    ready: () => { const c = cur(); return !!c?.last && !old(c) && !c.busy; },
    close() {
      if (!away) return; const { st: was, held, eg: e, top } = away; away = null; clearTimeout(timer); Object.assign(st, { tour: null }, was); eg = e; sheet.hold(held); for (const c of st.cards) c.busy = false;
      maximize(st.max); paintData(); paintForm(); paintOut(); show_(st.view); refresh(); $('.sta-out').scrollTop = top;
    },
  };

  let first = true;
  return {
    tour, tours: STATS_TOURS,
    show(id) {
      if (first) { first = false; st.cards = [make(testOf(id) ? id : 't2', { asked: !!testOf(id) })]; st.now = st.cards[0].uid; if (testOf(id)) st.view = st.left = 'test'; page(); restore(); if (!st.own) { sample(); paintData(); paintForm(); } return refresh(); }
      if (testOf(id) && id !== cur()?.id) { show_('test'); const c = st.cards.find(x => x.id === id); if (c) pick(c); else add(id); } else refresh();
    },
    // Another language: the example's columns and groups have other names now.
    redraw() {
      if (first) return; const on = !!st.sample, was = {}; for (const c of st.cards) if (!st.own && c.seeded) was[c.seeded] ??= egg(c.seeded).cols.map(x => x.name); for (const k in today) today[k] = null;
      for (const c of st.cards) { c.hint = c.fresh = null; if (!c.mine) c.paper = null; const l = !st.own && was[c.seeded]; if (l) { const now = n => egg(c.seeded).cols[l.indexOf(n)]?.name ?? n; for (const k in c.pick) c.pick[k] = Array.isArray(c.pick[k]) ? c.pick[k].map(now) : c.pick[k] && now(c.pick[k]); for (const k of ['first', 'second', 'event', 'ref', 'back', 'median', 'measure', 'expect']) delete c.opts[k]; } }
      if (on) st.sample = null; page(on ? null : sheet.table); if (on) { sample(true); paintData(); paintForm(); } refresh();
    },
    // R was started afresh: what it did not finish is worked out again.
    again() { if (first) return; for (const c of st.cards) if (c.last?.error !== undefined || c.drawn?.error !== undefined) { if (!c.last?.b) c.last = null; c.sig = c.call = c.drawn = null; c.go = true; } refresh(); },
    plan() { if (!first) { paintForm(); paintOut(); refresh(); } },
    clear() { if (keeper) try { write(); } catch { /* no room */ } away = st.tour = null; st.kept = null;   // nobody's table waits behind a tour
      st.own = st.sample = eg = null; st.blank = false; st.cards = []; st.auto = null; st.view = st.left = 'data'; first = true; clearTimeout(timer); sheet = null; host.innerHTML = ''; },
    state: st,
  };
}
