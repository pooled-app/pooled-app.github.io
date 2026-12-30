// Diagnostic accuracy on the Analyze page: what it says about the pooled sensitivity and specificity, and the settings beside
// its four plots. The model and the plots are R functions (tools/ggforest/dta.R); their calls are written in scenarios.js.
// h: the page's helpers. f: the result, as pooled_dta() in pooled.R gives it.
import { dtaBefore, prevalences } from './scenarios.js';
import { biasText } from './article.js';

const PAGE = [['col_paper', 'Background'], ['col_ink', 'Text'], ['col_mute', 'Axis and small print']];
// The colours each plot has.
const COLOURS = {
  forest: [['dta_col_square', 'Study squares'], ['dta_col_study', 'Confidence interval lines'], ['dta_col_pooled', 'Summary result']],
  roc: [['dta_col_study', 'Studies'], ['dta_col_pooled', 'Summary result'], ['dta_col_curve', 'Summary ROC curve'], ['dta_col_pred', 'Prediction region']],
  deeks: [['dta_col_study', 'Studies'], ['dta_col_pooled', 'Regression line']],
  fagan: [['dta_col_pooled', 'Positive result'], ['dta_col_study', 'Negative result']],
};
// The groups of settings. The panel moves to the plot on screen, with those that change it.
export const DTA_GROUPS = [
  { id: 'theme', title: 'Theme', keys: [] },
  { id: 'dta-data', title: 'Data shown', keys: ['dta_counts', 'dta_estimates', 'dta_summary', 'dta_spread'] },
  { id: 'dta-layout', title: 'Layout', keys: ['layout', 'dta_stacked', 'dta_sort', 'dta_weight'] },
  { id: 'roc-show', title: 'What the plot shows', keys: ['dta_curve', 'dta_conf', 'dta_pred', 'dta_chance', 'dta_names', 'dta_by_size', 'dta_grid', 'dta_key'] },
  { id: 'deeks-show', title: 'What the plot shows', keys: ['dta_deeks_names', 'dta_deeks_line', 'dta_grid', 'dta_key'] },
  { id: 'fagan-pre', title: 'Before the test', keys: ['dta_pre'] },
  { id: 'fagan-show', title: 'What the plot shows', keys: ['dta_fagan_ci', 'dta_key'] },
  { id: 'dta-text', title: 'Text', keys: ['font', 'fontsize', 'fs_heading', 'dta_labsize'] },
  { id: 'dta-colours', title: 'Colours', keys: [...PAGE.map(x => x[0]), 'col_square', 'col_square_lines', 'col_study', 'col_diamond', 'col_diamond_lines', 'col_predict', ...new Set(Object.values(COLOURS).flat().map(x => x[0]))] },
  { id: 'dta-shapes', title: 'Shapes and spacing', keys: ['squaresize', 'lwd', 'spacing', 'plotwidth', 'dta_gap'] },
  { id: 'roc-shapes', title: 'Shapes and sizes', keys: ['dta_pch', 'squaresize', 'lwd', 'dta_width'] },
  { id: 'deeks-shapes', title: 'Shapes and sizes', keys: ['dta_pch', 'squaresize', 'lwd', 'dta_deeks_width'] },
  { id: 'fagan-shapes', title: 'Shapes and sizes', keys: ['lwd'] },
  { id: 'dta-axis', title: 'Axis', keys: ['dta_xlim_lo', 'dta_xlim_hi', 'dta_at'] },
  { id: 'roc-axis', title: 'Axis', keys: ['dta_reversed', 'dta_sens_lo', 'dta_spec_lo'] },
  { id: 'dta-numbers', title: 'Numbers', keys: ['digits', 'dta_percent'] },
];
const DTA_TABS = {
  forest: ['theme', 'dta-data', 'dta-layout', 'dta-text', 'dta-colours', 'dta-shapes', 'dta-axis', 'dta-numbers'], roc: ['theme', 'roc-show', 'dta-text', 'dta-colours', 'roc-shapes', 'roc-axis'],
  deeks: ['theme', 'deeks-show', 'dta-text', 'dta-colours', 'deeks-shapes'], fagan: ['fagan-pre', 'theme', 'fagan-show', 'dta-text', 'dta-colours', 'fagan-shapes'],
};
export const dtaGroups = tab => (DTA_TABS[tab] || DTA_TABS.forest).map(id => DTA_GROUPS.find(g => g.id === id));
// groups: the studies are in subgroups, which the ROC plot shows by colour.
export function dtaCustom({ chk, sel, rng, col, txt, hint, shapes }, theme, tab, groups) {
  const plot = COLOURS[tab] ? tab : 'forest', key = chk('dta_key', 'Key under the plot'), size = rng('squaresize', 'Marker size', 0.3, 1.5, 0.01), line = rng('lwd', 'Line width', 0.5, 3, 0.25);
  return {
    theme,
    'dta-data': chk('dta_counts', 'TP, FP, FN and TN') + chk('dta_estimates', 'Estimates and confidence intervals') + chk('dta_summary', 'Summary result') + chk('dta_spread', 'Variance between studies, under the plot'),
    'dta-layout': sel('layout', 'Layout', [['meta', 'Numbers after each plot'], ['RevMan5', 'RevMan 5'], ['JAMA', 'JAMA'], ['ggplot', 'Modern']]) + chk('dta_stacked', 'Specificity under sensitivity') + sel('dta_sort', 'Study order', [['entered', 'As entered'], ['name', 'By study name'], ['sens', 'By sensitivity'], ['spec', 'By specificity']]) + chk('dta_weight', 'Larger squares for larger studies'),
    'dta-text': sel('font', 'Font', [['sans', 'Sans serif (Helvetica)'], ['serif', 'Serif (Times)'], ['mono', 'Monospace (Courier)']]) + rng('fontsize', 'Text size', 7, 20, 0.5, ' pt') + (plot === 'fagan' ? '' : rng('fs_heading', plot === 'forest' ? 'Heading size' : 'Size of the axis titles', 7, 20, 0.5, ' pt')) + (plot === 'roc' || plot === 'deeks' ? rng('dta_labsize', 'Size of the labels', 0.6, 1.6, 0.1, '×') : ''),
    'dta-colours': [...PAGE, ...COLOURS[plot]].filter(([k]) => !(groups && plot === 'roc' && k === 'dta_col_study')).map(([k, l]) => col(k, l)).join('') + (groups && plot === 'roc' ? hint('Each subgroup has a colour of its own.') : ''),
    'dta-shapes': size + line + rng('spacing', 'Row spacing', 0.8, 2, 0.05) + rng('plotwidth', 'Plot width', 4, 16, 0.5, ' cm') + rng('dta_gap', 'Column gap', 0.5, 3, 0.1, '×'),
    'dta-numbers': sel('digits', 'Decimals', [2, 3, 4].map(n => [n, String(n)])) + chk('dta_percent', 'Percentages instead of decimals'),
    'dta-axis': `<div class="two">${txt('dta_xlim_lo', 'Axis from', '0')}${txt('dta_xlim_hi', 'Axis to', '1')}</div>` + txt('dta_at', 'Tick marks', 'e.g. 0.6, 0.8, 1') + hint('Between 0 and 1, or a percentage such as 60. Other values are not used.'),
    'deeks-show': chk('dta_deeks_line', 'Regression line of the test') + chk('dta_deeks_names', 'Label studies') + chk('dta_grid', 'Grid lines') + key,
    'deeks-shapes': sel('dta_pch', 'Point shape', shapes) + size + line + rng('dta_deeks_width', 'Plot width', 8, 20, 0.5, ' cm'),
    'fagan-pre': txt('dta_pre', 'Probability of the condition before the test, in %', 'auto') + hint('How likely the condition is in the person tested. Empty: as under Model, or the median of the studies.'),
    'fagan-show': chk('dta_fagan_ci', 'Confidence intervals') + key,
    'fagan-shapes': line,
    'roc-show': chk('dta_curve', 'Summary ROC curve') + chk('dta_conf', 'Confidence region') + sel('dta_pred', 'Prediction region', [['auto', 'From 10 studies on'], ['yes', 'Always'], ['no', 'Never']]) +
      chk('dta_by_size', 'Larger circles for larger studies') + chk('dta_names', 'Label studies') + chk('dta_chance', 'Line of a useless test') + chk('dta_grid', 'Grid lines') + key,
    'roc-shapes': sel('dta_pch', 'Point shape', shapes) + size + line + rng('dta_width', 'Plot width', 8, 20, 0.5, ' cm'),
    'roc-axis': chk('dta_reversed', 'Specificity from 1 to 0 on the axis') + `<div class="two">${txt('dta_sens_lo', 'Sensitivity from', '0')}${txt('dta_spec_lo', 'Specificity from', '0')}</div>` + hint('Both axes end at 1. Studies outside the plot are not drawn.'),
  };
}

// The number checks of one row and of the whole table. flag: marks a cell. note: says something about the study.
export function dtaRowChecks(v, name, t, flag, note) {
  const ill = v.tp + v.fn, well = v.fp + v.tn;
  if (!ill && !well) { flag('tp', t('nobody was tested.')); return; }
  if (!ill) note('info', t('{name} has nobody with the condition, so it counts for specificity only.', { name }));
  else if (!well) note('info', t('{name} has nobody without the condition, so it counts for sensitivity only.', { name }));
  else if (v.tp / ill + v.tn / well < 1) note('warn', t('{name}: here the test does worse than guessing. Check that TP, FP, FN and TN are in the right columns.', { name }));
}
export const dtaTableChecks = (list, m, t) => [
  ...(list.filter(v => v.tp + v.fn).length < 2 || list.filter(v => v.fp + v.tn).length < 2 ? [t('At least 2 studies need people with the condition, and at least 2 need people without it.')] : []),
  ...(prevalences(m.prev) ? [] : [t('How common the condition is: type percentages between 0 and 100, such as 5, 20.')]),
];

const shows = ({ plot }) => p => (p == null ? '—' : plot.dta_percent ? `${(100 * p).toFixed(Math.max(0, plot.digits - 2))}%` : p.toFixed(Math.max(2, plot.digits)));
const range = (x, show, sep = '; ') => (x.lower == null ? '' : `[${show(x.lower)}${sep}${show(x.upper)}]`);
export const dtaShort = (f, h) => { const show = shows(h); return `${h.t('Sensitivity')} ${show(f.sens.est)} · ${h.t('Specificity')} ${show(f.spec.est)}`; };

// Why the simpler model was used, or why there is no curve. '' when the full model did its work.
function modelNote(f, t) {
  if (f.exact.length) return t('In every study all people on one side had the same result, so there is nothing for a model to estimate there. That side has an exact interval from all studies together, and the likelihood ratios cannot be worked out.');
  const why = { failed: 'The bivariate model could not be estimated from these studies.', no_spread: 'The studies hardly differ in sensitivity or in specificity, so the correlation between the two cannot be estimated.', correlation: 'The correlation between sensitivity and specificity came out at its limit, a sign that there are too few studies to estimate it.' }[f.why];
  if (f.kind === 'separate') return why ? `${t(why)} ${t('So Pooled used the simpler model, which pools sensitivity and specificity separately. It has no curve or regions.')}` : t('Sensitivity and specificity were pooled separately, as chosen under Model, so there is no curve and there are no regions.');
  return why ? `${t(why)} ${t('Read these intervals with caution. The curve and the regions are not drawn.')}` : '';
}

export function dtaSummary(f, h) {
  const { t, fmt, esc, ltr, copyBox, noteLink } = h, show = shows(h), d = h.plot.digits, L = f.m.labels, round = p => Math.round(100 * p);
  const ci = x => (x.lower == null ? '' : t('{level}% CI {lo} to {hi}', { level: 100 * f.level, lo: ltr(show(x.lower)), hi: ltr(show(x.upper)) }));
  const big = (name, x) => `<div><div class="lbl">${esc(t(name))}</div><div class="big">${ltr(show(x.est))}</div><div class="ci">${ci(x)}</div></div>`;
  const stat = (name, x, text) => `<div class="stat"><div class="t">${esc(t(name))}</div><div class="n">${x.est == null ? '—' : ltr(fmt(x.est, d))}</div><p>${x.est == null ? '' : ltr(range(x, v => fmt(v, d))) + '. '}${t(text)}</p></div>`;
  const note = modelNote(f, t), P = f.people, whole = v => (v == null ? '—' : fmt(v, 0)), cell = (l, x, lo, hi, w = whole) => `<td data-l="${esc(l)}">${ltr(w(x))}${lo == null ? '' : ` <small>${ltr(`[${w(lo)}; ${w(hi)}]`)}</small>`}</td>`;
  const H = ['How common the condition is', 'Found (TP)', 'Missed (FN)', 'Cleared (TN)', 'False alarms (FP)', 'Positive results that are right (PPV)', 'Negative results that are right (NPV)'].map(x => t(x));
  const people = P.prevalence.map((p, i) => `<tr><td data-l="${esc(H[0])}"><b>${ltr(fmt(100 * p, 1) + '%')}</b></td>${['tp', 'fn', 'tn', 'fp'].map((k, j) => cell(H[j + 1], P[k][i], P[`${k}_lower`][i], P[`${k}_upper`][i])).join('')}${['ppv', 'npv'].map((k, j) => cell(H[j + 5], P[k][i], P[`${k}_lower`][i], P[`${k}_upper`][i], v => (v == null ? '—' : fmt(100 * v, 0) + '%'))).join('')}</tr>`).join('');
  const S = f.studies, T = [t('Study'), t('Sensitivity'), t('Specificity'), t('With the condition'), t('Without it')], one = (l, x, i) => `<td data-l="${esc(l)}">${x.est[i] == null ? '—' : ltr(`${show(x.est[i])} [${show(x.lower[i])}; ${show(x.upper[i])}]`)}</td>`;
  const studies = S.studlab.map((s, i) => `<tr><td data-l="${esc(T[0])}">${ltr(esc(s))}</td>${one(T[1], S.sens, i)}${one(T[2], S.spec, i)}<td data-l="${esc(T[3])}">${S.sens.n[i]}</td><td data-l="${esc(T[4])}">${S.spec.n[i]}</td></tr>`).join('');
  const a = round(f.sens.est), b = round(f.spec.est);
  const tips = [
    t(f.curve ? '<b>One cut-off or several?</b> If the studies called a result positive at the same cut-off, report the summary point. If their cut-offs differed, the point mixes them, and the curve in the ROC plot describes the test better.' : '<b>One cut-off or several?</b> The summary point has a clear meaning only if the studies called a result positive at the same cut-off.'),
    t('<b>How much do the studies differ?</b> Look at how far the circles lie apart in the ROC plot. There is no I² here, because it does not take into account that sensitivity and specificity move together.'),
    ...(f.k < 10 ? [t('<b>Few studies.</b> With {k} studies the differences between them are hard to estimate, so read the intervals with caution.', { k: f.k })] : []),
    t('<b>For your Discussion.</b> Pooled sees only TP, FP, FN and TN. Add what they cannot show: the cut-offs, the risk of bias and applicability of the studies (QUADAS-2), and how certain the evidence is (GRADE).'),
  ];
  return `
    <div class="key dta-key"><div class="dta-two">${big('Sensitivity', f.sens)}${big('Specificity', f.spec)}</div>
      <p class="read">${t('Of 100 people who have the condition, the test finds about <b>{a}</b> and misses {b}.', { a, b: 100 - a })} ${t('Of 100 people who do not have it, the test clears about <b>{a}</b> and gives {b} a false alarm.', { a: b, b: 100 - b })}</p></div>
    ${note ? `<p class="preview-note">${note}</p>` : ''}
    <div class="stats">
      ${stat('Positive likelihood ratio', f.lr_pos, 'A positive result multiplies the odds of having the condition by this. Above 10 is usually seen as strong evidence.')}
      ${stat('Negative likelihood ratio', f.lr_neg, 'A negative result multiplies the odds by this. Below 0.1 is usually seen as strong evidence.')}
      ${stat('Diagnostic odds ratio', f.dor, 'One number for the whole test. It cannot tell missed people from false alarms.')}
      <div class="stat"><div class="t">${esc(t('Variance between studies'))}</div><div class="n">${ltr(`${fmt(f.var_sens, 2)} · ${fmt(f.var_spec, 2)}`)}</div><p>${t('For sensitivity and for specificity, on the logit scale.')}${f.cor == null ? '' : ` ${t('Their correlation is {r}.', { r: ltr(fmt(f.cor, 2)) })}`}</p></div>
    </div>
    ${noteLink('accuracy')}
    <h3 class="h3">${t('What this means for 1,000 people')}</h3>
    <div class="scroll"><table class="data stack dta-people"><thead><tr>${H.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${people}</tbody></table></div>
    <p class="plot-meta">${t(prevalences(f.m.prev)?.length ? 'For how common the condition is, as you typed it under Model.' : 'For how common the condition was in the studies: the lower quartile, the median and the upper quartile. You can type your own under Model.')} ${t('Sensitivity and specificity are taken to be the same in each row.')}</p>
    ${compareHTML(f, h)}
    <h3 class="h3">${t('Interpretation')}</h3>
    <ul class="interp">${tips.map(x => `<li>${x}</li>`).join('')}</ul>
    ${copyBox('Results paragraph', dtaText(f, h))}
    ${copyBox('Interpretation for your article', dtaMeaning(f, h))}
    <h3 class="h3">${t('Studies')}</h3>
    <div class="scroll"><table class="data stack"><thead><tr>${T.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${studies}
      <tr class="pooled"><td data-l="${esc(T[0])}">${t('Summary')}</td><td data-l="${esc(T[1])}">${ltr(`${show(f.sens.est)} ${range(f.sens, show)}`)}</td><td data-l="${esc(T[2])}">${ltr(`${show(f.spec.est)} ${range(f.spec, show)}`)}</td><td data-l="${esc(T[3])}">${sum(S.sens.n)}</td><td data-l="${esc(T[4])}">${sum(S.spec.n)}</td></tr></tbody></table></div>`;
}
const sum = list => list.reduce((a, b) => a + b, 0);

// ---- texts to copy into a paper
// Written the way published reviews report accuracy (PRISMA-DTA; Cochrane DTA Handbook 11.5, 11.8 and 12.3): the finding with
// its interval, what it means for the people tested, then how far the studies agree. Only from the numbers on the page, never
// "significant", and no words such as "high": that is for the authors to judge.
const join = list => list.filter(Boolean).join(' ');
const wordsOf = (f, h) => {
  const { t, fmt } = h, show = shows(h), L = f.m.labels, level = 100 * f.level, num = v => fmt(v, h.plot.digits);
  const one = (x, s = show) => (x.lower == null ? s(x.est) : t('{est} ({level}% CI {lo} to {hi})', { est: s(x.est), level, lo: s(x.lower), hi: s(x.upper) }));
  return { t, fmt, show, num, one, level, test: L.xlab || t('The index test'), condition: L.cond || t('the target condition'), a: sum(f.studies.sens.n), b: sum(f.studies.spec.n), few: f.k < 10 && t('This rests on only {k} studies, so the size of the differences between studies is uncertain.', { k: f.k }) };
};
export function dtaText(f, h) {
  const { t, num, one, test, condition, a, b } = wordsOf(f, h);
  return join([
    t('The meta-analysis included {k} studies with {a} participants who had {condition} and {b} who did not.', { k: f.k, a, b, condition }),
    t('{test} had a summary sensitivity of {a} and a summary specificity of {b}.', { test, a: one(f.sens), b: one(f.spec) }),
    f.lr_pos.est != null && t('The positive likelihood ratio was {a}, the negative likelihood ratio {b} and the diagnostic odds ratio {c}.', { a: one(f.lr_pos, num), b: one(f.lr_neg, num), c: one(f.dor, num) }),
    t(f.kind === 'bivariate' ? 'We used a bivariate random-effects model with an exact binomial likelihood (R package lme4, version {v}).' : 'We used separate logistic models with a random effect for each study where it could be estimated (R package lme4, version {v}).', { v: f.version }),
  ]);
}
// Under the Summary: for the Discussion.
export function dtaMeaning(f, h) {
  const { t, fmt, num, one, test, condition, few } = wordsOf(f, h), P = f.people, typed = prevalences(f.m.prev)?.length, i = typed ? 0 : P.prevalence.length >> 1, p = P.prevalence[i];
  const count = k => t('{est} ({level}% CI {lo} to {hi})', { est: fmt(P[k][i], 0), level: 100 * f.level, lo: fmt(P[`${k}_lower`][i], 0), hi: fmt(P[`${k}_upper`][i], 0) }), pc = v => fmt(100 * v, v < 0.095 ? 1 : 0);
  const pos = f.lr_pos, neg = f.lr_neg, tells = f.dor.lower > 1, up = pos.est > 10, down = neg.est < 0.1, v = { p: one(pos, num), n: one(neg, num) };
  return join([
    t('{test} had a summary sensitivity of {a} and a summary specificity of {b} for {condition}.', { test, condition, a: one(f.sens), b: one(f.spec) }),
    P.fn_lower[i] != null && t(typed ? 'Among 1,000 people tested, of whom {ill} have the condition, testing would miss {fn} and give {fp} a false positive result.' : 'Among 1,000 people tested, of whom {ill} have the condition (the median proportion across the studies), testing would miss {fn} and give {fp} a false positive result.', { ill: fmt(1000 * p, 0), fn: count('fn'), fp: count('fp') }),
    pos.est != null && !tells && t('The interval of the diagnostic odds ratio, {c}, includes 1, so these data do not show that the test can tell people with the condition from people without it.', { c: one(f.dor, num) }),
    tells && t('At this proportion, a positive result would raise the probability of the condition from {p}% to {ppv}%, and a negative result would lower it to {rest}%.', { p: pc(p), ppv: pc(P.ppv[i]), rest: pc(1 - P.npv[i]) }),
    tells && !up && !down && t('Neither the positive likelihood ratio of {p} nor the negative likelihood ratio of {n} reached the values usually taken as strong evidence (above 10 and below 0.1), so neither result is sufficient by itself to confirm or exclude the condition.', v),
    tells && (up || down) && t(!up ? 'The positive likelihood ratio of {p} is not above 10, the value usually taken as strong evidence, so a positive result is not sufficient by itself to confirm the condition.'
      : pos.lower > 10 ? 'The positive likelihood ratio of {p} is above 10, the value usually taken as strong evidence, which supports using a positive result to confirm the condition.' : 'The positive likelihood ratio of {p} is above 10, the value usually taken as strong evidence for the condition, but its interval also includes weaker evidence.', v),
    tells && (up || down) && t(!down ? 'The negative likelihood ratio of {n} is not below 0.1, the value usually taken as strong evidence, so a negative result is not sufficient by itself to exclude the condition.'
      : neg.upper < 0.1 ? 'The negative likelihood ratio of {n} is below 0.1, the value usually taken as strong evidence, which supports using a negative result to exclude the condition.' : 'The negative likelihood ratio of {n} is below 0.1, the value usually taken as strong evidence against the condition, but its interval also includes weaker evidence.', v),
    few,
  ]);
}
// ---- subgroups: f.compare, from dta_compare()
const LRT = (C, i, { fmt, pText }) => `χ² = ${fmt(C.chisq[i], 2)}, df = ${C.df[i]}, ${pText(C.p[i])}`;
// Which differ: the test of both together decides if there is anything to say, the other two say where.
const differs = C => (C.p[0] >= 0.05 ? 'none' : C.p[1] < 0.05 && C.p[2] < 0.05 ? 'both' : C.p[1] < 0.05 ? 'sens' : C.p[2] < 0.05 ? 'spec' : 'together');
const alone = C => differs(C) === 'none' && Math.min(C.p[1], C.p[2]) < 0.05;   // one of the two seems to differ, but not both together
function compareHTML(f, h) {
  const { t, esc, ltr, copyBox } = h, C = f.compare, show = shows(h); if (!C) return '';
  const head = `<h3 class="h3">${esc(t('Comparison of subgroups'))}</h3>`;
  if (C.why) return `${head}<p class="preview-note">${t({ one_group: 'To compare groups, the subgroup column needs at least 2 different names.', small_group: 'Each group needs at least 2 studies with people who have the condition and 2 with people who do not, so the groups were not compared.' }[C.why] || 'The groups could not be compared: the model could not be estimated from these studies.')}</p>`;
  const G = C.groups, H = ['Subgroup', 'Studies', 'Sensitivity', 'Specificity'].map(x => t(x)), stats = i => `<span class="dta-stat">${ltr(LRT(C, i, h))}</span>`, cell = (k, i) => ltr(`${show(G[k][i])} [${show(G[`${k}_lower`][i])}; ${show(G[`${k}_upper`][i])}]`);
  return `${head}
    <div class="scroll"><table class="data stack dta-groups"><thead><tr>${H.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${G.group.map((g, i) => `<tr><td data-l="${esc(H[0])}">${ltr(esc(g))}</td><td data-l="${esc(H[1])}">${G.k[i]}</td><td data-l="${esc(H[2])}">${cell('sens', i)}</td><td data-l="${esc(H[3])}">${cell('spec', i)}</td></tr>`).join('')}</tbody></table></div>
    <p class="readout">${t('<b>Likelihood ratio tests:</b> both together {a}; sensitivity {b}; specificity {c}.', { a: stats(0), b: stats(1), c: stats(2) })} ${t({ none: 'No clear evidence that sensitivity or specificity differs between the groups.', both: 'Sensitivity and specificity both differ between the groups more than chance would explain.', sens: 'Sensitivity differs between the groups more than chance would explain. For specificity there is no clear evidence.', spec: 'Specificity differs between the groups more than chance would explain. For sensitivity there is no clear evidence.', together: 'Taken together, the two differ between the groups more than chance would explain, but neither does so clearly on its own.' }[differs(C)])}${alone(C) ? ` ${t('A difference seen in one of them, but not in the test of both together, is weak evidence.')}` : ''}</p>
    ${copyBox('Comparison of subgroups', dtaCompareText(f, h))}`;
}
export function dtaCompareText(f, h) {
  const { t, show, level } = wordsOf(f, h), C = f.compare, G = C.groups, d = differs(C), name = f.m.labels.sub, one = (k, i) => t('{est} ({level}% CI {lo} to {hi})', { est: show(G[k][i]), level, lo: show(G[`${k}_lower`][i]), hi: show(G[`${k}_upper`][i]) });
  const v = { name, both: LRT(C, 0, h), sens: LRT(C, 1, h), spec: LRT(C, 2, h) };
  return join([
    t({ none: 'There was no clear evidence that sensitivity or specificity differed between the subgroups (likelihood ratio test for both together: {both}).', both: 'Sensitivity ({sens}) and specificity ({spec}) both differed between the subgroups (likelihood ratio test for both together: {both}).', sens: 'Sensitivity differed between the subgroups ({sens}), with no clear evidence of a difference in specificity ({spec}; likelihood ratio test for both together: {both}).', spec: 'Specificity differed between the subgroups ({spec}), with no clear evidence of a difference in sensitivity ({sens}; likelihood ratio test for both together: {both}).', together: 'Sensitivity and specificity taken together differed between the subgroups (likelihood ratio test: {both}), but neither clearly did so on its own (sensitivity {sens}; specificity {spec}).' }[d], v),
    alone(C) && t('Tested one at a time, the results were {sens} for sensitivity and {spec} for specificity; a difference seen only in this way is weak evidence.', v),
    name && t('The subgroups were formed by {name}.', v),
    t('The summary results were: {list}.', { list: G.group.map((group, i) => t(G.k[i] === 1 ? '{group}: sensitivity {a} and specificity {b} (1 study)' : '{group}: sensitivity {a} and specificity {b} ({k} studies)', { group, k: G.k[i], a: one('sens', i), b: one('spec', i) })).join(t('; ')) }),
    t(d === 'none' ? 'This test has low power, so a real difference between the subgroups cannot be ruled out.' : 'The subgroups may contain different studies, so other differences between those studies may also explain this.'),
    Math.min(...G.k) < 5 && t('At least one subgroup had fewer than 5 studies, so these estimates are uncertain.'),
    t(C.model === 'bivariate' ? 'The variance between studies was assumed to be the same in every subgroup.' : 'Sensitivity and specificity were compared in separate models, with the same variance between studies in every subgroup.'),
  ]);
}

// ---- funnel plot (Deeks' test) and nomogram
const deeksStats = (E, { fmt, pText }) => `t = ${fmt(E.stat, 2)}, df = ${E.df}, ${pText(E.p)}`;
export const deeksRead = (f, h) => { const E = f.deeks, { t } = h; return !E.ran ? t('This test needs at least 10 studies, and this analysis has {k}.', { k: E.k }) : t(E.p < 0.1 ? 'The plot looks uneven: {stats}. Small and large studies may give different results.' : 'No clear sign that small and large studies give different results: {stats}.', { stats: h.ltr(deeksStats(E, h)) }); };
export const dtaDeeksText = (f, h) => biasText(f.deeks, h.t('Deeks’ test'), { t: h.t, pText: h.pText, fmt: x => h.fmt(x, 2), measure: h.t('diagnostic odds ratio') });
// From the probability before the test to the one after it, with the interval of the likelihood ratio.
export function dtaAfter(f, plot) {
  const P = f.people.prevalence, p = dtaBefore({ plot, prev: f.m.prev }) ?? P[P.length >> 1], o = p / (1 - p), at = lr => (o * lr) / (1 + o * lr), one = x => ({ est: at(x.est), lower: at(x.lower), upper: at(x.upper) });
  return { p, pos: one(f.lr_pos), neg: one(f.lr_neg) };
}
const chance = (h, v) => `${v < 0.01 ? +(100 * v).toPrecision(2) : h.fmt(100 * v, v < 0.095 || v > 0.905 ? 1 : 0).replace(/\.0$/, '')}%`;
export const faganRead = (f, h) => { const A = dtaAfter(f, h.plot), c = v => h.ltr(chance(h, v)); return h.t(f.dor.lower > 1 ? 'If the condition is present in <b>{p}</b> of people like this one, a positive result raises the probability to <b>{a}</b> and a negative result lowers it to <b>{b}</b>.' : 'If the condition is present in <b>{p}</b> of people like this one, the probability is <b>{a}</b> after a positive result and <b>{b}</b> after a negative result.', { p: c(A.p), a: c(A.pos.est), b: c(A.neg.est) }); };
export function dtaFaganText(f, h) {
  const { t, num, one, test, condition, level } = wordsOf(f, h), A = dtaAfter(f, h.plot), ci = x => t('{est} ({level}% CI {lo} to {hi})', { est: chance(h, x.est), level, lo: chance(h, x.lower), hi: chance(h, x.upper) }), tells = f.dor.lower > 1;
  return join([
    t(tells ? 'At a pre-test probability of {p}, a positive result on {test} would raise the probability of {condition} to {a}, and a negative result would lower it to {b}.' : 'At a pre-test probability of {p}, the probability of {condition} would be {a} after a positive result on {test} and {b} after a negative result.', { p: chance(h, A.p), test, condition, a: ci(A.pos), b: ci(A.neg) }),
    !tells && t('The interval of the diagnostic odds ratio, {c}, includes 1, so these data do not show that the test can tell people with the condition from people without it.', { c: one(f.dor, num) }),
    t('These probabilities apply only to people whose pre-test probability is close to this value.'),
    t('They were calculated from the pooled positive likelihood ratio of {p} and negative likelihood ratio of {n}; the intervals do not include uncertainty about the pre-test probability.', { p: one(f.lr_pos, num), n: one(f.lr_neg, num) }),
  ]);
}

// How many studies have an interval that leaves out the summary value, and whether chance alone would rarely give so many.
export function dtaApart(x, est, level) {
  const has = x.est.map((e, i) => i).filter(i => x.est[i] != null), n = has.length, out = has.filter(i => x.lower[i] > est || x.upper[i] < est).length;
  let term = level ** n, below = 0; for (let j = 0; j < out; j++) { below += term; term *= ((n - j) / (j + 1)) * ((1 - level) / level); }   // binomial: fewer than out
  return { n, out, more: 1 - below < 0.05 };
}
// Under the forest plot: for the Results.
export function dtaForestText(f, h) {
  const { t, show, one, a, b, condition, few } = wordsOf(f, h), S = f.studies, ends = x => { const v = x.est.filter(e => e != null); return [show(Math.min(...v)), show(Math.max(...v))]; };
  const [lo, hi] = ends(S.sens), [lo2, hi2] = ends(S.spec), A = dtaApart(S.sens, f.sens.est, f.level), B = dtaApart(S.spec, f.spec.est, f.level);
  return join([
    t('In {k} studies with {a} participants who had {condition} and {b} who did not, the summary sensitivity was {sens} and the summary specificity was {spec}.', { k: f.k, a, b, condition, sens: one(f.sens), spec: one(f.spec) }),
    t('Study estimates ranged from {a} to {b} for sensitivity and from {c} to {d} for specificity.', { a: lo, b: hi, c: lo2, d: hi2 }),
    t('The confidence intervals of {i} of {n} studies excluded the summary sensitivity and those of {j} of {m} excluded the summary specificity; chance alone would explain about {c}% of studies.', { i: A.out, n: A.n, j: B.out, m: B.n, c: Math.round(100 * (1 - f.level)) }),
    t(A.more && B.more ? 'Both therefore varied between studies by more than chance, and the summary values are averages across different settings rather than values to expect in each of them.'
      : B.more ? 'Specificity therefore varied between studies by more than chance, and its summary value is an average across different settings rather than a value to expect in each of them. Sensitivity was more consistent.'
      : A.more ? 'Sensitivity therefore varied between studies by more than chance, and its summary value is an average across different settings rather than a value to expect in each of them. Specificity was more consistent.'
      : 'The study results were therefore compatible with the summary values, although small studies can hide real differences.'), few,
  ]);
}
// Under the ROC plot: for the Results.
export function dtaRocArticle(f, h) {
  const { t, fmt, show, one, level, few } = wordsOf(f, h), { plot } = h, P = f.pred, pred = P && (plot.dta_pred === 'yes' || (plot.dta_pred === 'auto' && f.k >= 10));
  return join([
    t('At the summary operating point, sensitivity was {a} and specificity was {b}.', { a: one(f.sens), b: one(f.spec) }),
    pred && t('The {level}% prediction region covered sensitivities from {a} to {b} and specificities from {c} to {d}, which are the limits within which the true accuracy in a new, similar study would be expected to lie.', { level, a: show(P.sens[0]), b: show(P.sens[1]), c: show(P.spec[0]), d: show(P.spec[1]) }),
    // shortcut: -0.3 is only where the text starts to call the correlation inverse, change it if a guideline names a limit
    f.curve ? f.cor != null && t(f.cor <= -0.3 ? 'Sensitivity and specificity were inversely related across studies (correlation {r}), the pattern expected when studies use different thresholds for a positive result. The summary ROC curve therefore describes the accuracy of the test better than a single point.'
      : 'There was no clear inverse relation between sensitivity and specificity across studies (correlation {r}), so different thresholds for a positive result do not by themselves explain the variation. Differences in patients, test technique and reference standard should also be considered.', { r: fmt(f.cor, 2) })
      : t(f.kind !== 'separate' ? 'The correlation between sensitivity and specificity could not be estimated reliably, so no summary ROC curve or prediction region is reported.' : f.why ? 'The correlation between sensitivity and specificity could not be estimated reliably, so the two were pooled separately and no summary ROC curve or prediction region is reported.' : 'Sensitivity and specificity were pooled in separate models, so no summary ROC curve or prediction region is reported.'), few,
  ]);
}
// What stands above the ROC plot.
export const rocText = (f, h) => {
  const { t, plot } = h, regions = f.kind === 'bivariate' && f.curve && f.k > 2, pred = plot.dta_pred === 'yes' || (plot.dta_pred === 'auto' && f.k >= 10);
  return [t('A good test lies near the top left corner: it finds the people who have the condition and raises few false alarms.'),
    regions && plot.dta_conf ? t('The confidence region shows where the summary point probably lies.') : '', regions && pred ? t('The prediction region shows where the results of a new study would probably fall.') : '',
    regions && !pred && plot.dta_pred === 'auto' ? t('With fewer than 10 studies the prediction region says little, so it is left out. You can turn it on beside the plot.') : '',
    regions ? '' : t('There is no curve and there are no regions here. The Summary tab says why.')].filter(Boolean).join(' ');
};
export function dtaCSV(f) {
  const q = v => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '')), S = f.studies, P = f.people, k = Object.keys(P);
  const out = [['study', 'with_condition', 'sensitivity', 'lower', 'upper', 'without_condition', 'specificity', 'lower', 'upper'],
    ...S.studlab.map((s, i) => [s, S.sens.n[i], S.sens.est[i], S.sens.lower[i], S.sens.upper[i], S.spec.n[i], S.spec.est[i], S.spec.lower[i], S.spec.upper[i]]),
    [], ['summary', 'estimate', 'lower', 'upper'], ...[['sensitivity', 'sens'], ['specificity', 'spec'], ['positive likelihood ratio', 'lr_pos'], ['negative likelihood ratio', 'lr_neg'], ['diagnostic odds ratio', 'dor']].map(([n, x]) => [n, f[x].est, f[x].lower, f[x].upper]),
    ['confidence level', f.level], ['model', f.kind], ['variance of logit sensitivity', f.var_sens], ['variance of logit specificity', f.var_spec], ['correlation', f.cor],
    ...(f.compare?.groups ? [[], ['subgroup', 'studies', 'sensitivity', 'lower', 'upper', 'specificity', 'lower', 'upper'], ...f.compare.groups.group.map((_, i) => ['group', 'k', 'sens', 'sens_lower', 'sens_upper', 'spec', 'spec_lower', 'spec_upper'].map(x => f.compare.groups[x][i])),
      ['likelihood ratio test', 'chi-squared', 'df', 'p'], ...['both', 'sensitivity', 'specificity'].map((x, i) => [x, f.compare.chisq[i], f.compare.df[i], f.compare.p[i]])] : []),
    ...(f.deeks.ran ? [[], ['Deeks test', 't', 'df', 'p', 'bias', 'se'], ['', f.deeks.stat, f.deeks.df, f.deeks.p, f.deeks.bias, f.deeks.se_bias]] : []),
    [], ['per 1000 people', ...k.slice(1)], ...P.prevalence.map((_, i) => k.map(x => P[x][i]))];
  return `\ufeff${out.map(r => r.map(q).join(',')).join('\n')}\n`;
}
