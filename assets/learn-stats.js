// Pooled: the pictures of the notes on Learn about the Statistics page. Built like those in learn-pictures.js: numbered parts, with the words beside them.
// Each number is Pooled's own result for the published example named under the picture, and R gives the same.
import { axis, badge, bell, ciRow, curve, diamond, dot, fall, line, logs, path, square, svg, word } from './learn-pictures.js';

const BIRTHS = '189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, Applied Logistic Regression, 1989).';
// Mother's weight in pounds and birth weight in units of 10 g, for each of the births.
const PAIRS = '182,252 155,255 105,256 108,259 107,260 124,262 118,264 103,264 123,266 113,266 95,272 150,273 95,275 107,275 100,277 100,277 98,278 118,278 120,281 120,282 121,284 100,284 202,284 120,286 120,288 167,288 122,291 150,292 168,292 113,292 113,292 90,295 121,295 155,298 125,298 140,298 138,298 124,292 215,300 109,303 185,304 189,306 130,306 160,306 90,306 90,306 132,308 132,309 115,309 85,309 120,310 128,310 130,313 95,315 115,318 110,318 110,320 153,320 103,320 119,322 119,322 119,323 110,323 140,323 133,326 169,327 115,327 250,330 141,332 158,332 112,332 150,332 115,333 112,337 135,337 229,340 140,342 134,343 121,344 190,346 131,346 170,347 110,354 127,349 123,354 120,357 105,357 130,359 175,360 125,361 133,361 134,363 235,363 95,364 135,364 135,365 154,365 147,365 147,365 137,370 110,373 184,376 110,377 110,377 120,377 241,379 112,380 169,383 120,386 170,386 186,386 120,388 130,388 117,391 170,394 134,394 135,394 130,397 120,398 95,400 158,400 160,405 115,405 129,411 130,415 120,417 170,417 120,424 116,459 123,499 120,71 130,102 187,114 105,133 85,147 150,159 97,159 128,170 132,173 165,179 105,182 91,188 115,189 130,190 92,193 150,193 200,193 155,194 103,197 125,206 89,206 102,208 112,208 117,208 138,210 130,212 120,213 130,219 130,219 80,221 110,222 105,224 109,224 148,228 110,230 121,230 100,230 96,232 102,235 110,235 187,237 122,238 105,238 115,238 120,241 142,241 130,241 120,241 110,242 120,244 154,244 105,245 190,247 101,247 95,247 100,250 94,250 142,250 130,250'.split(' ').map(p => p.split(',').map(Number));
const box = (x, y, w, h, c = 'bx') => `<rect class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
const right = (x, y, s) => `<text class="nm sm" style="text-anchor:end" x="${x}" y="${y}">${s}</text>`;
const table = (head, rows, c = 'lf-tab sm') => `<table class="${c}" dir="auto"><thead><tr><td></td>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, ...r]) => `<tr><th scope="row">${h}</th>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

function dataSheet(T) {
  const W = [76, 88, 76], grid = (y, head, rows, hot = []) => [head, ...rows].map((r, i) => r.map((v, j) => { const x = 50 + W.slice(0, j).reduce((a, b) => a + b, 0), yy = y + i * 23;
    return (i ? box(x, yy, W[j], 23, hot.includes(`${i}${j}`) ? 'hl' : 'bx') : '') + word(x + W[j] / 2, yy + 16, v, i ? 'tv' : 'bk'); }).join('')).join('');
  const [drug, none, yes, no] = [T('Drug'), T('Placebo'), T('Yes'), T('No')];
  const s = grid(0, [T('Group'), T('Weight'), T('Smokes')], [[drug, '72 kg', yes], [drug, '999', T('Y')], [none, '81', no]], ['11', '21', '22']) + grid(112, [T('Group'), T('Weight (kg)'), T('Smokes')], [[drug, '72', yes], [drug, '', yes], [none, '81', no]]);
  return { svg: svg(340, 208, s + badge(1, 202, 34) + badge(2, 202, 58) + badge(3, 304, 58) + badge(4, 26, 170)),
    lines: ['With its unit, 72 kg is a piece of text and not a number.', '999 stands for a missing value here, but the test would take it for a weight.', 'A second way to write yes looks like a third answer.', 'The same people, ready to use: the unit is in the heading, the missing value is an empty cell, and each answer has one spelling.'],
    foot: 'Made-up people. In both tables each row is one person.' };
}
function whichTest(T) {
  const row = (h, ...k) => [T(h), ...k.map(x => (x ? T(x) : '–'))];
  return { svg: `<div>${table([T('Numbers'), T('Scores, skewed numbers'), T('Yes or no')], [row('Two groups', 't test', 'Mann-Whitney U test', 'Chi-square test'), row('Three groups or more', 'One-way ANOVA', 'Kruskal-Wallis test', 'Chi-square test'), row('The same people twice', 'Paired t test', 'Wilcoxon signed-rank test', 'McNemar’s test'),
      row('Two measurements', 'Pearson’s correlation', 'Spearman’s correlation', 'Chi-square test'), row('Several factors at once', 'Linear regression', '', 'Logistic regression')])}${svg(340, 24, badge(1, 127, 12) + badge(2, 212, 12) + badge(3, 298, 12))}</div>`,
    lines: ['The outcome is a number, and its values are roughly normal. These tests compare means.', 'The outcome is a score, or a number with a long tail and few people. These tests use the order of the values.', 'The outcome is an answer. These tests compare how often it was seen.'],
    foot: 'For the time until an event, such as death or relapse, use survival curves and Cox regression.' };
}
function describing(T) {
  const N = [4, 15, 23, 33, 35, 29, 9, 13, 7, 5, 7, 2, 2, 1, 1, 1, 2], X = v => 6 + (v - 80) * 0.86;
  const left = N.map((n, i) => box(X(80 + i * 10), 150 - n * 3.4, 8, n * 3.4, 'sq')).join('') + line('fit', X(121), 14, X(121), 150) + line('null', X(130), 14, X(130), 150) + axis(X, 152, [80, 160, 240]) + badge(1, X(121) - 14, 16) + badge(2, X(130) + 14, 16);
  return { two: [['Mother’s weight (lb)', svg(160, 174, left)], ['Table 1', table([`${T('Smoker')} (74)`, `${T('Non-smoker')} (115)`], [[T('Mother’s age (years)'), '22.9 (5.0)', '23.4 (5.5)'], [T('Mother’s weight (lb)'), '120 (107–137)', '124 (112–142)'], [T('High blood pressure'), '5 (6.8%)', '7 (6.1%)']]) + svg(160, 24, badge(3, 80, 12))]],
    lines: ['The median, 121: half the mothers weigh less and half weigh more.', 'The mean, 130. A few heavy mothers in the long tail pull it up, so here the median describes the group better.', 'Age is roughly even, so it has a mean (SD). Weight is skewed, so it has a median with its quartiles. High blood pressure is a count with its percentage.'],
    foot: BIRTHS };
}
function sampleSize(T) {
  const X = v => 44 + (v - 0.2) * 340, Y = n => 168 - n * 0.38, C = [[0.2, 394], [0.25, 253], [0.3, 176], [0.35, 130], [0.4, 100], [0.5, 64], [0.6, 45], [0.8, 26], [1, 17]];
  const at = (d, n) => line('null', X(d), Y(n), X(d), 168) + line('null', 44, Y(n), X(d), Y(n)) + dot(X(d), Y(n), 5, 'pa');
  const s = word(48, 12, T('People in each group')) + axis(X, 168, [0.2, 0.4, 0.6, 0.8, 1]) + line('ax', 44, 14, 44, 168) + [100, 200, 300, 400].map(n => line('ax', 40, Y(n), 44, Y(n)) + word(22, Y(n) + 4, n, 'tk')).join('') + path('cv', C.map(([d, n]) => [X(d), Y(n)])) + at(0.5, 64) + at(0.25, 253);
  return { svg: svg(340, 190, s + badge(1, X(0.5) + 14, Y(64) - 12) + badge(2, X(0.25) + 18, Y(253) - 4) + badge(3, X(0.9), Y(20) - 18)),
    lines: ['To find a difference of half an SD, you need 64 people in each group.', 'For half that difference it is 253, about four times as many.', 'Small studies can find only very large differences.'],
    foot: 'Left to right: the difference between two means, in SDs. For 80% power with a t test at the usual 5% level. The curve was worked out in R.' };
}
function oneGroup(T) {
  const A = v => 200 + (v - 3000) * 0.62, B = v => 62 + (v - 20) * 12.6, P = [[315, 312.75], [108, 104.25], [101, 104.25], [32, 34.75]];
  const s = word(4, 14, T('Mean birth weight (g)')) + line('fit', A(3000), 22, A(3000), 46) + ciRow(A, 34, { e: 2944.6, lo: 2840, hi: 3049.2 }) + axis(A, 48, [2800, 2900, 3000, 3100])
    + word(4, 88, T('Babies with a low weight')) + line('fit', B(25), 96, B(25), 120) + ciRow(B, 108, { e: 31.2, lo: 24.7, hi: 38.3 }) + axis(B, 122, [20, 25, 30, 35, 40], ['20%', '25%', '30%', '35%', '40%'])
    + word(4, 162, T('Peas of four kinds')) + P.map(([o, e], i) => box(72 + i * 60, 232 - o * 0.2, 22, o * 0.2, 'sq') + box(96 + i * 60, 232 - e * 0.2, 22, e * 0.2, 'po') + word(83 + i * 60, 246, o, 'tk') + word(107 + i * 60, 246, Math.round(e), 'tk')).join('') + line('ax', 66, 232, 306, 232);
  return { svg: svg(340, 250, s + badge(1, 322, 34) + badge(2, 322, 108) + badge(3, 322, 210)),
    lines: ['The known value, 3,000 g, lies inside the interval of the mean, 2,840 to 3,049 g. The data fit it.', '31% of the babies had a low weight, against a known rate of 25%. The interval, 25% to 38%, only just takes it in (p = 0.053).', 'Filled bars are what Mendel counted, and open bars what his 9 to 3 to 3 to 1 rule expects. They almost match.'],
    foot: '189 births (Hosmer and Lemeshow, 1989), with known values chosen for the example, and the 556 peas that Gregor Mendel counted in 1865.' };
}
function twoMeans(T) {
  const X = v => 200 + (v - 3055.7) * 0.36, D = v => X(3055.7 + v);
  const s = word(4, 18, T('Non-smoker')) + ciRow(X, 32, { e: 3055.7, lo: 2916.7, hi: 3194.7 }) + word(4, 58, T('Smoker')) + ciRow(X, 72, { e: 2771.9, lo: 2619.1, hi: 2924.7 }) + axis(X, 90, [2600, 2800, 3000, 3200])
    + line('null', D(0), 32, D(0), 160) + line('null', X(2771.9), 72, X(2771.9), 142) + word(4, 128, T('Difference')) + diamond(D(-489), D(-283.8), D(-78.6), 142) + axis(D, 162, [-400, -200, 0]);
  return { svg: svg(340, 182, s + badge(1, X(3194.7) + 16, 32) + badge(2, X(2619.1) - 16, 72) + badge(3, D(-78.6) + 14, 142)),
    lines: ['The babies of non-smokers weighed 3,056 g on average.', 'The babies of smokers weighed 2,772 g.', 'The difference is 284 g, 95% CI 79 to 489 g (p = 0.007). It could be small or quite large, but the interval leaves out 0.'],
    foot: 'Birth weight in grams. 189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, 1989).' };
}
function twoRanks(T) {
  const X = v => 20 + (v - 80) * 1.72, plot = (y, [a, b, m, c, d]) => line('ci', X(a), y, X(d), y) + box(X(b), y - 13, X(c) - X(b), 26) + line('fit', X(m), y - 13, X(m), y + 13);
  const s = word(20, 14, T('Low weight')) + plot(36, [80, 104, 120, 130, 200]) + word(20, 76, T('Normal weight')) + plot(98, [85, 113, 123.5, 147, 250]) + axis(X, 126, [80, 120, 160, 200, 240]);
  return { svg: svg(340, 148, s + badge(1, X(120) + 4, 12) + badge(2, X(138), 74) + badge(3, X(240), 80)),
    lines: ['The line in the box is the median: 120 lb for the mothers of babies with a low weight, and 124 lb for the others.', 'The box holds the middle half of the mothers. The two boxes differ more than the two medians do.', 'The thin line reaches the lightest and the heaviest mother. One of 250 lb would pull a mean, but not the ranks.'],
    foot: 'Mother’s weight in pounds. The typical difference is 10 lb, 95% CI 2 to 17 lb (p = 0.013). 189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, 1989).' };
}
function threeGroups(T) {
  const X = v => 90 + (v - 4) * 100, D = v => 180 + v * 70, G = [['Control', 5.032, 0.417], ['Treatment A', 4.661, 0.568], ['Treatment B', 5.526, 0.317]], P = [['A − Control', -0.371, -1.172, 0.43], ['B − Control', 0.494, -0.101, 1.089], ['B − A', 0.865, 0.114, 1.616]];
  const s = G.map(([n, m, h], i) => word(4, 22 + i * 22, T(n)) + ciRow(X, 18 + i * 22, { e: m, lo: m - h, hi: m + h })).join('') + axis(X, 82, [4, 4.5, 5, 5.5, 6])
    + line('null', D(0), 112, D(0), 184) + P.map(([n, e, lo, hi], i) => word(4, 126 + i * 22, T('{a} minus {b}').replace('{a}', '\u2068' + n[0] + '\u2069').replace('{b}', i < 2 ? T('Control') : 'A')) + ciRow(D, 122 + i * 22, { e, lo, hi })).join('') + axis(D, 186, [-1, 0, 1]);
  return { svg: svg(340, 206, s + badge(1, 322, 40) + badge(2, 322, 122) + badge(3, 322, 166)),
    lines: ['The mean of each group with its interval. One test for all three gives p = 0.017, so they differ somewhere.', 'Neither treatment differs clearly from the control group.', 'B and A do: the interval of this pair leaves out 0. These intervals are wider because there are three comparisons.'],
    foot: 'Weight of dried plants in three groups of 10 (Dobson, An Introduction to Statistical Modelling, 1983; PlantGrowth in R). Welch’s ANOVA, then the Games-Howell test.' };
}
function percentages(T) {
  const X = v => 84 + v * 4.4, bar = (y, p, n) => box(X(0), y, p * 4.4, 24, 'sq') + word(292, y + 17, n, 'tv');
  const s = word(4, 28, T('Smoker')) + bar(12, 40.5, '30/74') + word(4, 62, T('Non-smoker')) + bar(46, 25.2, '29/115') + line('fit', X(31.2), 6, X(31.2), 78) + axis(X, 82, [0, 10, 20, 30, 40, 50], ['0%', '10%', '20%', '30%', '40%', '50%']) + word(4, 134, T('Difference')) + line('null', X(0), 112, X(0), 144) + ciRow(X, 130, { e: 15.3, lo: 1.6, hi: 29 }) + axis(X, 146, [0, 10, 20, 30, 40, 50]);
  return { svg: svg(340, 166, s + badge(1, 328, 24) + badge(2, X(31.2), 112) + badge(3, X(29) + 28, 130)),
    lines: ['41% of the smokers had a baby with a low weight, and 25% of the others.', 'If smoking made no difference, both bars would end near this line, 31%. The chi-square test measures how far the counts are from that.', 'The difference is 15 percentage points, 95% CI 2 to 29 (p = 0.026). The odds ratio is 2.02, but the risk ratio only 1.61.'],
    foot: BIRTHS };
}
function beforeAfter() {
  const D = [-12.2, -10.6, -10.2, -10.2, -9.3, -9.2, -9.1, -7.6, -7.1, -6.7, -5.4, -5.3, -4.6, -4, -3.8, -3.7, -3.5, -2.9, -2, -1.4, -1, -0.8, -0.7, -0.7, -0.5, -0.3, -0.2, -0.1, -0.1, 0, 0.1, 0.3, 0.7, 1.1, 1.4, 1.6, 1.7, 1.8, 1.9, 2.1, 2.4, 2.8, 3.3, 3.5, 3.7, 3.9, 3.9, 5.5, 5.7, 6.1, 6.2, 7.4, 8.3, 9, 9.4, 10.7, 11, 11.3, 11.4, 11.6, 11.7, 12.3, 12.6, 13.1, 13.4, 13.6, 14.9, 15.4, 15.9, 17.1, 20.9, 21.5];
  const X = i => 34 + i * 4.1, Y = v => 112 - v * 4.4;
  const s = line('ax', 32, 14, 32, 172) + [-10, 0, 10, 20].map(v => line('ax', 28, Y(v), 32, Y(v)) + word(14, Y(v) + 4, String(v).replace('-', '−'), 'tk')).join('') + D.map((d, i) => box(X(i), Math.min(Y(d), Y(0)), 3, Math.abs(d) * 4.4, d < 0 ? 'sq' : 'pa')).join('') + line('ax', 32, Y(0), 332, Y(0)) + line('null', 32, Y(2.76), 332, Y(2.76));
  return { svg: svg(340, 178, s + badge(1, X(64), Y(16) - 14) + badge(2, X(12), Y(-7.5) + 14) + badge(3, X(20), Y(2.76) - 14)),
    lines: ['Each bar is one person. 42 of the 72 gained weight.', '29 lost weight, and one stayed the same.', 'The mean change is a gain of 2.8 lb, 95% CI 0.9 to 4.6 lb (p = 0.004). Behind it are people who gained 21 lb and people who lost 12.'],
    foot: 'Change in weight in pounds of 72 young women treated for anorexia (Hand et al., A Handbook of Small Data Sets, 1993). All treatments together, so it does not say which one worked.' };
}
function yesNoTwice(T) {
  const cell = (x, y, v, hot) => box(x, y, 88, 46, hot ? 'bx hot' : 'bx') + word(x + 44, y + 29, v, 'nl');
  const s = word(236, 14, T('Second survey'), 'bk') + word(192, 34, T('Approve'), 'tk') + word(284, 34, T('Disapprove'), 'tk') + word(4, 14, T('First survey'), 'nm') + word(4, 72, T('Approve'), 'nm') + word(4, 124, T('Disapprove'), 'nm') + cell(148, 44, '794') + cell(240, 44, '150', 1) + cell(148, 96, '86', 1) + cell(240, 96, '570');
  return { svg: svg(340, 156, s + badge(1, 240, 44) + badge(2, 148, 142) + badge(3, 148, 44)),
    lines: ['150 people approved at first and later did not.', '86 people changed the other way. McNemar’s test compares 150 with 86, and nothing else.', 'These people, and those who disapproved both times, gave the same answer twice. They do not count in the test.'],
    foot: 'Approval fell from 59% to 55%, which is 4 percentage points, 95% CI 2 to 6 (p < 0.001). 1,600 Americans, asked twice whether they approve of the president (Agresti, Categorical Data Analysis, 1990).' };
}
function repeated(T) {
  const X = v => 40 + (v - 8) * 42, Y = v => 172 - (v - 20) * 18.5, A = [8, 10, 12, 14], G = [[[22.88, 0.61], [23.81, 0.53], [25.72, 0.66], [27.47, 0.52]], [[21.18, 0.64], [22.23, 0.57], [23.09, 0.71], [24.09, 0.73]]];
  const s = axis(X, 172, A) + line('ax', 34, 12, 34, 172) + [20, 22, 24, 26, 28].map(v => line('ax', 30, Y(v), 34, Y(v)) + word(16, Y(v) + 4, v, 'tk')).join('')
    + G.map((g, j) => path(j ? 'zz' : 'cv', g.map(([m], i) => [X(A[i]), Y(m)])) + g.map(([m, e], i) => line('ci', X(A[i]), Y(m - e), X(A[i]), Y(m + e)) + dot(X(A[i]), Y(m), 4, j ? 'pa' : 'pt')).join('')).join('') + right(338, Y(27.47) - 16, T('Boys')) + right(338, Y(24.09) + 22, T('Girls'));
  return { svg: svg(340, 192, s + badge(1, X(9), Y(21.7) + 18) + badge(2, 318, Y(25.8)) + badge(3, X(12), Y(25.72) - 24)),
    lines: ['Both lines rise: the distance grows with age (p < 0.001).', 'The gap between boys and girls grows from 1.7 to 3.4 mm. The test of time × group asks whether chance could do that. Here it cannot be ruled out (p = 0.09).', 'The bars show one SE to each side of the mean.'],
    foot: 'A distance in the face, in mm, of 16 boys and 11 girls measured at 8, 10, 12 and 14 years (Potthoff and Roy, Biometrika 1964).' };
}
function relation() {
  const X = v => 8 + (v - 80) * 0.85, Y = v => 150 - (v - 60) * 0.31, U = Array.from({ length: 21 }, (_, i) => [i - 10, (i - 10) ** 2]);
  const a = PAIRS.map(([w, g]) => dot(X(w), Y(g), 2.2, 'bub')).join('') + line('fit', X(80), Y(236.96 + 0.4429 * 80), X(250), Y(236.96 + 0.4429 * 250)) + line('ax', 6, 152, 156, 152) + line('ax', 6, 8, 6, 152);
  const b = U.map(([x, y]) => dot(80 + x * 7, 140 - y * 1.2, 3.2)).join('') + line('null', 8, 96, 152, 96) + line('ax', 6, 152, 156, 152) + line('ax', 6, 8, 6, 152);
  return { two: [['r = 0.19', svg(160, 176, a + badge(1, 80, 166))], ['r = 0', svg(160, 176, b + badge(2, 80, 166))]],
    lines: ['Heavier mothers tend to have heavier babies, but the points spread widely. The correlation is weak, 95% CI 0.04 to 0.32.', 'These points follow a clear curve, and still the correlation is 0, because r sees only straight lines.'],
    foot: 'Left: mother’s weight and birth weight, 189 births (Hosmer and Lemeshow, 1989). With age and ethnic group taken out, the partial correlation is also 0.19. Right: drawn to show the idea.' };
}
function rocCurve(T) {
  const D = [[0, 0], [0, 0.017], [0.008, 0.034], [0.008, 0.051], [0.031, 0.051], [0.031, 0.102], [0.069, 0.119], [0.069, 0.153], [0.077, 0.153], [0.1, 0.186], [0.1, 0.237], [0.115, 0.254], [0.131, 0.339], [0.154, 0.339], [0.162, 0.356], [0.215, 0.424], [0.238, 0.441], [0.262, 0.441], [0.3, 0.475], [0.315, 0.492], [0.354, 0.492], [0.446, 0.576], [0.469, 0.593], [0.477, 0.61], [0.515, 0.61], [0.531, 0.627], [0.546, 0.644], [0.554, 0.644], [0.6, 0.763], [0.623, 0.78], [0.7, 0.78], [0.708, 0.797], [0.738, 0.797], [0.738, 0.831], [0.754, 0.847], [0.777, 0.881], [0.792, 0.898], [0.808, 0.915], [0.838, 0.932], [0.938, 0.932], [0.938, 0.966], [0.954, 0.983], [0.954, 1], [1, 1]];
  const X = v => 74 + v * 176, Y = v => 184 - v * 172, P = [0, 0.25, 0.5, 0.75, 1], N = ['0%', '25%', '50%', '75%', '100%'];
  const s = `<path class="tx" d="M${D.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}L${X(1)} ${Y(0)}Z"/>` + axis(X, 184, P, N) + line('ax', X(0), Y(1), X(0), 184) + P.map((v, i) => line('ax', X(0) - 4, Y(v), X(0), Y(v)) + (i ? right(X(0) - 7, Y(v) + 4, N[i]) : '')).join('') + line('null', X(0), Y(0), X(1), Y(1)) + path('cv', D.map(([x, y]) => [X(x), Y(y)])) + dot(X(0.215), Y(0.424), 5.5, 'pa');
  return { svg: svg(340, 206, s + badge(1, X(0.215) - 14, Y(0.424) - 14) + badge(2, X(0.62), Y(0.28)) + badge(3, X(0.9) + 4, Y(0.9) + 20)),
    lines: ['The cut-off with the highest sensitivity and specificity together: 110 lb or less. It finds 42% of the babies with a low weight and gives 22% of the others a false alarm.', 'The area under the curve is 0.61, 95% CI 0.52 to 0.70. That is only a little better than a coin.', 'On the dashed line a measurement is no better than chance.'],
    foot: 'Up: sensitivity. To the right: false alarms, which is 100% minus specificity. Does the mother’s weight tell which babies will have a low weight? 189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, 1989).' };
}
function linear(T) {
  const X = v => 296 + v * 0.29, two = (y, name, a, b) => word(4, y - 14, name) + line('ci', X(a[1]), y, X(a[2]), y) + dot(X(a[0]), y, 4.5, 'ring') + line('ci', X(b[1]), y + 18, X(b[2]), y + 18) + square(X(b[0]), y + 18, 9);
  const s = line('null', X(0), 14, X(0), 146) + two(34, T('Smoker'), [-284, -495, -73], [-390, -602, -177]) + two(104, T('High blood pressure'), [-435, -861, -10], [-525, -934, -116]) + axis(X, 148, [-900, -600, -300, 0]);
  return { svg: svg(340, 168, s + badge(1, X(-495) - 16, 34) + badge(2, X(-602) - 16, 52) + badge(3, X(0) + 22, 122)),
    lines: ['Open circle: smoking alone. The babies of smokers weighed 284 g less.', 'Square: with the other factors held the same, it is 390 g less. The two groups of mothers also differed in other ways, and that had hidden part of the difference.', 'High blood pressure before the pregnancy goes with 525 g less, but its interval is wide, because only 12 mothers had it.'],
    foot: 'Difference in birth weight in grams, also adjusted for the mother’s weight, age and ethnic group. The model explains 18% of the differences between babies. 189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, 1989).' };
}
function logistic(T) {
  const p = (w, s) => 1 / (1 + Math.exp(-(0.622 - 0.01332 * w + 0.67667 * s))), X = v => 44 + (v - 80) * 1.55, Y = v => 172 - v * 270;
  const s = axis(X, 172, [80, 120, 160, 200, 240]) + line('ax', 44, 12, 44, 172) + [0, 0.2, 0.4].map(v => line('ax', 40, Y(v), 44, Y(v)) + word(22, Y(v) + 4, `${v * 100}%`, 'tk')).join('') + curve(w => p(w, 1), 80, 250, X, 172, 270).replace('cv', 'zz') + curve(w => p(w, 0), 80, 250, X, 172, 270)
    + dot(X(120), Y(p(120, 1)), 5, 'pa') + dot(X(120), Y(p(120, 0)), 5) + line('null', X(120), Y(p(120, 1)), X(120), 172) + word(X(176), Y(p(176, 1)) - 14, T('Smoker')) + word(X(126), Y(0.05), T('Non-smoker'));
  return { svg: svg(340, 192, s + badge(1, X(120) + 16, Y(p(120, 1)) - 8) + badge(2, X(120) - 16, Y(p(120, 0)) + 14) + badge(3, X(225), Y(p(225, 1)) - 16)),
    lines: ['Of the smokers who weigh 120 lb, 43% are expected to have a baby with a low weight.', 'Of the non-smokers with the same weight, 27%. The odds ratio is 1.97, but the risk is only 1.6 times as high.', 'The curves bend, so they never fall below 0%.'],
    foot: 'Up: the chance of a birth weight below 2,500 g. To the right: the mother’s weight in pounds. 189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, 1989).' };
}
const MEN = [[11, 0.978], [13, 0.957], [30, 0.935], [53, 0.913], [60, 0.891], [71, 0.87], [88, 0.848], [95, 0.826], [110, 0.804], [131, 0.783], [135, 0.761], [147, 0.739], [163, 0.703], [175, 0.681], [179, 0.652], [181, 0.63], [197, 0.607], [210, 0.584], [222, 0.56], [230, 0.536], [267, 0.511], [270, 0.498], [283, 0.485], [286, 0.459], [301, 0.432], [310, 0.403], [337, 0.374], [363, 0.346], [387, 0.317], [428, 0.287], [442, 0.267], [457, 0.246], [477, 0.223], [524, 0.201], [558, 0.179], [574, 0.156], [613, 0.134], [643, 0.112], [689, 0.089], [791, 0.067], [883, 0.036], [1022, 0.036]];
const WOMEN = [[60, 0.978], [62, 0.956], [81, 0.933], [107, 0.911], [145, 0.877], [166, 0.854], [182, 0.831], [194, 0.807], [201, 0.771], [226, 0.745], [245, 0.719], [285, 0.69], [305, 0.659], [340, 0.626], [348, 0.593], [351, 0.56], [363, 0.526], [426, 0.489], [444, 0.45], [473, 0.411], [520, 0.389], [524, 0.368], [550, 0.343], [641, 0.312], [654, 0.281], [687, 0.25], [705, 0.218], [728, 0.187], [731, 0.156], [735, 0.125], [765, 0.083], [965, 0.083]];
function survivalCurves(T) {
  const X = v => 46 + v * 0.27, Y = v => 150 - v * 138, P = [0, 0.5, 1], M = [0, 250, 500, 750];
  const s = axis(X, 150, [0, 250, 500, 750, 1000]) + line('ax', 46, 12, 46, 150) + P.map(v => line('ax', 42, Y(v), 46, Y(v)) + word(22, Y(v) + 4, `${v * 100}%`, 'tk')).join('') + line('null', 46, Y(0.5), X(426), Y(0.5)) + line('null', X(270), Y(0.5), X(270), 150) + line('null', X(426), Y(0.5), X(426), 150)
    + fall(X, Y, MEN, 'km') + fall(X, Y, WOMEN, 'zz') + word(X(560), Y(0.42), T('Women')) + word(X(120), Y(0.36), T('Men')) + [[138, 62, 20, 7], [90, 53, 21, 3]].map((r, j) => word(2, 188 + j * 16, T(j ? 'Women' : 'Men'), 'nm sm') + r.map((n, i) => word(X(M[i]) + (i ? 0 : 8), 188 + j * 16, n, 'tk')).join('')).join('');
  return { svg: svg(340, 210, s + badge(1, X(270) - 14, 138) + badge(2, X(426) + 14, 138) + badge(3, X(900), 192)),
    lines: ['Half the men had died after 270 days.', 'Half the women had died after 426 days. Over the whole time, their hazard of death was 0.59 times that of men, 95% CI 0.42 to 0.82 (log-rank test, p = 0.001).', 'The numbers at risk. After 750 days only 10 people were left, so the end of both curves is unsure.'],
    foot: 'Days since the start of the study. 228 people with advanced lung cancer (Loprinzi et al., Journal of Clinical Oncology 1994).' };
}
function coxModel(T) {
  const X = v => 196 + v * 94, S = [[T('Women against men'), [0.58, 0.42, 0.81]], [T('Performance status 1 against 0'), [1.51, 1.02, 2.23]], [T('Performance status 2 against 0'), [2.47, 1.58, 3.86]], [T('Each 10 years of age'), [1.12, 0.93, 1.33]]];
  const s = line('null', X(0), 8, X(0), 186) + S.map(([n, r], i) => word(4, 18 + i * 44, n) + ciRow(X, 34 + i * 44, logs(r), 9)).join('') + axis(X, 188, [0.5, 1, 2, 4].map(Math.log), [0.5, 1, 2, 4]);
  return { svg: svg(340, 208, s + badge(1, X(Math.log(0.42)) - 16, 34) + badge(2, X(Math.log(1.58)) - 18, 122) + badge(3, X(Math.log(1.33)) + 16, 166)),
    lines: ['Women died at 0.58 times the rate of men of the same age and performance status.', 'People who spent part of the day in bed died 2.5 times as fast as people without complaints.', 'Age shows no clear relation once the other two are in the model.'],
    foot: 'Hazard ratios of death on a log scale, all in one model. People with advanced lung cancer (Loprinzi et al., Journal of Clinical Oncology 1994).' };
}
function ratersAnswers(T) {
  const N = [T('Normal'), T('Benign'), T('Suspected cancer'), T('Cancer')], M = [[21, 12, 0, 0], [4, 17, 1, 0], [3, 9, 15, 2], [0, 0, 0, 1]];
  const s = word(4, 14, T('First radiologist')) + word(232, 14, T('Second radiologist'), 'bk') + M.map((r, i) => word(4, 58 + i * 36, `${i + 1} ${N[i]}`, 'nm sm') + r.map((v, j) => box(128 + j * 52, 36 + i * 36, 50, 34, i === j ? 'hl' : 'bx') + word(153 + j * 52, 58 + i * 36, v, 'nl')).join('')).join('') + [1, 2, 3, 4].map((n, j) => word(153 + j * 52, 32, n, 'tk')).join('');
  return { svg: svg(340, 186, s + badge(1, 128, 36) + badge(2, 230, 36) + badge(3, 128, 142)),
    lines: ['On the diagonal both gave the same answer: 54 of 85 X-rays, or 64%.', 'In 12 X-rays one said normal and the other benign. That is one step apart, so weighted kappa counts it as partly right.', 'In 3 X-rays one suspected cancer and the other saw nothing. These count much more against agreement.'],
    foot: 'Kappa is 0.47, and with linear weights 0.57, 95% CI 0.38 to 0.71. The same 85 breast X-rays, read by two radiologists (Altman, Practical Statistics for Medical Research, 1991).' };
}
function ratersNumbers(T) {
  const S = [[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8], [7, 1, 2, 6], [10, 5, 6, 9], [6, 2, 4, 7]], X = i => 60 + i * 44, Y = v => 172 - v * 15.5, one = (j, c, d) => path(c, S.map((r, i) => [X(i), Y(r[j])])) + S.map((r, i) => dot(X(i), Y(r[j]), 4, d)).join('');
  const s = axis(X, 172, [0, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]) + line('ax', 34, 12, 34, 172) + [0, 5, 10].map(v => line('ax', 30, Y(v), 34, Y(v)) + word(18, Y(v) + 4, v, 'tk')).join('') + one(0, 'cv', 'pt') + one(3, 'gh', 'bub') + one(2, 'gh', 'bub') + one(1, 'zz', 'pa') + word(X(5) + 10, Y(6) + 14, T('Judge {n}').replace('{n}', 1), 'nm sm') + word(X(5) + 10, Y(2) + 4, T('Judge {n}').replace('{n}', 2), 'nm sm');
  return { svg: svg(340, 192, s + badge(1, X(3) + 20, Y(1) - 2) + badge(2, X(4) + 14, Y(10) - 2)),
    lines: ['Judge 2 gives everyone a low score. If you count that as disagreement, the ICC is only 0.29: ICC(2,1).', 'The judges put the people in nearly the same order. If only that matters, the ICC is 0.71: ICC(3,1).'],
    foot: 'Six people, left to right, each scored by the same four judges. With so few people the intervals are very wide: 0.02 to 0.76 and 0.34 to 0.95 (Shrout and Fleiss, Psychological Bulletin 1979).' };
}
function twoDevices() {
  const D = [[494, 512], [395, 430], [516, 520], [434, 428], [476, 500], [557, 600], [413, 364], [442, 380], [650, 658], [433, 445], [417, 432], [656, 626], [267, 260], [478, 477], [178, 259], [423, 350], [427, 451]], X = v => 44 + (v - 200) * 0.56, Y = v => 90 - v * 0.82;
  const s = axis(X, 178, [200, 300, 400, 500, 600]) + line('ax', 44, 8, 44, 178) + [-50, 0, 50].map(v => line('ax', 40, Y(v), 44, Y(v)) + word(24, Y(v) + 4, String(v).replace('-', '−'), 'tk')).join('') + line('fit', 44, Y(-2.1), 312, Y(-2.1)) + line('null', 44, Y(-78.1), 312, Y(-78.1)) + line('null', 44, Y(73.9), 312, Y(73.9)) + D.map(([a, b]) => dot(X((a + b) / 2), Y(a - b), 4)).join('');
  return { svg: svg(340, 198, s + badge(1, 326, Y(-2.1)) + badge(2, 326, Y(73.9)) + badge(2, 326, Y(-78.1)) + badge(3, X(218.5) + 16, Y(-81) + 12)),
    lines: ['On average the two devices differ by only 2 L/min.', 'The limits of agreement: for a single person, one device can read 78 lower or 74 higher than the other. That is too much to swap them, although their correlation is 0.94.', 'One person, measured at 178 with one device and at 259 with the other.'],
    foot: 'Left to right: the mean of the two values. Up and down: their difference. Peak flow in L/min with a large and a small meter, 17 people (Bland and Altman, Lancet 1986).' };
}
function scale(T) {
  const Q = [['Exacting in my work', 0.6], ['Continue until all is perfect', 0.53], ['Do things by a plan', 0.53], ['Do things half-way', 0.51, 1], ['Waste my time', 0.41, 1]], X = v => 30 + v * 400;
  const s = Q.map(([n, v, back], i) => word(30, 14 + i * 36, T(n)) + box(X(0), 19 + i * 36, v * 400, 12, back ? 'pa' : 'sq') + line('null', X(0.3), 17 + i * 36, X(0.3), 35 + i * 36)).join('') + axis(X, 186, [0, 0.2, 0.4, 0.6]);
  return { svg: svg(340, 206, s + badge(1, X(0.3), 178) + badge(2, 12, 133) + badge(3, X(0.41) + 16, 169)),
    lines: ['Each bar shows how well a question goes together with the sum of the others. Left of this line, 0.30, it would fit poorly.', 'The two coloured questions ask the opposite. Turned around, all five give an alpha of 0.75, 95% CI 0.66 to 0.82. Without that, it would be −0.21.', 'This question fits the least, but alpha would not rise without it.'],
    foot: 'Five questions about working carefully, answered by 100 people in an online survey (bfi in the R package psychTools; Revelle et al., 2010).' };
}

export function drawStatsPictures(T) {
  return {
    'data-sheet': dataSheet(T), 'which-test': whichTest(T), describing: describing(T), 'sample-size': sampleSize(T), 'one-group': oneGroup(T), 'two-means': twoMeans(T), 'two-ranks': twoRanks(T), 'three-groups': threeGroups(T), percentages: percentages(T), 'before-after': beforeAfter(), 'yes-no-twice': yesNoTwice(T), repeated: repeated(T),
    relation: relation(), 'roc-curve': rocCurve(T), linear: linear(T), logistic: logistic(T), 'survival-curves': survivalCurves(T), 'cox-model': coxModel(T), 'raters-answers': ratersAnswers(T), 'raters-numbers': ratersNumbers(T), 'two-devices': twoDevices(), scale: scale(T),
  };
}
