// The choices of the tests of agreement, of questionnaires and of the sample size, as HTML. stats-page.js puts them on the page (README, "The Statistics page").
// h: the page's small builders, as in stats-models-form.js.
import { inSteps, takes, PLANS } from './stats-agree.js';

const FORMS = [['2,1', 'ICC(2,1): any raters, one rating used'], ['2,k', 'ICC(2,k): any raters, the mean of all used'], ['3,1', 'ICC(3,1): only these raters, one rating used'], ['3,k', 'ICC(3,k): only these raters, the mean of all used'], ['1,1', 'ICC(1,1): other raters for each person, one rating used'], ['1,k', 'ICC(1,k): other raters for each person, the mean used']];
export function agreeForm(id, h) {
  const { t, T, esc, sign, choose, boxed, col, own, cols: c, p, o } = h, off = own ? '' : ' disabled', row = (...l) => `<div class="cv-row">${l.join('')}</div>`, on = p.ms || [], more = [], hint = s => `<p class="hint">${T(s)}</p>`;
  if (id === 'ba') return { form: row(col('x', 'First method'), col('y', 'Second method (the standard)')) + hint('The difference is the first method minus the second.'), more: [row(choose('Show the differences', 'data-opt="unit"', [['', t('In the units of the measurement')], ['percent', t('In percent of the mean of the two')]], o.unit || ''), boxed('Largest difference you could accept (optional)', 'data-opt="most"', o.most, 'inputmode="decimal" dir="ltr"'))] };
  const box = (attr, i, ticked, off_ = off) => `<div class="sta-var"><label class="chk"><input type="checkbox" ${attr}${ticked ? ' checked' : ''}${off_}> ${sign([c[i].type])} <bdi>${esc(c[i].name)}</bdi></label></div>`, kind = h.needs.ms, all = c.map((_, i) => i).filter(i => takes(kind, c[i]));
  let form = `<fieldset class="cv-set"><legend>${T(id === 'alpha' ? 'The questions of the scale' : 'One column for each rater')}</legend><div class="sta-vars">${all.map(i => box(`data-rep="${i}"`, i, on.includes(i))).join('')}</div>${hint(id === 'kappa' ? 'Each row is a person or a thing that was rated. All raters must use the same words or codes.' : id === 'icc' ? 'Each row is a person or a thing that was rated. A column can also be one of several measurements by the same rater.' : 'Each row is a person, each column the number they answered to a question.')}</fieldset>`;
  if (!all.length) form += `<p class="cv-note warn">${T(id === 'kappa' ? 'No column of your table holds groups. If one does, press its name on the data sheet and choose Nominal or Ordinal.' : 'No column of your table holds numbers. If one does, press its name on the data sheet and choose Continuous.')}</p>`;
  if (id === 'kappa' && on.length > 1) form += inSteps(on.map(i => c[i])) ? row(choose('When two raters disagree', 'data-opt="weight"', [['none', t('Every disagreement counts the same')], ['linear', t('Answers further apart count more (linear weights)')], ['squared', t('Far apart counts much more (quadratic weights)')]], o.weight)) : hint('Do the answers have an order, such as mild, moderate, severe? Press the names of the columns on the data sheet and choose Ordinal: then answers next to each other can count as partly agreeing.');
  if (id === 'icc') form += row(choose('Which ICC', 'data-opt="form"', FORMS.map(([v, n]) => [v, t(n)]), o.form || '2,1')) + hint('Take “any raters” if others like them will rate later, and “only these raters” if they are the only ones that matter. ICC(2,1) and ICC(2,k) also count it when one rater always scores higher.');
  if (id === 'alpha' && on.length > 1) {
    const back = o.back || [], v = on.flatMap(i => c[i].nums.filter(x => x !== null)), some = on.some(i => back.includes(c[i].name));
    form += `<fieldset class="cv-set"><legend>${T('Questions that ask the opposite (their answers are turned around)')}</legend><div class="sta-vars">${on.map(i => box(`data-back="${esc(c[i].name)}"`, i, back.includes(c[i].name), '')).join('')}</div></fieldset>`;
    if (some) form += row(boxed('Lowest answer possible', 'data-opt="low"', o.low ?? Math.min(...v), 'inputmode="decimal" dir="ltr"'), boxed('Highest answer possible', 'data-opt="high"', o.high ?? Math.max(...v), 'inputmode="decimal" dir="ltr"'));
  }
  return { form, more };
}

// ---- the sample size: every box is a number that the person expects or decides
export const GOALS = { means: 'Two groups, compare means', shares: 'Two groups, compare percentages', paired: 'The same people twice, compare means', anova: 'Three or more groups, compare means', corr: 'A correlation', surv: 'Two groups, time until an event', share: 'One percentage, with a margin of error', mean: 'One mean, with a margin of error' };
export const PLAN = { goal: 'means', find: 'n', sides: '2', diff: 5, sd: 10, p1: 60, p2: 40, means: '10, 12, 15', r: 0.3, hr: 0.6, free: 50, p: 50, pop: '', wide: 5, alpha: 5, power: 80, ratio: 1, drop: 0, n: 64 };
const WANTS = { means: ['diff', 'sd'], shares: ['p1', 'p2'], paired: ['diff', 'sd'], anova: ['means', 'sd'], corr: ['r'], surv: ['hr', 'free'], share: ['p', 'wide', 'pop'], mean: ['sd', 'wide'] };
const LABELS = { p1: 'Expected in the first group, %', p2: 'Expected in the second group (the control group), %', means: 'Expected mean of each group, such as 10, 12, 15', r: 'Correlation you want to find', hr: 'Hazard ratio you want to find', free: 'Still free of the event at the end in the control group, %', p: 'Percentage you expect (50 if you do not know)', pop: 'People in the whole population (empty: very many)', alpha: 'Significance level, %', power: 'Power, %', ratio: 'People in the second group for each one in the first', drop: 'Expected to drop out, %' };
const labelOf = (k, goal) => (k === 'diff' ? (goal === 'paired' ? 'Mean change you want to find' : 'Difference in means you want to find') : k === 'sd' ? (goal === 'paired' ? 'SD of the changes' : goal === 'mean' ? 'Expected SD' : 'Expected SD in each group') : k === 'wide' ? (goal === 'share' ? 'Margin of error, percentage points to each side' : 'Margin of error, to each side') : k === 'n' ? (goal === 'anova' ? 'People in each group' : PLANS[goal].two ? 'People in the first group' : 'People') : LABELS[k]);
// What can be found for a goal. The smallest effect has no single number for three means or more.
export const findsOf = goal => (PLANS[goal].exact ? [['n', 'How many people I need'], ['power', 'The margin of error with my number of people']] : [['n', 'How many people I need'], ['power', 'The power with my number of people'], ...(goal === 'anova' ? [] : [['effect', 'The smallest effect I can find with my number of people']])]);
const findOf = v => (findsOf(v.goal).some(x => x[0] === v.find) ? v.find : 'n');
export function boxesOf(v) {
  const find = findOf(v), exact = !!PLANS[v.goal].exact, hide = find === 'effect' ? ['diff', 'r', 'hr', 'p1'] : exact && find === 'power' ? ['wide'] : [];
  return { main: [...WANTS[v.goal].filter(k => !hide.includes(k)), ...(find !== 'n' ? ['n'] : []), ...(!exact && find !== 'power' ? ['power'] : [])], rest: ['alpha', ...(PLANS[v.goal].two ? ['ratio'] : []), 'drop'] };
}
export function planForm(v, { t, T, esc, choose, open }) {
  const { main, rest } = boxesOf(v), box = k => `<div class="f cv-f"><label><span>${T(labelOf(k, v.goal))}</span><input type="text" data-n="${k}" value="${esc(v[k])}" ${k === 'means' ? '' : 'inputmode="decimal" '}dir="ltr"></label></div>`, pick = (key, label, l) => choose(label, `data-n="${key}"`, l.map(([x, n]) => [x, t(n)]), key === 'find' ? findOf(v) : v[key]);
  return `<div class="cv-row">${pick('goal', 'What will the study compare?', Object.entries(GOALS))}${pick('find', 'What do you want to know?', findsOf(v.goal))}</div><div class="cv-row">${main.map(box).join('')}</div>
    <details class="cv-why sta-more"${open ? ' open' : ''}><summary>${T('More choices')}</summary><div class="cv-row">${rest.map(box).join('')}${PLANS[v.goal].exact || v.goal === 'anova' ? '' : pick('sides', 'Direction', [['2', 'Two-sided (usual)'], ['1', 'One-sided']])}</div></details>`;
}
// What was typed, as numbers: only what this plan asks for. n(text): the page's reader of numbers, which notes what it cannot read.
export function planNumbers(v, n) {
  const { main, rest } = boxesOf(v), out = { goal: v.goal, find: findOf(v), sides: v.sides, drop: null, ratio: null, pop: null, n: null };
  for (const k of [...main, ...rest]) out[k] = k === 'means' ? String(v.means).split(/[\s;،؛]+|,(?=\s)/).map(x => x.replace(/,$/, '')).filter(Boolean).map(x => n(x)).filter(x => x !== null) : n(v[k], k === 'n' || k === 'pop'); return out;
}
