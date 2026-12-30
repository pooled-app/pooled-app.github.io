// Pooled, the Statistics page: the small picture above the choices of every test, of the table that test reads. No data of anyone: a few made-up cells.
// stats-page.js puts it on the page. h: its own small builders, so that a kind of column has the same sign everywhere.
const G = 'group', N = 'number', O = 'ordinal';
// A shape: the columns ([kind, name], a name in ~ is optional) and two rows. say: what one row is.
const person = 'One row for each person.', value = { say: person, cols: [[G, 'Group'], [N, 'Value']], rows: [['Drug', '12.4'], ['Placebo', '15.1']] }, wide = { say: 'One column for each group.', cols: [[N, 'Drug'], [N, 'Placebo']], rows: [['12.4', '15.1'], ['11.8', '14.6']] };
const answers = { say: person, cols: [[G, 'Group'], [G, 'Outcome']], rows: [['Smoker', 'Yes'], ['Non-smoker', 'No']] }, counted = { say: 'One row for each count.', cols: [[G, 'Group'], [G, 'Outcome'], [N, 'People']], rows: [['Smoker', 'Yes', '30'], ['Smoker', 'No', '44']] };
const twice = { say: 'One row for each person, measured twice.', cols: [[N, 'Before'], [N, 'After']], rows: [['82', '76'], ['90', '91']] }, two = { say: person, cols: [[N, 'Age'], [N, 'Blood pressure']], rows: [['42', '128'], ['57', '141']] };
const time = { say: person, cols: [[N, 'Time'], [G, 'Event'], [G, 'Group']], rows: [['306', 'Yes', 'Drug'], ['455', 'No', 'Placebo']] }, mixed = { say: person, cols: [[G, 'Group'], [N, 'Age'], [G, 'Sex']], rows: [['Drug', '42', 'Woman'], ['Placebo', '57', 'Man']] };
const rated = { say: 'One row for each person or thing that was rated.', cols: [[G, 'Rater 1'], [G, 'Rater 2']], rows: [['Yes', 'Yes'], ['No', 'Yes']] };
export const SHAPES = {
  t2: [value, wide], mw: [value, wide], anova: [value, wide], kw: [value, wide], chi: [answers, counted], fisher: [answers, counted], tpair: [twice], wilcox: [twice],
  mcnemar: [{ say: 'One row for each person, asked twice.', cols: [[G, 'Before'], [G, 'After']], rows: [['Yes', 'No'], ['No', 'No']] }], corr: [two], cmat: [{ say: person, cols: [[N, 'Age'], [N, 'Weight'], [N, 'Blood pressure']], rows: [['42', '71', '128'], ['57', '84', '141']] }],
  t1: [{ say: person, cols: [[N, 'Value']], rows: [['24.1'], ['27.8']] }], binom: [{ say: person, cols: [[G, 'Outcome']], rows: [['Yes'], ['No']] }], gof: [{ say: person, cols: [[G, 'Blood group']], rows: [['A'], ['O']] }], desc: [mixed], table1: [mixed],
  lin: [{ say: person, cols: [[N, 'Blood pressure'], [N, 'Age'], [G, 'Group']], rows: [['128', '42', 'Drug'], ['141', '57', 'Placebo']] }], logit: [{ say: person, cols: [[G, 'Event'], [N, 'Age'], [G, 'Group']], rows: [['Yes', '42', 'Drug'], ['No', '57', 'Placebo']] }], cox: [time], km: [time],
  rm: [{ say: 'One row for each person, one column for each visit.', cols: [[N, 'Visit 1'], [N, 'Visit 2'], [N, 'Visit 3']], rows: [['82', '76', '74'], ['90', '91', '85']] }], pcor: [{ say: person, cols: [[N, 'Age'], [N, 'Weight'], [N, 'Blood pressure']], rows: [['42', '71', '128'], ['57', '84', '141']] }],
  roc: [{ say: person, cols: [[N, 'Test result'], [G, 'Has the disease']], rows: [['12.4', 'Yes'], ['8.1', 'No']] }], kappa: [rated], icc: [{ ...rated, cols: [[N, 'Rater 1'], [N, 'Rater 2']], rows: [['7', '8'], ['4', '4']] }],
  ba: [{ say: person, cols: [[N, 'Method 1'], [N, 'Method 2']], rows: [['128', '131'], ['141', '138']] }], alpha: [{ say: 'One row for each person, one column for each question.', cols: [[O, 'Question 1'], [O, 'Question 2'], [O, 'Question 3']], rows: [['4', '5', '4'], ['2', '1', '2']] }],
};
export function shapeHTML(id, paper, { t, T, esc, sign }) {
  if (paper) return `<p class="hint">${T('No table of people needed: type the numbers as the paper gives them.')}</p>`;
  const one = ({ say, cols, rows }) => `<figure><table><tr>${cols.map(([k, n]) => `<th>${sign([k])} ${T(n)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${esc(t(x))}</td>`).join('')}</tr>`).join('')}</table><figcaption>${T(say)}</figcaption></figure>`;
  return SHAPES[id] ? `<div class="sta-draw" role="group" aria-label="${T('What your table should look like')}"><p>${T('What your table should look like')}</p><div>${SHAPES[id].map(one).join(`<i>${T('or')}</i>`)}</div></div>` : '';
}
