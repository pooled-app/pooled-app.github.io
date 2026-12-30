// The Statistics page's models: regression, partial correlation, repeated measures, survival and ROC. What stops them, their R and their plots.
// stats.js lists them with the other tests and runs them the same way (README, "The Statistics page"). No page code here.
import { q, vec, num, lines, stop, isBlank, pair, wideNames, NORMAL } from './stats.js';
import { AGREE, AGREE_KINDS, SHARED_AGREE, isAgree, prepareAgree, agreeBody, agreePlots } from './stats-agree.js';

export const MODELS = [
  { id: 'pcor', set: 'Look for a relation', name: 'Partial correlation', sub: 'a relation, adjusted for others', needs: { x: 'num', y: 'num', zs: 'terms' } },
  { id: 'roc', set: 'Look for a relation', name: 'ROC curve', sub: 'how well a measurement tells two groups apart', needs: { x: 'rank', y: 'grp' } },
  { id: 'lin', set: 'Several predictors together', name: 'Linear regression', sub: 'the outcome is a number', needs: { y: 'num', x1: 'terms', x2: 'terms?', x3: 'terms?' } },
  { id: 'logit', set: 'Several predictors together', name: 'Logistic regression', sub: 'the outcome is yes or no', needs: { y: 'grp', x1: 'terms', x2: 'terms?', x3: 'terms?' } },
  { id: 'cox', set: 'Several predictors together', name: 'Cox regression', sub: 'the outcome is the time to an event', needs: { time: 'num', event: 'grp', x1: 'terms', x2: 'terms?', x3: 'terms?' } },
  { id: 'rm', set: 'Before and after', name: 'Repeated-measures ANOVA', sub: 'the same people three times or more', needs: { ms: 'nums', g: 'grp?' } },
  { id: 'km', set: 'Time to an event', name: 'Survival curves', sub: 'Kaplan-Meier and the log-rank test', needs: { time: 'num', event: 'grp', g: 'grp?' } },
  ...AGREE,
];
export const isModel = id => MODELS.some(m => m.id === id);
// The keys of `needs` that take a list of columns. The three blocks of a regression are added one after the other.
export const LISTS = ['zs', 'ms', 'x1', 'x2', 'x3'], BLOCKS = ['x1', 'x2', 'x3'];
export const packagesOf = (id, kind) => [...(id === 'km' || id === 'cox' ? ['survival'] : []), ...(kind ? ['ggplot2'] : []), ...(['surv', 'fell'].includes(kind) ? ['patchwork'] : [])];
export const MODEL_KINDS = { pcor: ['partial'], roc: ['roc', 'spread'], lin: ['emm', 'rvf', 'qqr', 'cook'], logit: ['odds', 'emm', 'roc'], cox: ['odds', 'ph'], rm: ['course', 'people', 'qqr'], km: ['surv', 'fell'], ...AGREE_KINDS };

// ---- which rows and columns, and what stops the model. → { stop } or { parts, facts, opts }
const BIG = 12;
// ref: the group that the others are compared with, by the name of its column.
const terms = (lists, o, rows) => lists.flatMap((l, block) => l.map(col => {
  if (col.type === 'number') return { name: col.name, col, block, levels: null };
  const levels = col.levels.filter(l => rows.some(i => col.cells[i] === l)), ref = levels.includes(o.ref?.[col.name]) ? o.ref[col.name] : pair(levels)[1];
  return { name: col.name, col, block, levels: [ref, ...levels.filter(l => l !== ref)] };
}));
export function prepare(id, { cols, pick, o }) {
  if (isAgree(id)) return prepareAgree(id, { cols, pick, o });
  const at = k => cols[pick[k]], several = k => (pick[k] || []).map(i => cols[i]).filter(Boolean), n = cols[0]?.cells.length || 0;
  const has = c => i => (c.type === 'number' ? c.nums[i] !== null : !isBlank(c.cells[i])), score = c => i => c.nums[i] !== null, facts = {}, all = Array.from({ length: n }, (_, i) => i);
  const flat = (c, rows) => new Set(rows.map(i => (c.type === 'number' ? c.nums[i] : c.cells[i]))).size < 2;
  const single = { x: at('x'), y: at('y'), time: at('time'), event: at('event'), g: at('g') };
  if (id === 'rm') {
    const list = several('ms'); if (list.length < 3) return stop('Tick at least three columns: the same measurement at different times.'); if (list.length > BIG) return stop('Tick {n} columns or fewer.', { n: BIG });
    const g = single.g, rows = all.filter(i => list.every(c => score(c)(i)) && (!g || has(g)(i))); facts.used = rows.length;
    const levels = g ? g.levels.filter(l => rows.some(i => g.cells[i] === l)) : null; if (g && levels.length < 2) return stop('There is only one group with values.'); const small = levels?.find(l => rows.filter(i => g.cells[i] === l).length < 2); if (small !== undefined) return stop('The group “{g}” has fewer than 2 values.', { g: small });
    if (rows.length - (levels?.length || 1) < list.length - 1 || rows.length < 3) return stop('There are too few people with every value for this many columns.');
    if (levels) { const c = pair(levels)[1]; if (levels.length === 2) levels.sort((a, b) => (a === c) - (b === c)); }
    const named = wideNames(list.map(c => c.name)); Object.assign(facts, { times: named.groups.every(x => /^\d+$/.test(x)) ? list.map(c => c.name) : named.groups, levels, by: g?.name }); const names = Object.fromEntries(list.map((c, i) => [`t${i + 1}`, { col: c }]));
    return { parts: { ...names, ...(g && { g: { col: g, levels } }) }, facts, opts: { k: list.length, grouped: !!g } };
  }
  if (id === 'roc') {
    if (single.x === single.y) return stop('Choose two different columns.'); const rows = all.filter(i => score(single.x)(i) && has(single.y)(i)), said = single.y.levels.filter(l => rows.some(i => single.y.cells[i] === l)); facts.used = rows.length;
    if (said.length < 2) return stop('The outcome is the same for everyone, so there is nothing to compare.'); if (said.length > 2) return stop('The outcome needs exactly two answers. “{name}” has {n}.', { name: single.y.name, n: said.length });
    const event = said.includes(o.event) ? o.event : pair(said)[0], ys = [said.find(l => l !== event), event]; if (ys.some(l => rows.filter(i => single.y.cells[i] === l).length < 2)) return stop('Each of the two answers needs at least 2 people.'); if (flat(single.x, rows)) return stop('Every value is the same, so there is nothing to compare.');
    Object.assign(facts, { ys: [event, ys[0]], name: single.x.name }); return { parts: { x: { col: single.x }, y: { col: single.y, levels: ys } }, facts, opts: { cut: o.cut } };
  }
  if (id === 'km') {
    const { time, event, g } = single; if (new Set([time, event, g].filter(Boolean)).size < (g ? 3 : 2)) return stop('Choose two different columns.');
    const rows = all.filter(i => score(time)(i) && has(event)(i) && (!g || has(g)(i))), t = followed(rows, time, event, o, facts); if (t.stop) return t; const levels = g ? g.levels.filter(l => rows.some(i => g.cells[i] === l)) : null; if (g && levels.length < 2) return stop('There is only one group with values.');
    if (levels?.length === 2) { const c = levels.includes(o.second) ? o.second : pair(levels)[1]; levels.sort((a, b) => (a === c) - (b === c)); } Object.assign(facts, { levels, by: g?.name });
    return { parts: { time: { col: time }, event: { col: event, levels: t.levels }, ...(g && { g: { col: g, levels } }) }, facts, opts: { grouped: !!g, k: levels?.length || 1, times: o.times || [] } };
  }
  // ---- the regressions and the partial correlation: one set of rows for every block, so that the models can be compared
  const lists = (id === 'pcor' ? ['zs'] : BLOCKS).map(several), chosen = lists.flat(), firm = (id === 'pcor' ? ['x', 'y'] : id === 'cox' ? ['time', 'event'] : ['y']).map(k => single[k]);
  if (new Set([...firm, ...chosen]).size < firm.length + chosen.length) return stop('A column can stand in the model only once.'); if (!chosen.length) return stop(id === 'pcor' ? 'Add at least one column to adjust for.' : 'Add at least one predictor.');
  const rows = all.filter(i => [...firm, ...chosen].every(c => has(c)(i))); facts.used = rows.length; if (rows.length < 4) return stop('Fewer than 4 people have a value in all these columns.');
  const list = terms(lists.filter(l => l.length), o, rows), same = [...(id === 'pcor' ? firm : []), ...chosen].find(c => flat(c, rows)); if (same) return stop('Every value of “{name}” is the same among the people used, so it cannot be in the model.', { name: same.name });
  const size = list.reduce((k, x) => k + (x.levels ? x.levels.length - 1 : 1), 0); if (rows.length < size + 3) return stop('There are too few people for this many columns: {n} people and {k} estimates.', { n: rows.length, k: size + 1 });
  const parts = {}; Object.assign(facts, { terms: list.map(({ name, levels, block }) => ({ name, levels, block })), size });
  if (id === 'pcor') Object.assign(parts, { x: { col: single.x }, y: { col: single.y } });
  if (id === 'lin') { if (flat(single.y, rows)) return stop('Every value is the same, so there is nothing to compare.'); parts.y = { col: single.y }; }
  if (id === 'logit') {
    const said = single.y.levels.filter(l => rows.some(i => single.y.cells[i] === l)); if (said.length < 2) return stop('The outcome is the same for everyone, so there is nothing to compare.'); if (said.length > 2) return stop('The outcome needs exactly two answers. “{name}” has {n}.', { name: single.y.name, n: said.length });
    const event = said.includes(o.event) ? o.event : pair(said)[0]; facts.ys = [event, said.find(l => l !== event)]; parts.y = { col: single.y, levels: [facts.ys[1], event] };
  }
  if (id === 'cox') { const t = followed(rows, single.time, single.event, o, facts); if (t.stop) return t; Object.assign(parts, { time: { col: single.time }, event: { col: single.event, levels: t.levels } }); }
  list.forEach((x, i) => { parts[`${id === 'pcor' ? 'z' : 'x'}${i + 1}`] = { col: x.col, ...(x.levels && { levels: x.levels }) }; });
  return { parts, facts, opts: { terms: facts.terms, alone: o.alone !== false, cut: o.cut } };
}
// Times and the answer that says the event happened. Every other answer counts as "not until then" (censored).
function followed(rows, time, event, o, facts) {
  const said = event.levels.filter(l => rows.some(i => event.cells[i] === l)); if (rows.some(i => time.nums[i] < 0)) return stop('A time cannot be below 0.');
  const yes = said.includes(o.event) ? o.event : happened(said); if (!said.length || !rows.some(i => event.cells[i] === yes)) return stop('Nobody had the event, so there is nothing to estimate.');
  facts.ys = [yes, ...said.filter(l => l !== yes)]; facts.time = time.name; facts.event = event.name; return { levels: facts.ys };
}
const HAPPENED = /(?<!\p{L})(dead|died|death|deceased|event|relapsed?|recurr(ed|ence)|progress(ed|ion)|failed|yes|true|1|öldü|ölüm|ölen|ex|nüks|evet|var|توفي|توفيت|وفاة|متوفى|انتكاس|نعم)(?!\p{L})/iu;
export const happened = levels => (levels.length === 2 && levels.includes('1') && levels.includes('2') ? '2' : levels.find(l => HAPPENED.test(l)) ?? pair(levels)[0]);   // 1 and 2: alive and dead, as in R's own data

// ---- the R
const ESTIMATES = `# Each coefficient with its 95% confidence interval
estimates <- function(fit) {
  b <- coef(fit); se <- sqrt(diag(vcov(fit))); df <- if (class(fit)[1] == "lm") df.residual(fit) else Inf; half <- qt(0.975, df) * se
  data.frame(b = b, lo = b - half, hi = b + half, se = se, t = b / se, p = 2 * pt(-abs(b / se), df))
}`;
const VIF = `# Variance inflation: how much the columns repeat each other. For a column with several groups the generalised factor (Fox and Monette 1992), per estimate
vif <- function(v, of) tryCatch({ r <- cov2cor(v)
  sapply(unique(of), function(k) { i <- of == k; if (all(i)) 1 else (det(r[i, i, drop = FALSE]) * det(r[!i, !i, drop = FALSE]) / det(r))^(1 / sum(i)) }) }, error = function(e) rep(NA, length(unique(of))))`;
const ADJUSTED = `# Outcome adjusted for the other columns of the model: numbers at their mean, each group of a column counted the same
adjusted <- function(fit, k) {
  at <- lapply(d[labels(terms(fit))], function(v) if (is.factor(v)) rep(1 / nlevels(v), nlevels(v) - 1) else mean(v))
  v <- d[[labels(terms(fit))[k]]]; rows <- if (is.factor(v)) rbind(0, diag(nlevels(v) - 1)) else cbind(seq(min(v), max(v), length.out = 60))
  L <- t(apply(rows, 1, function(r) { at[[k]] <- r; c(1, unlist(at)) })); est <- as.vector(L %*% coef(fit)); half <- qt(0.975, if (class(fit)[1] == "lm") df.residual(fit) else Inf) * sqrt(rowSums((L %*% vcov(fit)) * L))
  back <- if (class(fit)[1] == "lm") identity else plogis
  data.frame(x = if (is.factor(v)) factor(levels(v), levels(v)) else rows[, 1], est = back(est), lo = back(est - half), hi = back(est + half))
}`;
const ROC = `# The ROC curve. Its area with the interval of DeLong, DeLong and Clarke-Pearson (1988)
roc <- function(x, event) {
  a <- x[event]; b <- x[!event]; m <- length(a); n <- length(b); r <- rank(c(a, b)); ra <- r[seq_len(m)]; rb <- r[-seq_len(m)]
  area <- (sum(ra) - m * (m + 1) / 2) / m / n; se <- sqrt(var((ra - rank(a)) / n) / m + var((rb - rank(b)) / m) / n); ci <- pmin(1, pmax(0, area + c(-1, 1) * qnorm(0.975) * se))
  cut <- c(sort(unique(x)), Inf)   # at each cut-off: positive when the value is this high or higher
  points <- data.frame(cut = cut, sens = 1 - findInterval(cut, sort(a), left.open = TRUE) / m, spec = findInterval(cut, sort(b), left.open = TRUE) / n)
  list(area = area, se = se, lo = ci[1], hi = ci[2], p = 2 * pnorm(-abs(area - 0.5) / se), points = points)
}`;
const WILSON = `wilson <- function(x, n) if (n == 0) c(NA, NA, NA) else c(x / n, suppressWarnings(prop.test(x, n, correct = FALSE))$conf.int)
# What a cut-off gives: counts, sensitivity, specificity, predictive values and accuracy, with Wilson's intervals
judge <- function(positive, event) {
  tp <- sum(positive & event); fp <- sum(positive & !event); fn <- sum(!positive & event); tn <- sum(!positive & !event)
  list(tp = tp, fp = fp, fn = fn, tn = tn, sens = wilson(tp, tp + fn), spec = wilson(tn, tn + fp), ppv = wilson(tp, tp + fp), npv = wilson(tn, tn + fn), acc = wilson(tp + tn, length(event)))
}`;
const LISTED = 'listed <- function(x) lapply(x, function(v) if (length(v) > 1) as.list(v) else v)';
export const SHARED_MODELS = [ESTIMATES, VIF, ADJUSTED, ROC, WILSON, 'library(survival)', ...SHARED_AGREE];

const of = list => list.flatMap((x, i) => Array(x.levels ? x.levels.length - 1 : 1).fill(i + 1));
const legend = list => `# ${list.map((x, i) => `x${i + 1}: ${x.name.replace(/\s+/g, ' ')}${x.levels ? ` (against ${x.levels[0].replace(/\s+/g, ' ')})` : ''}`).join('; ')}`;
// The model after each block, and each column by itself.
const fits = (o, fit) => {
  const blocks = [...new Set(o.terms.map(x => x.block))], upTo = b => o.terms.map((x, i) => (x.block <= b ? `x${i + 1}` : '')).filter(Boolean).join(' + ');
  return lines(legend(o.terms), `fits <- list(${blocks.map(b => fit(upTo(b))).join(',\n  ')})`, `fit <- fits[[length(fits)]]   # the full model`, o.alone && (o.terms.length > 1 ? `alone <- list(${o.terms.map((_, i) => fit(`x${i + 1}`)).join(',\n  ')})   # each column by itself` : ''));
};
const manyOut = (o, cut) => `fits = lapply(fits, function(m) ${cut('estimates(m)')})${o.alone && o.terms.length > 1 ? `, alone = lapply(alone, function(m) ${cut('estimates(m)')})` : ''}`;

export const modelBody = {
  ...agreeBody,
  pcor: (raw, o) => ({ code: `# ${o.terms.map((x, i) => `z${i + 1}: ${x.name.replace(/\s+/g, ' ')}`).join('; ')}
partial <- function(ranks) {   # the correlation of what the other columns leave unexplained
  s <- if (ranks) data.frame(lapply(d, function(v) if (is.numeric(v)) rank(v) else v)) else d
  left <- resid(lm(cbind(x, y) ~ ${o.terms.map((_, i) => `z${i + 1}`).join(' + ')}, data = s)); r <- cor(left)[1, 2]; q <- ${of(o.terms).length}; df <- nrow(d) - 2 - q; t <- r * sqrt(df / (1 - r^2))
  half <- qnorm(0.975) * sqrt((if (ranks) 1 + r^2 / 2 else 1) / (nrow(d) - q - 3)); ci <- tanh(atanh(r) + c(-1, 1) * half)
  data.frame(id = if (ranks) "spearman" else "pearson", r = r, lo = ci[1], hi = ci[2], t = t, df = df, p = ${o.tail === 'greater' ? 'pt(t, df, lower.tail = FALSE)' : o.tail === 'less' ? 'pt(t, df)' : '2 * pt(-abs(t), df)'}, plain = cor(d$x, d$y, method = if (ranks) "spearman" else "pearson"))
}
both <- rbind(partial(FALSE), partial(TRUE))`, out: 'list(n = nrow(d), all = both)', show: 'both' }),

  lin: (raw, o) => ({ code: lines(fits(o, x => `lm(y ~ ${x}, data = d)`), ESTIMATES, VIF, NORMAL, `models <- do.call(rbind, lapply(fits, function(m) { s <- summary(m); f <- s$fstatistic
  data.frame(r2 = s$r.squared, adj = s$adj.r.squared, sigma = s$sigma, aic = AIC(m), bic = BIC(m), F = f[[1]], df1 = f[[2]], df2 = f[[3]], p = pf(f[[1]], f[[2]], f[[3]], lower.tail = FALSE)) }))
steps <- do.call(rbind, lapply(seq_along(fits)[-1], function(k) { a <- anova(fits[[k - 1]], fits[[k]]); data.frame(r2 = models$r2[k] - models$r2[k - 1], F = a$F[2], df1 = a$Df[2], df2 = a$Res.Df[2], p = a[2, 6]) }))   # what each block adds
of <- ${vec(of(o.terms))}; X <- model.matrix(fit)[, -1, drop = FALSE]
beta <- coef(fit)[-1] * ifelse(${vec(o.terms.map(x => (x.levels ? 'FALSE' : 'TRUE')))}[of], apply(X, 2, sd), 1) / sd(d$y)   # per SD of a number, per group of a column with groups
inflation <- vif(vcov(fit)[-1, -1, drop = FALSE], of)
e <- resid(fit); shapiro <- normal(e); cook <- cooks.distance(fit); durbin_watson <- sum(diff(e)^2) / sum(e^2)
spread <- nrow(d) * summary(lm(e^2 ~ X))$r.squared; spread <- c(chi = spread, df = fit$rank - 1, p = pchisq(spread, fit$rank - 1, lower.tail = FALSE))   # Breusch and Pagan, Koenker's version`,
  ADJUSTED, `groups <- lapply(${groupsOf(o)}, function(k) adjusted(fit, k))`),
  out: `list(n = nrow(d), mean = mean(d$y), sd = sd(d$y), ${manyOut(o, x => x)}, models = models, steps = steps, beta = unname(beta), vif = inflation, shapiro = shapiro, cook = list(max = max(cook, na.rm = TRUE), row = as.integer(rownames(d)[which.max(cook)]), n = sum(cook > 1, na.rm = TRUE)), dw = durbin_watson, bp = as.list(spread), emm = groups)`,
  show: `lapply(fits, estimates); models${blocksOf(o) > 1 ? '; steps' : ''}${o.alone && o.terms.length > 1 ? '; lapply(alone, estimates)' : ''}; beta; inflation; shapiro; max(cook); durbin_watson; spread${o.terms.some(x => x.levels) ? '; groups' : ''}` }),

  logit: (raw, o) => ({ code: lines(fits(o, x => `glm(y ~ ${x}, family = binomial, data = d)`).replace(/^(?=fits <- )/m, '# The odds of the second level of y\n'), ESTIMATES, VIF, `odds <- function(m) transform(estimates(m), or = exp(b), orlo = exp(lo), orhi = exp(hi))
models <- do.call(rbind, lapply(fits, function(m) { n <- nrow(d); gain <- m$null.deviance - m$deviance; df <- m$df.null - m$df.residual
  data.frame(deviance = m$deviance, aic = AIC(m), bic = BIC(m), mcfadden = gain / m$null.deviance, nagelkerke = (1 - exp(-gain / n)) / (1 - exp(-m$null.deviance / n)), chi = gain, df = df, p = pchisq(gain, df, lower.tail = FALSE)) }))
steps <- do.call(rbind, lapply(seq_along(fits)[-1], function(k) { gain <- fits[[k - 1]]$deviance - fits[[k]]$deviance; df <- fits[[k - 1]]$df.residual - fits[[k]]$df.residual; data.frame(chi = gain, df = df, p = pchisq(gain, df, lower.tail = FALSE)) }))   # what each block adds
inflation <- vif(vcov(fit)[-1, -1, drop = FALSE], ${vec(of(o.terms))})
event <- d$y == levels(d$y)[2]; chance <- fitted(fit)`, ROC, `curve <- roc(chance, event)`, WILSON, `at <- judge(chance >= ${num(o.cut ?? 0.5)}, event)   # called positive from this chance on`, ADJUSTED, `groups <- lapply(${groupsOf(o)}, function(k) adjusted(fit, k))`),
  out: `${LISTED}\nlist(n = nrow(d), events = sum(event), ${manyOut(o, x => x.replace('estimates', 'odds'))}, models = models, steps = steps, vif = inflation, loose = !fit$converged || any(chance < 1e-8 | chance > 1 - 1e-8), auc = curve[c("area", "se", "lo", "hi", "p")], at = listed(at), emm = groups)`,
  show: `lapply(fits, odds); models${blocksOf(o) > 1 ? '; steps' : ''}${o.alone && o.terms.length > 1 ? '; lapply(alone, odds)' : ''}; inflation; curve[c("area", "lo", "hi")]; at${o.terms.some(x => x.levels) ? '; groups' : ''}` }),

  cox: (raw, o) => ({ code: lines('library(survival)', `happened <- d$event == levels(d$event)[1]   # everyone else is followed until their time and then no longer`, fits(o, x => `coxph(Surv(time, happened) ~ ${x}, data = d)`), ESTIMATES, VIF, `hazards <- function(m) transform(estimates(m), or = exp(b), orlo = exp(lo), orhi = exp(hi))
models <- do.call(rbind, lapply(fits, function(m) { gain <- 2 * diff(m$loglik); df <- sum(!is.na(coef(m))); C <- summary(m)$concordance
  data.frame(aic = AIC(m), bic = BIC(m), chi = gain, df = df, p = pchisq(gain, df, lower.tail = FALSE), c = C[[1]], se = C[[2]]) }))
steps <- do.call(rbind, lapply(seq_along(fits)[-1], function(k) { gain <- 2 * (fits[[k]]$loglik[2] - fits[[k - 1]]$loglik[2]); df <- models$df[k] - models$df[k - 1]; data.frame(chi = gain, df = df, p = pchisq(gain, df, lower.tail = FALSE)) }))   # what each block adds
inflation <- vif(vcov(fit), ${vec(of(o.terms))})
steady <- tryCatch(cox.zph(fit), error = function(e) NULL)   # does a hazard ratio stay the same over time? Grambsch and Therneau 1994`),
  out: `list(n = nrow(d), events = sum(happened), ${manyOut(o, x => x.replace('estimates', 'hazards'))}, models = models, steps = steps, vif = inflation, loose = any(abs(coef(fit)) > 12 & sqrt(diag(vcov(fit))) > 50, na.rm = TRUE), ph = if (is.null(steady)) NULL else unname(steady$table[, "p"]))`,
  show: `lapply(fits, hazards); models${blocksOf(o) > 1 ? '; steps' : ''}${o.alone && o.terms.length > 1 ? '; lapply(alone, hazards)' : ''}; inflation; steady` }),

  roc: (raw, o) => ({ code: lines(ROC, `event <- d$y == levels(d$y)[2]
curve <- roc(d$x, event)${o.dir === 'high' ? '' : o.dir === 'low' ? '; low <- TRUE' : '; low <- curve$area < 0.5   # do low values point to the event?'}${o.dir === 'high' ? '; low <- FALSE' : ''}
if (low) { curve <- roc(-d$x, event); curve$points$cut <- -curve$points$cut }
gain <- with(curve$points, sens + spec - 1); best <- curve$points$cut[which.max(gain)]   # Youden's index
cut <- ${o.cut === null || o.cut === undefined ? 'best' : num(o.cut)}`, WILSON, `at <- judge(if (low) d$x <= cut else d$x >= cut, event)`),
  out: `${LISTED}\ngroup <- function(v) list(n = length(v), median = median(v), q1 = quantile(v, 0.25, names = FALSE), q3 = quantile(v, 0.75, names = FALSE))
shown <- curve$points[is.finite(curve$points$cut), ]; if (nrow(shown) > 25) shown <- shown[sort(unique(c(round(seq(1, nrow(shown), length.out = 25)), which(shown$cut == best)))), ]
list(n = nrow(d), events = sum(event), low = low, auc = curve[c("area", "se", "lo", "hi", "p")], best = best, youden = max(gain), cut = cut, at = listed(at), with = group(d$x[event]), without = group(d$x[!event]), points = shown)`,
  show: 'curve[c("area", "lo", "hi", "p")]; best; at; curve$points' }),

  km: (raw, o) => ({ code: lines('library(survival)', `happened <- d$event == levels(d$event)[1]   # everyone else is followed until their time and then no longer
curves <- survfit(Surv(time, happened) ~ ${o.grouped ? 'g' : '1'}, data = d)
middle <- as.data.frame(${o.grouped ? 'summary(curves)$table' : 't(summary(curves)$table)'})[, c("records", "events", "median", "0.95LCL", "0.95UCL")]; names(middle) <- c("n", "events", "median", "lo", "hi")
follow <- summary(survfit(Surv(time, !happened) ~ 1, data = d))$table[["median"]]   # median follow-up, by the reverse Kaplan-Meier method
at <- ${o.times.length ? vec(o.times, num) : 'pretty(c(0, max(d$time)), 5); at <- at[at > 0 & at < max(d$time)]'}
s <- summary(curves, times = at, extend = TRUE); then <- data.frame(g = ${o.grouped ? 'as.integer(s$strata)' : '1'}, time = s$time, risk = s$n.risk, est = s$surv, lo = s$lower, hi = s$upper)`,
  o.grouped && `test <- survdiff(Surv(time, happened) ~ g, data = d); df <- length(test$n) - 1; p <- pchisq(test$chisq, df, lower.tail = FALSE)`,
  o.k === 2 && `ratio <- summary(coxph(Surv(time, happened) ~ relevel(g, levels(g)[2]), data = d))$conf.int[c(1, 3, 4)]   # hazard ratio, first group against the second`,
  o.k > 2 && `pairs <- t(combn(levels(d$g), 2)); pairs <- data.frame(a = pairs[, 1], b = pairs[, 2], p1 = apply(pairs, 1, function(two) { x <- d$g %in% two; tryCatch(pchisq(survdiff(Surv(d$time, happened) ~ g, data = d, subset = x)$chisq, 1, lower.tail = FALSE), error = function(e) NA) }))
pairs$p <- p.adjust(pairs$p1, ${q(o.adjust || 'holm')})`),
  out: `rownames(middle) <- NULL
list(n = nrow(d), middle = middle, follow = follow, last = max(d$time), at = at, then = then${o.grouped ? ', chi = test$chisq, df = df, p = p, expected = test$exp' : ''}${o.k === 2 ? ', hr = if (all(is.finite(ratio))) as.list(ratio) else NULL' : ''}${o.k > 2 ? ', pairs = pairs' : ''})`,
  show: `curves${o.grouped ? '; test' : ''}${o.k === 2 ? '; ratio' : ''}${o.k > 2 ? '; pairs' : ''}; then; follow` }),

  rm: (raw, o) => ({ code: lines(`y <- as.matrix(d[paste0("t", 1:${o.k})]); k <- ncol(y)
turn <- contr.helmert(k); turn <- sweep(turn, 2, sqrt(colSums(turn^2)), "/")   # k - 1 independent changes between the times
one <- lm(y ~ ${o.grouped ? 'g, data = d, contrasts = list(g = "contr.sum")' : '1'}); B <- matrix(coef(one), ncol = k); V <- chol2inv(qr.R(one$qr)); df <- one$df.residual
E <- crossprod(resid(one) %*% turn); p <- k - 1
effect <- function(rows) { b <- B[rows, , drop = FALSE] %*% turn; ss <- sum(diag(t(b) %*% solve(V[rows, rows, drop = FALSE]) %*% b)); c(ss = ss, df = p * length(rows), F = ss / length(rows) / sum(diag(E)) * df) }
effects <- data.frame(id = ${o.grouped ? 'c("time", "both")' : '"time"'}, rbind(effect(1)${o.grouped ? ', effect(seq_len(nrow(B))[-1])' : ''}))
# Sphericity: Mauchly's test, and the corrections of Greenhouse-Geisser and Huynh-Feldt
W <- det(E) / (sum(diag(E)) / p)^p; f <- p * (p + 1) / 2 - 1; rho <- 1 - (2 * p^2 + p + 2) / (6 * p * df); w2 <- (p + 2) * (p - 1) * (p - 2) * (2 * p^3 + 6 * p^2 + 3 * p + 2) / (288 * (df * p * rho)^2)
z <- -df * rho * log(W); p1 <- pchisq(z, f, lower.tail = FALSE); mauchly <- c(W = W, p = p1 + w2 * (pchisq(z, f + 4, lower.tail = FALSE) - p1))
gg <- sum(diag(E))^2 / (p * sum(E^2)); hf <- min(1, ((df + 1) * p * gg - 2) / (p * (df - p * gg)))
for (x in c("none", "gg", "hf")) { e <- c(none = 1, gg = gg, hf = hf)[[x]]; effects[[paste0("p_", x)]] <- pf(effects$F, effects$df * e, p * df * e, lower.tail = FALSE) }
level <- rowMeans(y) * sqrt(k); people <- ${o.grouped ? 'anova(lm(level ~ g, data = d))' : 'NULL'}; between <- ${o.grouped ? 'people[2, 2]' : 'sum((level - mean(level))^2)'}; within <- sum(diag(E))
effects$eta2 <- effects$ss / (effects$ss + within); effects$ges <- effects$ss / (effects$ss + within + between)   # partial, and generalised (Olejnik and Algina 2003)
# Every two times, and the change since the first time compared between the groups
S <- crossprod(resid(one)) / df; change <- function(row, i, j) { v <- numeric(k); v[i] <- 1; v[j] <- -1; est <- sum(B[row, ] * v); se <- sqrt(sum(v * S %*% v) * V[row, row]); half <- qt(0.975, df) * se; data.frame(i = i, j = j, diff = est, lo = est - half, hi = est + half, p1 = 2 * pt(-abs(est / se), df)) }
at <- t(combn(k, 2)); pairs <- do.call(rbind, lapply(seq_len(nrow(at)), function(r) change(1, at[r, 2], at[r, 1]))); pairs$p <- p.adjust(pairs$p1, ${q(o.adjust || 'holm')})`,
  o.grouped && `apart <- if (nlevels(d$g) == 2) do.call(rbind, lapply(2:k, function(j) { x <- change(2, j, 1); x[c("diff", "lo", "hi")] <- 2 * x[c("diff", "lo", "hi")]; x }))`,
  !o.grouped && `ranks <- friedman.test(unname(y)); W_kendall <- ranks$statistic[[1]] / nrow(y) / p   # the same question by ranks`,
  `long <- data.frame(y = as.vector(y), time = factor(rep(1:k, each = nrow(y))), g = ${o.grouped ? 'rep(d$g, k)' : 'factor("all")'}, id = rep(seq_len(nrow(y)), k))
means <- aggregate(y ~ time + g, data = long, FUN = function(v) c(n = length(v), mean = mean(v), sd = sd(v))); means <- data.frame(means[1:2], means$y)`, NORMAL, `rest <- resid(one); rest <- as.vector(rest - rowMeans(rest)); shapiro <- normal(rest)`),
  out: `list(n = nrow(d), means = transform(means, time = as.integer(time), g = as.integer(g)), effects = effects, dfe = p * df, mauchly = as.list(mauchly), gg = gg, hf = hf, pairs = pairs, shapiro = shapiro${o.grouped ? `, group = list(F = people[1, 4], df1 = people[1, 1], df2 = people[2, 1], p = people[1, 5], eta2 = people[1, 2] / sum(people[, 2])), apart = apart` : ', friedman = list(chi = ranks$statistic[[1]], df = ranks$parameter[[1]], p = ranks$p.value, w = W_kendall)'})`,
  show: `means; effects; mauchly; c(GG = gg, HF = hf); pairs${o.grouped ? '; people; apart' : '; ranks; W_kendall'}; shapiro` }),
};
const blocksOf = o => new Set(o.terms.map(x => x.block)).size, groupsOf = o => { const l = o.terms.map((x, i) => (x.levels ? i + 1 : 0)).filter(Boolean); return l.length ? vec(l) : 'NULL'; };

// ---- the plots. Each gives [what to work out first, the plot, what to do after]; stats.js adds the title, the axis names and the look.
export function modelPlots(p, { fill, c1, c2, wrap, many }) {
  const dots = `geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.7})`, paint = `scale_colour_manual(values = ${fill(p.k)}, labels = scales::label_wrap(24)) + scale_fill_manual(values = ${fill(p.k)}, labels = scales::label_wrap(24))`, soft = (a, b) => `data.frame(lowess(${a}, ${b}))`;
  const survival = up => {
    const k = p.k, y = up ? '1 - est' : 'est';
    return [`s <- curves; g <- ${p.grouped ? 'rep(seq_along(s$strata), s$strata)' : 'rep(1, length(s$time))'}; name <- ${vec(p.grouped ? p.levels : ['all'], q)}
steps <- rbind(data.frame(g = unique(g), time = 0, est = 1, lo = 1, hi = 1, gone = 0), data.frame(g = g, time = s$time, est = s$surv, lo = s$lower, hi = s$upper, gone = s$n.censor)); steps <- steps[order(steps$g, steps$time), ]; steps$g <- factor(steps$g, labels = name)
band <- do.call(rbind, lapply(split(steps, steps$g), function(x) { n <- nrow(x); i <- rep(seq_len(n), each = 2)[-1]; j <- rep(seq_len(n), each = 2)[-2 * n]; data.frame(g = x$g[1], time = x$time[i], lo = x$lo[j], hi = x$hi[j]) }))
ticks <- pretty(c(0, max(d$time)), 5); ticks <- ticks[ticks <= max(d$time)]; left <- summary(curves, times = ticks, extend = TRUE); left <- data.frame(g = factor(${p.grouped ? 'as.integer(left$strata)' : '1'}, levels = seq_along(name), labels = name), time = left$time, n = left$n.risk)`,
    lines(`ggplot(steps, aes(time, ${y}, colour = g)) + geom_ribbon(data = band, aes(x = time, ymin = ${up ? '1 - hi' : 'lo'}, ymax = ${up ? '1 - lo' : 'hi'}, fill = g), inherit.aes = FALSE, alpha = 0.14) +`, `  geom_step(linewidth = 0.9) + geom_point(data = steps[steps$gone > 0, ], shape = 3, size = 1.8, stroke = 0.7) + ${paint} +`, `  scale_x_continuous(breaks = ticks, limits = c(0, max(d$time))) + scale_y_continuous(limits = c(0, 1), labels = function(v) sprintf("%.0f%%", 100 * v), expand = expansion(c(0, 0.02)))${p.grouped ? '' : ' + guides(colour = "none", fill = "none")'}`),
    `risk <- ggplot(left, aes(time, factor(g, levels = rev(levels(g))), label = n)) + geom_text(size = 3.6) + scale_x_continuous(breaks = ticks, limits = c(0, max(d$time))) + scale_y_discrete(labels = ${p.grouped ? 'scales::label_wrap(16)' : 'function(v) ""'}) +
  labs(title = ${q(p.risk || 'Number at risk')}, x = NULL, y = NULL) + look + theme(axis.line = element_blank(), axis.ticks = element_blank(), axis.text.x = element_blank(), plot.title = element_text(size = 11.5, face = "plain"), plot.margin = margin(0, 14, 4, 10))
figure <- patchwork::wrap_plots(figure, risk, ncol = 1, heights = c(1, ${Math.min(0.5, 0.09 * k + 0.02).toFixed(2)}))`];
  };
  return {
    ...agreePlots(p, { fill, c1, c2, wrap, many }),
    partial: () => [`left <- as.data.frame(resid(lm(cbind(x, y) ~ ${(p.terms || []).map((_, i) => `z${i + 1}`).join(' + ')}, data = d)))`, `ggplot(left, aes(x, y)) + ${dots} +\n  geom_smooth(method = "lm", formula = y ~ x, colour = ${c2}, fill = ${c2}, alpha = 0.15, linewidth = 0.9)`],
    emm: () => (p.terms[p.at || 0].levels ? [`seen <- adjusted(fit, ${(p.at || 0) + 1})`, `ggplot(seen, aes(x, ${p.percent}est, colour = x)) + geom_errorbar(aes(ymin = ${p.percent}lo, ymax = ${p.percent}hi), width = 0.12, linewidth = 0.7) + geom_point(size = 3.4) +\n  scale_colour_manual(values = ${fill(p.terms[p.at || 0].levels.length)}, guide = "none") + ${wrap}`]
      : [`seen <- adjusted(fit, ${(p.at || 0) + 1})`, `ggplot(seen, aes(x, ${p.percent}est)) + geom_ribbon(aes(ymin = ${p.percent}lo, ymax = ${p.percent}hi), fill = ${c1}, alpha = 0.18) + geom_line(colour = ${c1}, linewidth = 1)`]),
    rvf: () => [`seen <- data.frame(x = fitted(fit), y = resid(fit))`, `ggplot(seen, aes(x, y)) + geom_hline(yintercept = 0, linetype = 2) + ${dots} + geom_line(data = ${soft('seen$x', 'seen$y')}, colour = ${c2}, linewidth = 0.9)`],
    qqr: () => [`seen <- data.frame(y = ${p.id === 'rm' ? 'rest / sd(rest)' : 'rstandard(fit)'})`, `ggplot(seen, aes(sample = y)) + stat_qq_line(colour = "#8c8c8c") + stat_qq(colour = ${c1}, size = 1.6, alpha = 0.7)`],
    cook: () => [`seen <- data.frame(row = as.integer(rownames(d)), cook = cook)`, `ggplot(seen, aes(row, cook)) + geom_segment(aes(xend = row, yend = 0), colour = ${c1}, linewidth = 0.5) + geom_point(colour = ${c1}, size = 1.4) + geom_text(data = head(seen[order(-seen$cook), ], 3), aes(label = row), vjust = -0.7, size = 3.4) + scale_y_continuous(expand = expansion(c(0, 0.1)))`],
    odds: () => [`seen <- data.frame(name = ${vec(p.terms.flatMap(x => (x.levels ? x.levels.slice(1).map(l => `${x.name}: ${l}`) : [x.name])), q)}, ${p.id === 'cox' ? 'hazards(fit)' : 'odds(fit)[-1, ]'}); seen <- seen[is.finite(seen$or) & seen$orlo > 1e-6 & seen$orhi < 1e6, ]; seen$name <- factor(seen$name, levels = rev(unique(seen$name)))`,
      lines(`ggplot(seen, aes(or, name)) + geom_vline(xintercept = 1, linetype = 2, colour = "#8c8c8c") + geom_errorbar(aes(xmin = orlo, xmax = orhi), width = 0.16, linewidth = 0.7, colour = ${c1}, orientation = "y") + geom_point(size = 3.2, colour = ${c1}) +`, `  scale_x_log10(n.breaks = 6, labels = function(v) format(v, drop0trailing = TRUE, scientific = FALSE, trim = TRUE)) + scale_y_discrete(labels = scales::label_wrap(30))`)],
    roc: () => [`path <- curve$points[order(curve$points$spec, -curve$points$sens, decreasing = c(TRUE, TRUE), method = "radix"), ]; mark <- with(at, data.frame(sens = sens[1], spec = spec[1]))`, lines(`ggplot(path, aes(100 * (1 - spec), 100 * sens)) + geom_abline(linetype = 2, colour = "#8c8c8c") + geom_path(colour = ${c1}, linewidth = 1) + geom_point(data = mark, colour = ${c2}, size = 3.4) +`, `  annotate("text", x = 98, y = 8, hjust = 1, size = 4.2, label = sprintf("%s %.2f (%.2f, %.2f)", ${q(p.area || 'AUC')}, curve$area, curve$lo, curve$hi)) + coord_equal(xlim = c(0, 100), ylim = c(0, 100))`)],
    spread: () => ['d$y <- factor(d$y, levels = rev(levels(d$y)))', `ggplot(d, aes(y, x, colour = y)) + geom_boxplot(width = 0.5, linewidth = 0.6, outlier.shape = NA) + geom_point(position = position_jitter(width = 0.12, height = 0, seed = 1), size = 1.6, alpha = ${many ? 0.2 : 0.55}) + geom_hline(yintercept = cut, linetype = 2) +\n  scale_colour_manual(values = ${fill(2)}, guide = "none") + ${wrap}`],
    surv: () => survival(false), fell: () => survival(true),
    ph: () => [`seen <- do.call(rbind, lapply(seq_len(ncol(steady$y)), function(j) data.frame(name = ${vec((p.terms || []).map(x => x.name), q)}[j], time = steady$time, y = steady$y[, j])))
soft <- do.call(rbind, lapply(split(seen, seen$name), function(x) data.frame(name = x$name[1], lowess(x$time, x$y))))`, `ggplot(seen, aes(time, y)) + geom_point(colour = ${c1}, size = 1.4, alpha = 0.5) + geom_line(data = soft, aes(x, y), colour = ${c2}, linewidth = 0.9) + facet_wrap(~ name, scales = "free_y", labeller = label_wrap_gen(22))`],
    course: () => [`seen <- transform(means, half = qt(0.975, n - 1) * sd / sqrt(n)); side <- position_dodge(${p.grouped ? 0.18 : 0})`, lines(`ggplot(seen, aes(time, mean, colour = g, group = g)) + geom_line(linewidth = 0.9, position = side) + geom_errorbar(aes(ymin = mean - half, ymax = mean + half), width = 0.1, linewidth = 0.6, position = side) + geom_point(size = 3, position = side) +`, `  ${paint} + scale_x_discrete(labels = scales::label_wrap(16)(${vec(p.times || [], q)}))${p.grouped ? '' : ' + guides(colour = "none")'}`)],
    people: () => ['', lines(`ggplot(long, aes(time, y, group = id)) + geom_line(aes(colour = g), linewidth = 0.4, alpha = ${p.n > 150 ? 0.25 : 0.5}) + stat_summary(aes(group = g, colour = g), fun = mean, geom = "line", linewidth = 1.6) +`, `  ${paint} + scale_x_discrete(labels = scales::label_wrap(16)(${vec(p.times || [], q)}))${p.grouped ? '' : ' + guides(colour = "none")'}`)],
  };
}
