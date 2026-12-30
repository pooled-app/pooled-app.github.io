// The Statistics page: what each test is for, in one sentence, and which tests fit the columns someone picked. No page code here.
import { canGroup, wideNames, pair } from './stats.js';

export const LEAD = {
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
  cmat: 'Shows how three or more measurements rise and fall together, two by two.',
  t1: 'Compares the mean of one group with a value you already know, such as a normal value.',
  binom: 'Compares one percentage with a value you already know, such as a published rate of complications.',
  gof: 'Compares how many people gave each answer with what you expected, such as equal shares or a ratio of 2 to 1.',
  desc: 'Sums up each column, and shows whether its values are normally distributed.',
  table1: 'The table that opens most papers: who was in the study, for each group.',
};
// Names that say the same people were measured twice, so that two columns are not two groups.
const TIMES = /(?<!\p{L})(before|after|pre|post|baseline|follow ?up|first|second|visit|week|month|day|t?\d+ ?(w|m|d|wk|mo)?|önce|sonra|öncesi|sonrası|hafta|ay|ilk|son|قبل|بعد|أسبوع|شهر|زيارة)(?!\p{L})/iu;
export const isTimes = labels => labels.length > 1 && labels.every(l => TIMES.test(l));
const first = c => c.name.toLowerCase().match(/^\p{L}+/u)?.[0];
// Two columns with the same thing measured twice: they share their first word, or their names say when.
export const alike = (a, b) => (first(a) && first(a) === first(b)) || isTimes([a.name, b.name]);

// → [{ id, why, pick, wide }], the best first. l: the picked columns, in the order of the table.
export function advise(l) {
  const num = l.filter(c => c.type === 'number'), rank = l.filter(c => c.type === 'number' || c.ranks), grp = l.filter(c => canGroup(c) && !num.includes(c)), names = x => x.map(c => c.name), out = [], add = (id, why, pick, more) => out.push({ id, why, pick, ...more });
  if (!l.length) return out; const table = grp.length ? { vars: names(l.filter(c => c !== grp[0])), by: grp[0].name } : null;
  if (num.length && grp.length === 1) {
    const g = grp[0], two = g.levels.length === 2, pick = { y: num[0].name, g: g.name, ...(num.length > 1 && { ys: names(num.slice(1)) }) };
    add(two ? 't2' : 'anova', two ? 'Two groups and a measurement: compare the means.' : 'Three or more groups and a measurement: compare the means.', pick); add(two ? 'mw' : 'kw', 'For few people whose values are skewed, or for scores.', pick); add('table1', 'To describe the people in each group.', table);
  } else if (num.length === 2 && !grp.length) {
    const [a, b] = num, twice = alike(a, b), before = { before: a.name, after: b.name };
    if (twice) add('tpair', 'The same people measured twice: compare the two means.', before), add('wilcox', 'The same people measured twice, when the changes are skewed.', before);
    add('corr', 'To see whether the two rise and fall together.', { x: a.name, y: b.name }); if (!isTimes(names(num))) add('t2', 'If each column holds the values of another group of people.', { cols: ordered(names(num)) }, { wide: true }); if (!twice) add('tpair', 'If both columns are the same people, measured twice.', before);
  } else if (num.length > 2 && !grp.length) {
    add('cmat', 'To see how they all rise and fall together.', { vars: names(num) }); if (wideNames(names(num)).y && !isTimes(names(num))) add('anova', 'If each column holds the values of another group of people.', { cols: names(num) }, { wide: true }); add('desc', 'To sum up each column.', { vars: names(num) });
  } else if (num.length === 1 && !grp.length) add('t1', 'To compare its mean with a value you know.', { y: num[0].name }), add('desc', 'To sum it up and see whether it is normal.', { vars: names(num) });
  else if (grp.length === 1 && !num.length) add(grp[0].levels.length === 2 ? 'binom' : 'gof', grp[0].levels.length === 2 ? 'To compare the percentage with a value you know.' : 'To compare the counts with what you expected.', { y: grp[0].name }), add(grp[0].levels.length === 2 ? 'gof' : 'desc', grp[0].levels.length === 2 ? 'To compare the counts with what you expected.' : 'To count each answer.', grp[0].levels.length === 2 ? { y: grp[0].name } : { vars: names(grp) });
  else if (grp.length === 2 && !num.length) {
    const [a, b] = grp, twice = alike(a, b) && a.levels.length === 2 && a.levels.join('\n') === b.levels.join('\n'), score = [a, b].find(c => c.ranks), by = score === a ? b : a, y = score || b;
    if (twice) add('mcnemar', 'The same people answered yes or no twice.', { before: a.name, after: b.name });
    if (score) add(by.levels.length === 2 ? 'mw' : 'kw', 'A score in separate groups: compare the ranks.', { y: y.name, g: by.name });
    add('chi', 'To compare the percentages between the groups.', { g: by.name, y: y.name }); add('fisher', 'The same, when some counts are small.', { g: by.name, y: y.name });
  } else if (rank.length || grp.length) add('table1', 'To describe the people in each group.', table || { vars: names(l) });
  return out;
}
// The control group stands second.
export const ordered = names => { const { groups } = wideNames(names), [a] = pair(groups); return groups.indexOf(a) === 1 ? [names[1], names[0]] : names; };
