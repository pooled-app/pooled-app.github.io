// The Statistics page's tests of agreement and questionnaires (kappa, ICC, Bland-Altman, Cronbach's alpha), and sample size: what stops them, their R and their plots.
// stats-models.js joins them to the models, so stats.js runs them the same way (README, "The Statistics page"). No page code here.
import { q, vec, num, lines, stop, isBlank, canGroup, NORMAL } from './stats.js';

export const AGREE = [
  { id: 'kappa', set: 'Agreement and questionnaires', name: 'Kappa', sub: 'raters who choose an answer', needs: { ms: 'answers' } },
  { id: 'icc', set: 'Agreement and questionnaires', name: 'Intraclass correlation (ICC)', sub: 'raters or repeats that give a number', needs: { ms: 'scores' } },
  { id: 'ba', set: 'Agreement and questionnaires', name: 'Bland-Altman', sub: 'two ways to measure the same thing', needs: { x: 'num', y: 'num' } },
  { id: 'alpha', set: 'Agreement and questionnaires', name: 'Cronbach’s alpha and omega', sub: 'do the questions of a scale belong together', needs: { ms: 'scores' } },
  { id: 'size', set: 'Plan a study', name: 'Sample size and power', sub: 'how many people you need', needs: {}, paper: 'plan', plan: true },
];
export const AGREE_KINDS = { kappa: ['agree', 'answers'], icc: ['raters'], ba: ['ba', 'same', 'qqr'], alpha: ['heat', 'drop'], size: ['power'] };
export const isAgree = id => AGREE.some(x => x.id === id);
// A column of plain numbers, whatever its kind: answers from 1 to 5 look like groups, and are the scores of a question.
export const isScore = c => c.type === 'number' || (['group', 'ordinal'].includes(c.type) && c.levels.length > 1 && c.cells.every((x, i) => isBlank(x) || (c.nums[i] !== null && Number(x) === c.nums[i])));
export const takes = (kind, c) => (kind === 'scores' ? isScore(c) : canGroup(c) || (c.type === 'number' && c.levels.length > 1 && c.levels.length < 13 && isScore(c) && c.nums.every(x => x === null || Number.isInteger(x))));
// How far apart two answers count: not at all, or by their order, if they have one. Ordered columns start with linear weights (Warrens 2012 on why not squared ones).
export const inSteps = list => list.length > 0 && list.every(c => c.type === 'ordinal' || isScore(c));
export const weightOf = (o, list) => (!inSteps(list) ? 'none' : o.weight || (list.every(c => c.type !== 'group') ? 'linear' : 'none'));
// The answers of all raters in one order: an answer that the first rater never gave stands after the one before it in the other's list.
function answersOf(list) {
  if (list.every(isScore)) return [...new Set(list.flatMap(c => c.levels))].sort((a, b) => a - b); const all = [...[...list].sort((a, b) => b.all.length - a.all.length)[0].all];
  for (const c of list) c.all.forEach((l, i) => { if (!all.includes(l)) all.splice(i ? all.indexOf(c.all[i - 1]) + 1 : 0, 0, l); }); return all;
}
const MOST = { kappa: 12, icc: 12, alpha: 60 };

export function prepareAgree(id, { cols, pick, o }) {
  const n = cols[0]?.cells.length || 0, all = Array.from({ length: n }, (_, i) => i), facts = {};
  if (id === 'ba') {
    const x = cols[pick.x], y = cols[pick.y]; if (x === y) return stop('Choose two different columns.'); const rows = all.filter(i => x.nums[i] !== null && y.nums[i] !== null); facts.used = rows.length; if (rows.length < 4) return stop('This needs at least 4 people with both values.');
    const percent = o.unit === 'percent'; if (percent && rows.some(i => x.nums[i] + y.nums[i] <= 0)) return stop('Differences in percent need values above 0.'); if (new Set(rows.map(i => +(x.nums[i] - y.nums[i]).toPrecision(12))).size < 2) return stop('Every difference is the same, so there is nothing to work out.');
    if (o.most !== undefined && o.most !== null && !(o.most > 0)) return stop('The largest acceptable difference must be above 0.'); facts.names = [x.name, y.name]; facts.percent = percent; return { parts: { x: { col: x }, y: { col: y } }, facts, opts: { percent } };
  }
  const list = (pick.ms || []).map(i => cols[i]).filter(Boolean), k = list.length, least = id === 'alpha' ? 3 : 2;
  if (k < least) return stop(id === 'alpha' ? 'Tick at least three questions.' : 'Tick at least two columns: one for each rater.'); if (k > MOST[id]) return stop('Tick {n} columns or fewer.', { n: MOST[id] });
  const names = facts.names = list.map(c => c.name);
  if (id === 'kappa') {
    const rows = all.filter(i => list.filter(c => !isBlank(c.cells[i])).length >= Math.min(k, k > 2 ? 2 : k)); facts.used = rows.length; if (rows.length < 4) return stop(k > 2 ? 'Fewer than 4 people were rated at least twice.' : 'Fewer than 4 people have a value in all these columns.');
    const seen = new Set(rows.flatMap(i => list.map(c => c.cells[i]).filter(x => !isBlank(x)))), ys = answersOf(list).filter(l => seen.has(l));
    if (ys.length < 2) return stop('Every rating is the same, so agreement beyond chance cannot be worked out.'); if (ys.length > 20) return stop('There are more than 20 different answers. For numbers, use the intraclass correlation.');
    if (k === 2 && !list[0].levels.some(l => list[1].levels.includes(l))) return stop('These columns have no answer in common, so they cannot be two ratings of the same thing.');
    Object.assign(facts, { ys, levels: names, weight: ys.length < 3 ? 'none' : weightOf(o, list), holes: rows.some(i => list.some(c => isBlank(c.cells[i]))) });
    return { parts: Object.fromEntries(list.map((c, i) => [`r${i + 1}`, { col: c, levels: ys }])), facts, opts: { k, weight: facts.weight }, keep: true };
  }
  const rows = all.filter(i => list.every(c => c.nums[i] !== null)); facts.used = rows.length; if (rows.length < 4) return stop('Fewer than 4 people have a value in all these columns.');
  if (id === 'icc') { if (rows.every(i => list.every(c => c.nums[i] === list[0].nums[rows[0]]))) return stop('Every value is the same, so there is nothing to compare.'); facts.levels = names; return { parts: Object.fromEntries(list.map((c, i) => [`r${i + 1}`, { col: c }])), facts, opts: { k } }; }
  const flat = list.find(c => new Set(rows.map(i => c.nums[i])).size < 2); if (flat) return stop('Everyone gave the same answer to “{name}”, so it says nothing about the scale. Untick it.', { name: flat.name }); if (rows.length <= k) return stop('There must be more people than questions: {n} people and {k} questions.', { n: rows.length, k });
  const values = rows.flatMap(i => list.map(c => c.nums[i])), low = o.low ?? Math.min(...values), high = o.high ?? Math.max(...values), back = list.map((c, i) => ((o.back || []).includes(c.name) ? i + 1 : 0)).filter(Boolean); if (back.length && (!(low < high) || values.some(x => x < low || x > high))) return stop('Some answers lie outside {low} to {high}, the lowest and highest answer you gave.', { low, high });
  facts.back = back; facts.range = [low, high]; return { parts: Object.fromEntries(list.map((c, i) => [`q${i + 1}`, { col: c }])), facts, opts: { k, back, low, high } };
}

// ---- the R
const LIMITS = `# 95% interval of kappa or alpha: Wilson's interval of the agreement, set against chance. v: how much the people differ in it.
# Partial agreement varies less than yes or no, so each person counts for more than one, up to a limit (found by simulation).
# The usual large-sample interval is too narrow for few people, and has no width when everyone agrees.
limits <- function(agree, chance, n, v, most) {
  n <- n * if (v > 1e-12) min(most, max(1, agree * (1 - agree) / v)) else 1; z <- qnorm(0.975)^2 / n
  pmax(-1, ((agree + z / 2 + c(-1, 1) * sqrt(z * agree * (1 - agree) + z^2 / 4)) / (1 + z) - chance) / (1 - chance))   # neither can be below -1
}`;
const COHEN = `# Two raters: Cohen's kappa. p: against no agreement beyond chance (Fleiss, Cohen and Everitt 1969)
cohen <- function(a, b, w, most) {
  both <- !is.na(a) & !is.na(b); a <- a[both]; b <- b[both]; n <- length(a); k <- nrow(w); pa <- tabulate(a, k) / n; pb <- tabulate(b, k) / n; each <- w[cbind(a, b)]; agree <- mean(each); chance <- sum(w * outer(pa, pb))
  if (n < 2 || chance > 1 - 1e-12) return(data.frame(n = n, same = mean(a == b), agree = agree, chance = chance, est = NA, lo = NA, hi = NA, p = NA))
  est <- (agree - chance) / (1 - chance); part <- each - (as.vector(w %*% pb)[a] + as.vector(pa %*% w)[b]) * (1 - est); ci <- limits(agree, chance, n, var(part), most); se <- sqrt((sum(outer(pa, pb) * (w - outer(as.vector(w %*% pb), as.vector(pa %*% w), "+"))^2) - chance^2) / n) / (1 - chance)
  data.frame(n = n, same = mean(a == b), agree = agree, chance = chance, est = est, lo = ci[1], hi = ci[2], p = 2 * pnorm(-abs(est / se)))
}`;
const KRIPPENDORFF = `# Three raters or more: Krippendorff's alpha, which copes with missing ratings
krippendorff <- function(counts, far) {
  counts <- counts[rowSums(counts) > 1, , drop = FALSE]; m <- rowSums(counts); all <- colSums(counts); N <- sum(all); far <- far(all); far <- far / max(far)
  apart <- rowSums((counts %*% far) * counts) / (m * (m - 1)); chance <- 1 - sum(far * outer(all, all)) / (N * (N - 1)); agree <- 1 - sum(m * apart) / N
  v <- sum(m * (1 - apart - agree)^2) / N; ci <- limits(agree, chance, length(m), v, 2); data.frame(n = length(m), agree = agree, chance = chance, est = (agree - chance) / (1 - chance), lo = ci[1], hi = ci[2])
}
unordered <- function(all) 1 - diag(length(all))
ordered_ <- function(all) outer(seq_along(all), seq_along(all), Vectorize(function(a, b) (sum(all[a:b]) - (all[a] + all[b]) / 2)^2))   # by the order of the answers`;
const ICC = `# The six forms of the intraclass correlation (Shrout and Fleiss 1979), with the intervals of McGraw and Wong 1996
icc <- function(x) {
  n <- nrow(x); k <- ncol(x); m <- mean(x); rows <- k * sum((rowMeans(x) - m)^2); cols <- n * sum((colMeans(x) - m)^2); all <- sum((x - m)^2)
  MSR <- rows / (n - 1); MSC <- cols / (k - 1); MSE <- max(0, all - rows - cols) / ((n - 1) * (k - 1)); MSW <- (all - rows) / (n * (k - 1)); few <- function(r) ifelse(r > -1 / (k - 1), k * r / (1 + (k - 1) * r), -1)
  one <- c((MSR - MSW) / (MSR + (k - 1) * MSW), { F <- MSR / MSW; f <- F / qf(0.975, n - 1, n * (k - 1)); g <- F * qf(0.975, n * (k - 1), n - 1); c((f - 1) / (f + k - 1), (g - 1) / (g + k - 1)) })
  same <- c((MSR - MSE) / (MSR + (k - 1) * MSE), { F <- MSR / MSE; f <- F / qf(0.975, n - 1, (n - 1) * (k - 1)); g <- F * qf(0.975, (n - 1) * (k - 1), n - 1); c((f - 1) / (f + k - 1), (g - 1) / (g + k - 1)) })
  r <- (MSR - MSE) / (MSR + (k - 1) * MSE + k * (MSC - MSE) / n); a <- k * r / (n * (1 - r)); b <- 1 + k * r * (n - 1) / (n * (1 - r)); v <- (a * MSC + b * MSE)^2 / ((a * MSC)^2 / (k - 1) + (b * MSE)^2 / ((n - 1) * (k - 1)))
  f <- qf(0.975, n - 1, v); g <- qf(0.975, v, n - 1); rest <- k * MSC + (k * n - k - n) * MSE; abs <- c(r, n * (MSR - f * MSE) / (f * rest + n * MSR), n * (g * MSR - MSE) / (rest + n * g * MSR))
  forms <- as.data.frame(rbind(one, abs, same, few(one), few(abs), few(same))); names(forms) <- c("est", "lo", "hi"); rownames(forms) <- NULL
  error <- sqrt(c(MSW, max(0, (MSC - MSE) / n) + MSE, MSE)); forms <- data.frame(id = c("1,1", "2,1", "3,1", "1,k", "2,k", "3,k"), forms, sem = c(error, error / sqrt(k))); forms[abs(forms$est - 1) < 1e-12, c("lo", "hi")] <- 1   # raters who always agree
  forms[2:4] <- lapply(forms[2:4], pmax, -1)   # below -1 the number has no meaning
  list(forms = forms, raters = c(F = MSC / MSE, df1 = k - 1, df2 = (n - 1) * (k - 1), p = pf(MSC / MSE, k - 1, (n - 1) * (k - 1), lower.tail = FALSE)))
}`;
const ALPHA = `# Cronbach's alpha, and McDonald's omega from one common factor (maximum likelihood)
alpha <- function(x) { k <- ncol(x); C <- cov(x); k / (k - 1) * (1 - sum(diag(C)) / sum(C)) }
factor1 <- function(x) tryCatch({ f <- factanal(x, 1); l <- f$loadings[, 1]; if (sum(l) < 0) l <- -l; s <- apply(x, 2, sd); list(load = l, omega = sum(l * s)^2 / (sum(l * s)^2 + sum(f$uniquenesses * s^2))) }, error = function(e) list(load = rep(NA, ncol(x)), omega = NA))`;
const POWER = `t_power <- function(ncp, df) { q <- qt(1 - alpha / sides, df); suppressWarnings(pt(q, df, ncp, lower.tail = FALSE) + if (sides == 2) pt(-q, df, ncp) else 0) }
z <- qnorm(1 - alpha / sides)`;
export const SHARED_AGREE = [LIMITS, COHEN, KRIPPENDORFF, ICC, ALPHA, POWER];

// What each plan needs. power: the chance to find the effect with n people in the first group; by: how many times the effect typed.
export const PLANS = {
  means: { two: true, at: 'n2 <- ceiling(ratio * n); t_power(by * effect / sd / sqrt(1 / n + 1 / n2), n + n2 - 2)', least: 2, effect: true },
  shares: { two: true, at: 'p <- p2 + by * (p1 - p2); if (p <= 0 || p >= 1) return(NA); n2 <- ceiling(ratio * n); k <- n2 / n; m <- (p + k * p2) / (1 + k)\n  s0 <- sqrt(m * (1 - m) * (1 + 1 / k)); s1 <- sqrt(p * (1 - p) + p2 * (1 - p2) / k); d <- abs(p - p2) * sqrt(n); pnorm((d - z * s0) / s1)', least: 2 },
  paired: { at: 't_power(by * effect / sd * sqrt(n), n - 1)', least: 2, effect: true },
  anova: { at: 'k <- length(means); ncp <- n * sum((by * (means - mean(means)))^2) / sd^2; pf(qf(1 - alpha, k - 1, k * (n - 1)), k - 1, k * (n - 1), ncp, lower.tail = FALSE)', least: 2 },
  corr: { at: 'r <- by * effect; if (r >= 1) return(NA); pnorm(atanh(r) * sqrt(n - 3) - z)', least: 4, effect: true },
  surv: { two: true, at: 'hr <- exp(by * log(effect)); n2 <- ceiling(ratio * n); events <- n * (1 - free^hr) + n2 * (1 - free); share <- n / (n + n2); pnorm(abs(log(hr)) * sqrt(events * share * (1 - share)) - z)', least: 2, effect: true },
  share: { exact: true }, mean: { exact: true },
};
export function plan(v) {
  const { goal, find } = v, X = PLANS[goal], need = (...k) => k.every(x => v[x] !== null && v[x] !== undefined), blank = stop('Fill in every box.'), inside = (x, a, b) => x > a && x < b, exact = !!X.exact;
  if (!need('alpha') || (!exact && find !== 'power' && !need('power')) || (find !== 'n' && !need('n'))) return blank; if (!inside(v.alpha, 0, 50) || (!exact && find !== 'power' && !inside(v.power, 50, 100))) return stop('The power must be between 50% and 100%, and the significance level between 0% and 50%.');
  if (find !== 'n' && !(Number.isInteger(v.n) && v.n >= (X.least || 2))) return stop('The number of people must be a whole number, {n} or more.', { n: X.least || 2 }); if (v.drop !== null && !(v.drop >= 0 && v.drop < 90)) return stop('The share who drop out must be between 0% and 90%.'); if (X.two && !(v.ratio > 0)) return stop('The ratio of the groups must be above 0.');
  const seek = find === 'effect', set = [`alpha <- ${v.alpha / 100}`, `sides <- ${v.sides === '1' && !exact && goal !== 'anova' ? 1 : 2}`]; let means = null;
  if (X.two) set.push(`ratio <- ${v.ratio}   # people in the second group for each one in the first`);
  if (['means', 'paired', 'anova', 'mean'].includes(goal)) { if (!need('sd')) return blank; if (v.sd <= 0) return stop('An SD must be above 0.'); set.push(`sd <- ${v.sd}`); }
  if (['means', 'paired'].includes(goal)) { if (!seek && !need('diff')) return blank; if (!seek && !v.diff) return stop('The difference must not be 0.'); set.push(`effect <- ${seek ? 'sd' : Math.abs(v.diff)}`); }
  if (goal === 'shares') { if (!need('p2')) return blank; if (seek) v = { ...v, p1: v.p2 < 50 ? (100 + v.p2) / 2 : v.p2 / 2 }; if (!need('p1')) return blank; if (![v.p1, v.p2].every(x => inside(x, 0, 100))) return stop('A percentage must be above 0 and below 100.'); if (v.p1 === v.p2) return stop('The two percentages must differ.'); set.push(`p1 <- ${v.p1 / 100}; p2 <- ${v.p2 / 100}`); }
  if (goal === 'anova') { means = v.means; if (means.length < 3) return stop('Type the expected mean of each group, three or more.'); if (new Set(means).size < 2) return stop('The expected means must differ.'); set.push(`means <- ${vec(means)}`); }
  if (goal === 'corr') { if (!seek && !need('r')) return blank; if (!seek && !(Math.abs(v.r) > 0 && Math.abs(v.r) < 1)) return stop('The correlation must be between −1 and 1, and not 0.'); set.push(`effect <- ${seek ? 1 : Math.abs(v.r)}`); }
  if (goal === 'surv') { if (!need('free') || (!seek && !need('hr'))) return blank; if (!inside(v.free, 0, 100)) return stop('A percentage must be above 0 and below 100.'); if (!seek && !(v.hr > 0 && v.hr !== 1)) return stop('The hazard ratio must be above 0, and not 1.'); set.push(`free <- ${v.free / 100}   # still free of the event in the control group at the end`, `effect <- ${seek ? 'exp(-1)' : v.hr}`); }
  if (exact && find === 'n') { if (!need('wide')) return blank; if (!(v.wide > 0)) return stop('The margin of error must be above 0.'); if (goal === 'share' && v.wide >= 50) return stop('The margin of error must be below 50 percentage points.'); set.push(`wide <- ${goal === 'share' ? v.wide / 100 : v.wide}   # the interval reaches this far to each side`); }
  if (goal === 'share') { if (!need('p')) return blank; if (!inside(v.p, 0, 100)) return stop('A percentage must be above 0 and below 100.'); if (v.pop !== null && !(Number.isInteger(v.pop) && v.pop > 1 && (find === 'n' || v.pop > v.n))) return stop('The size of the whole population must be a whole number above the number of people.'); set.push(`p <- ${v.p / 100}`, `population <- ${v.pop ?? 'Inf'}`); }
  if (find !== 'n') set.push(`n <- ${v.n}`); else if (!exact) set.push(`power <- ${v.power / 100}`); if (seek) set.push(`power <- ${v.power / 100}`);
  return { code: set.join('\n'), facts: { goal, find, means, ...v, used: 0, names: [''] }, opts: { goal, find, drop: (v.drop || 0) / 100, groups: means?.length, grouped: !exact } };
}

export const agreeBody = {
  kappa: (raw, o) => ({ code: lines(`x <- as.matrix(data.frame(lapply(d, as.integer))); x <- x[rowSums(!is.na(x)) > 1, , drop = FALSE]; k <- nlevels(d$r1)`, `weight <- ${o.weight === 'none' ? 'diag(k)   # only the same answer agrees' : `1 - (abs(outer(1:k, 1:k, "-")) / (k - 1))${o.weight === 'squared' ? '^2' : ''}   # an answer next to it agrees in part (${o.weight} weights)`}`, LIMITS, COHEN,
    `at <- t(combn(ncol(x), 2)); pairs <- data.frame(i = at[, 1], j = at[, 2], do.call(rbind, lapply(seq_len(nrow(at)), function(r) cohen(x[, at[r, 1]], x[, at[r, 2]], weight, ${{ none: 1, linear: 2, squared: 3 }[o.weight]}))))
counts <- t(apply(x, 1, tabulate, nbins = k)); rated <- rowSums(counts); share <- colSums(counts) / sum(counts)
answers <- data.frame(answer = levels(d$r1), n = colSums(counts), share = share, agree = colSums(counts * (counts - 1)) / colSums(counts * (rated - 1)))   # of the pairs of ratings with this answer, how many agree
same <- mean(rowSums(counts * (counts - 1)) / (rated * (rated - 1))); each <- colMeans(counts / rated); by_chance <- sum(each * (1 - each)) / (k - 1); ac1 <- (same - by_chance) / (1 - by_chance)   # Gwet's AC1`,
    o.k > 2 && lines(KRIPPENDORFF, `overall <- krippendorff(counts, ${o.weight === 'none' ? 'unordered' : 'ordered_'})
full <- counts[rated == ncol(x), , drop = FALSE]; if (nrow(full) > 1) { each <- (rowSums(full^2) - ncol(x)) / (ncol(x) * (ncol(x) - 1)); by <- sum((colSums(full) / sum(full))^2); fleiss <- data.frame(n = nrow(full), est = (mean(each) - by) / (1 - by), t(setNames(limits(mean(each), by, nrow(full), mean((each - mean(each))^2), 2), c("lo", "hi")))) } else fleiss <- NULL`)),
  out: `list(n = nrow(x), pairs = pairs, answers = answers, same = same, ac1 = ac1${o.k > 2 ? ', overall = overall, fleiss = fleiss' : ', table = unname(split(table(d$r1, d$r2), 1:k))'})`, show: `${o.k > 2 ? 'overall; fleiss; ' : 'table(d$r1, d$r2); '}pairs; answers; ac1` }),

  icc: (raw, o) => ({ code: lines('x <- as.matrix(d)', ICC, 'result <- icc(x)', `raters <- data.frame(mean = colMeans(x), sd = apply(x, 2, sd)); rownames(raters) <- NULL`), out: 'list(n = nrow(x), sd = sd(x), forms = result$forms, test = as.list(result$raters), raters = raters)', show: 'result; raters' }),

  ba: (raw, o) => ({ code: lines(`mid <- (d$x + d$y) / 2; gap <- ${o.percent ? '100 * (d$x - d$y) / mid' : 'd$x - d$y'}; n <- length(gap); s <- sd(gap); t <- qt(0.975, n - 1)
bias <- mean(gap) + c(0, -1, 1) * t * s / sqrt(n); reach <- qnorm(0.975)
half <- t * s * sqrt(1 / n + reach^2 / (2 * (n - 1)))   # interval of a limit of agreement (Bland and Altman 1999)
low <- mean(gap) - reach * s + c(0, -1, 1) * half; high <- mean(gap) + reach * s + c(0, -1, 1) * half
fit <- lm(gap ~ 1); level <- function(y) { m <- summary(lm(y ~ mid))$coefficients; if (nrow(m) < 2) c(NA, NA) else unname(m[2, c(1, 4)]) }
trend <- level(gap); widening <- level(abs(resid(lm(gap ~ mid))))   # does the difference, or its spread, grow with the size of the value?`, NORMAL, 'shapiro <- normal(gap)'),
  out: `three <- function(v) as.list(setNames(v, c("est", "lo", "hi"))); list(n = n, sd = s, bias = three(bias), low = three(low), high = three(high), trend = list(b = trend[1], p = trend[2]), widening = list(b = widening[1], p = widening[2]), outside = sum(gap < low[1] | gap > high[1]), shapiro = shapiro, spread = sd(mid), means = c(mean(d$x), mean(d$y)))`, show: 'bias; low; high; trend; widening; shapiro' }),

  alpha: (raw, o) => ({ code: lines(`x <- as.matrix(d)${o.back.length ? `; back <- ${vec(o.back)}; x[, back] <- ${num(o.low)} + ${num(o.high)} - x[, back]   # questions that ask the opposite` : ''}`, `n <- nrow(x); k <- ncol(x)`, ALPHA, `whole <- alpha(x); ends <- 1 - (1 - whole) * qf(c(0.975, 0.025), n - 1, (n - 1) * (k - 1))   # Feldt's interval
one <- factor1(x); R <- cor(x); between <- R[lower.tri(R)]
items <- do.call(rbind, lapply(1:k, function(i) data.frame(mean = mean(x[, i]), sd = sd(x[, i]), rest = suppressWarnings(cor(x[, i], rowSums(x[, -i, drop = FALSE]))), load = one$load[[i]], drop = alpha(x[, -i, drop = FALSE]), omega = if (k > 3) factor1(x[, -i])$omega else NA)))
at <- t(combn(k, 2)); pairs <- data.frame(i = at[, 1], j = at[, 2], r = R[at])
total <- rowMeans(x)`), out: 'list(n = n, alpha = whole, lo = ends[1], hi = ends[2], omega = one$omega, items = items, between = list(mean = mean(between), min = min(between), max = max(between)), total = list(mean = mean(total), sd = sd(total)))', show: 'c(alpha = whole, lower = ends[1], upper = ends[2], omega = one$omega); items; R' }),

  size: (raw, o) => {
    const X = PLANS[o.goal], round = `recruit <- function(n) ceiling(n / ${1 - o.drop} - 1e-9)   # with those who drop out`;
    if (X.exact) {
      const share = o.goal === 'share', from = share ? 'n <- z^2 * p * (1 - p) / w^2; ceiling(n / (1 + (n - 1) / population) - 1e-9)' : 'ceiling((z * sd / w)^2 - 1e-9)', margin = share ? 'z * sqrt(p * (1 - p) / n * if (is.finite(population)) (population - n) / (population - 1) else 1)' : 'z * sd / sqrt(n)';
      return { code: lines('z <- qnorm(1 - alpha / 2)', `people <- function(w) { ${from} }   # for a margin of error of w to each side`, `margin_at <- function(n) ${margin}`, round, o.find === 'n' ? 'n <- people(wide)' : 'wide <- margin_at(n)', 'more <- data.frame(wide = wide * c(2, 1.5, 1, 0.75, 0.5)); more$n <- sapply(more$wide, people); more$all <- recruit(more$n)'), out: 'list(n = n, all = recruit(n), wide = wide, more = more)', show: 'c(people = n, recruit = recruit(n), margin = wide); more' };
    }
    const second = X.two ? 'ceiling(ratio * n)' : o.goal === 'anova' ? `${o.groups - 1} * n` : '0';
    return { code: lines(POWER, `power_at <- function(n, by = 1) { ${X.at} }`, `people <- function(power, by = 1) {   # the fewest in the first group
  high <- ${X.least}; while (isTRUE(power_at(high, by) < power - 1e-6) && high < 1e7) high <- 2 * high; low <- max(${X.least}, high / 2)
  while (low < high) { mid <- floor((low + high) / 2); if (power_at(mid, by) > power - 1e-6) high <- mid else low <- mid + 1 }; if (high >= 1e7) NA else high
}`, `others <- function(n) ${second}   # people in the other ${o.goal === 'anova' ? 'groups' : 'group'}`, round,
    o.find === 'n' ? 'n <- people(power); times <- 1' : o.find === 'power' ? 'times <- 1' : `times <- tryCatch(uniroot(function(by) power_at(n, by) - power, c(1e-6, ${o.goal === 'corr' ? '1 - 1e-9' : '1'}), extendInt = ${o.goal === 'corr' ? '"no"' : '"upX"'}, tol = 1e-10)$root, error = function(e) NA)   # the smallest effect, in units of the one above`,
    'more <- data.frame(power = c(0.8, 0.85, 0.9, 0.95)); more$n <- sapply(more$power, people, by = times); more$other <- others(more$n)', o.goal === 'surv' && 'events <- function(n, by = times) ceiling(n * (1 - free^exp(by * log(effect))) + ceiling(ratio * n) * (1 - free) - 1e-9)'),
    out: `one <- ${o.goal === 'anova' ? `${o.groups} * recruit(n)` : 'recruit(n) + recruit(others(n))'}; more$all <- ${o.goal === 'anova' ? `${o.groups} * recruit(more$n)` : 'recruit(more$n) + recruit(others(more$n))'}\nlist(n = n, other = others(n), first = recruit(n), second = ${o.goal === 'anova' ? 'recruit(n)' : 'recruit(others(n))'}, all = one, power = power_at(n, times), times = times, more = more${o.goal === 'surv' ? ', events = events(n), hr = exp(times * log(effect))' : ''}${o.goal === 'anova' ? ', f = sqrt(mean((means - mean(means))^2)) / sd' : ''})`,
    show: `c(first_group = n, others = others(n), power = power_at(n, times)${o.find === 'effect' ? ', effect = ' + (o.goal === 'surv' ? 'exp(times * log(effect))' : 'times * effect') : ''}); more${o.goal === 'surv' ? '; events(n)' : ''}` };
  },
};

// ---- the plots. Each gives [what to work out first, the plot, what to do after], as in stats-models.js
export function agreePlots(p, { fill, c1, c2, wrap, many }) {
  const k = (p.levels || p.names || []).length, rough = PLANS[p.goal]?.exact, hundred = p.goal === 'share' ? '100 * ' : '', pale = 'scale_fill_gradient(low = "#f4f4f4", high = ' + c1 + ', guide = "none")', name = vec(p.levels || p.names || [], q);
  return {
    agree: () => (k > 2
      ? [`name <- ${name}; cells <- data.frame(x = factor(name[pairs$i], levels = name), y = factor(name[pairs$j], levels = rev(name)), r = pairs$est)`, lines('ggplot(cells, aes(x, y, fill = pmax(0, r))) + geom_tile(colour = "white", linewidth = 1) + geom_text(aes(label = sprintf("%.2f", r), colour = r > 0.6), size = 4) +', '  scale_fill_gradient(low = "#f4f4f4", high = ' + c1 + ', limits = c(0, 1), guide = "none") + scale_colour_manual(values = c("#222222", "white"), guide = "none") +', `  ${wrap} + scale_y_discrete(labels = scales::label_wrap(16))`)]
      : ['cells <- as.data.frame(table(d$r2, d$r1)); names(cells) <- c("x", "y", "n"); cells$y <- factor(cells$y, levels = rev(levels(cells$x))); cells$same <- as.character(cells$x) == as.character(cells$y)', lines(`ggplot(cells, aes(x, y, fill = n)) + geom_tile(colour = "white", linewidth = 1) + geom_tile(data = cells[cells$same, ], colour = "#222222", linewidth = 0.8, width = 0.96, height = 0.96) + geom_text(aes(label = n, colour = n > 0.6 * max(n)), size = 4.4) +`, `  ${pale} + scale_colour_manual(values = c("#222222", "white"), guide = "none") + ${wrap} + scale_y_discrete(labels = scales::label_wrap(16))`)]),
    answers: () => [`name <- ${name}; seen <- do.call(rbind, lapply(seq_along(name), function(i) data.frame(by = name[i], y = levels(d$r1), share = 100 * as.vector(prop.table(table(d[[i]])))))); seen$by <- factor(seen$by, levels = name); seen$y <- factor(seen$y, levels = levels(d$r1))`, lines('ggplot(seen, aes(y, share, fill = by)) + geom_col(position = position_dodge(0.8), width = 0.76) +', `  scale_fill_manual(name = NULL, values = ${fill(k)}, labels = scales::label_wrap(24)) + scale_y_continuous(expand = expansion(c(0, 0.08))) + ${wrap}`)],
    raters: () => [`name <- ${name}; place <- rank(rowMeans(x), ties.method = "first"); seen <- data.frame(who = rep(place, ncol(x)), by = factor(rep(seq_along(name), each = nrow(x)), labels = name), y = as.vector(x))`, lines('ggplot(seen, aes(who, y)) + geom_line(aes(group = who), colour = "#b0b0b0", linewidth = 0.5) +', `  geom_point(aes(colour = by), size = 2, alpha = ${many ? 0.4 : 0.85}) + scale_colour_manual(name = NULL, values = ${fill(k)}, labels = scales::label_wrap(24)) + scale_x_continuous(breaks = function(l) unique(round(pretty(l))))`)],
    ba: () => [`ends <- data.frame(y = c(low[1], bias[1], high[1]), lo = c(low[2], bias[2], high[2]), hi = c(low[3], bias[3], high[3])); ends$text <- paste0(c("\\u22121.96 SD: ", "", "+1.96 SD: "), sprintf(paste0("%.", max(0, 2 - floor(log10(s))), "f"), ends$y))`, lines('ggplot(data.frame(mid, gap), aes(mid, gap)) + geom_rect(data = ends, aes(xmin = -Inf, xmax = Inf, ymin = lo, ymax = hi), inherit.aes = FALSE, fill = ' + c2 + ', alpha = 0.12) +', `  geom_hline(yintercept = 0, colour = "#8c8c8c", linewidth = 0.4) + geom_hline(data = ends, aes(yintercept = y), colour = ${c2}, linewidth = 0.8, linetype = c("dashed", "solid", "dashed")) + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.75}) +`, '  geom_text(data = ends, aes(x = Inf, y = y, label = text), inherit.aes = FALSE, hjust = 1.04, vjust = -0.5, size = 3.6, colour = "#222222") + scale_y_continuous(expand = expansion(0.1))')],
    same: () => ['ends <- range(c(d$x, d$y))', `ggplot(d, aes(x, y)) + geom_abline(slope = 1, intercept = 0, colour = "#8c8c8c", linetype = "dashed") + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.75}) + coord_equal(xlim = ends, ylim = ends)`],
    drop: () => [`name <- ${vec(p.names || [], q)}; seen <- data.frame(name = factor(name, levels = rev(name)), a = items$drop)`, `ggplot(seen, aes(a, name)) + geom_vline(xintercept = whole, colour = ${c2}, linetype = "dashed", linewidth = 0.8) + geom_segment(aes(x = whole, xend = a, yend = name), colour = "#b0b0b0") + geom_point(colour = ${c1}, size = 3) + scale_y_discrete(labels = scales::label_wrap(28))`],
    power: () => (rough
      ? ['ns <- unique(round(exp(seq(log(max(5, n / 5)), log(if (exists("population") && is.finite(population)) min(population - 1, 4 * n) else 4 * n), length.out = 80)))); seen <- data.frame(n = ns, y = sapply(ns, margin_at))', `ggplot(seen, aes(n, ${hundred}y)) + geom_line(colour = ${c1}, linewidth = 1) + annotate("segment", x = n, xend = n, y = 0, yend = ${hundred}margin_at(n), colour = "#8c8c8c", linetype = "dashed") + annotate("point", x = n, y = ${hundred}margin_at(n), colour = ${c1}, size = 3) + scale_y_continuous(limits = c(0, NA), expand = expansion(c(0, 0.06)))`]
      : [`most <- max(c(2 * n, more$n[3]), na.rm = TRUE); ns <- unique(round(seq(${PLANS[p.goal]?.least || 2}, most, length.out = 70))); by <- times * c(0.8, 1, 1.2)
says <- ${{ means: 'by * effect', paired: 'by * effect', corr: 'by * effect', surv: 'exp(by * log(effect))', shares: '100 * abs(by * (p1 - p2))', anova: 'by * sqrt(mean((means - mean(means))^2)) / sd' }[p.goal]}; says <- ${p.goal === 'shares' ? 'paste0(signif(says, 3), "%")' : 'as.character(signif(says, 3))'}
seen <- do.call(rbind, lapply(1:3, function(i) data.frame(all = ns + others(ns), y = 100 * sapply(ns, power_at, by = by[i]), by = factor(i, levels = 1:3, labels = says)))); seen <- seen[!is.na(seen$y), ]; now <- 100 * power_at(n, times)`, lines('ggplot(seen, aes(all, y, colour = by, linetype = by)) + geom_hline(yintercept = now, colour = "#b0b0b0", linewidth = 0.4) + geom_line(linewidth = 1) +', `  annotate("point", x = n + others(n), y = now, colour = "#222222", size = 3) + scale_colour_manual(values = ${fill(3)}[c(2, 1, 3)]) + scale_linetype_manual(values = c("dashed", "solid", "dotted")) + scale_y_continuous(limits = c(0, 100), breaks = seq(0, 100, 20), expand = expansion(c(0, 0.03)))`)]),
  };
}
