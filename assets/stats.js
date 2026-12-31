// The Statistics page's tests: how a table is read, and the R code of each test. No page code here.
//
// A test is a body of ordinary R that works on a data frame d. Pooled runs that body and asks for its numbers as JSON; the script
// people download is the same body, reading their own file, so the two cannot give different answers.
// Participants' rows are only ever put in the code that runs in this browser. The script never holds them.

import { plan } from './stats-agree.js';
import { MODELS, isModel, prepare, modelBody, modelPlots, MODEL_KINDS, SHARED_MODELS } from './stats-models.js';

// ---- reading a table
const BLANK = /^(na|n\/a|#n\/a|nan|null|\.|-|–|—|\?)?$/i;
const latin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[−–](?=[\d.])/g, '-');
const COMMA = /^[-+]?(0,\d+|\d+,\d{1,2}|\d+,\d{4,})$/;   // can only be a decimal comma; 1,234 could also be a thousand
const numberIn = (cell, comma) => {
  const s = latin(cell), x = comma && /^[-+]?\d*,\d+$/.test(s) ? s.replace(',', '.') : s;
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(x) ? Number(x) : null;
};
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;
// Names of columns, and shapes of values, that can tell who a participant is. HOLDS: names that are only a number for each person.
const WHO = /(?<!\p{L})((first|last|full|middle|family|patient|subject|participant) ?names?|names?|surname|phone|mobile|e-?mail|address|national id|passport|mrn|ssn|dob|birth ?(date|day)|date of birth|((visit|admission|discharge|surgery|operation|enrol?ment|follow ?up) ?)?date|(patient|hospital|record|file) ?(no|number|id)|ad[ıi]?|ad soyad|isim|soyad[ıi]?|telefon|tc( kimlik)?( no)?|adres|e-posta|protokol no|doğum tarihi|tarihi?|(ال)?اسم|اسم المريض|(ال)?هاتف|(ال)?جوال|رقم قومي|الرقم القومي|رقم الهوية|(ال)?عنوان|رقم الملف|(ال)?تاريخ( الميلاد)?)(?!\p{L})/iu;
const HOLDS = /^(no|nr|number|#|serial( no| number)?|code|sıra( no)?|رقم|الرقم|م)$|(?<!\p{L})(id|(subject|participant|case) ?(no|number|code))(?!\p{L})/iu;
const PERSONAL = /^(\S+@\S+\.\S+|\+?\d[\d ()-]{8,}\d)$/, DATE = /^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}([T ].*)?|\d{1,2}[-/.]\d{1,2}[-/.](\d{4}|\d{2}))$/;
// Words that have an order, from the least to the most. A column whose every answer is in one of these lines is ordinal.
const SCALES = ['none|minimal|mild|moderate|severe|very severe|critical', 'very low|low|medium/med/moderate/middle|high|very high', 'never|rarely|sometimes|often|always', 'very poor|poor|fair|good|very good|excellent', 'strongly disagree|disagree|neutral|agree|strongly agree', 'small|medium|large',
  'yok|hafif|orta|ağır/şiddetli|çok ağır/çok şiddetli', 'çok düşük|düşük|orta|yüksek|çok yüksek', 'hiç|nadiren|bazen|sık sık|her zaman', 'لا يوجد|خفيف/خفيفة|متوسط/متوسطة|شديد/شديدة|شديد جدا/شديدة جدا', 'منخفض جدا|منخفض/منخفضة|متوسط/متوسطة|مرتفع/مرتفعة|مرتفع جدا', 'أبدا|نادرا|أحيانا|غالبا|دائما'].map(l => new Map(l.split('|').flatMap((w, i) => w.split('/').map(x => [x, i]))));
const STAGE = /^(stage|grade|class|evre|derece|sınıf|(ال)?مرحلة|(ال)?درجة) *([0-5]|iv|v|i{1,3})[abc]?$|^(iv|v|i{1,3})[abc]?$/i;
function inOrder(kinds) {
  if (kinds.length < 2) return null; const low = kinds.map(k => k.toLowerCase().replace(/ً/g, '')), scale = SCALES.find(m => low.every(k => m.has(k)));
  return scale ? kinds.map((k, i) => [k, scale.get(low[i])]).sort((a, b) => a[1] - b[1]).map(x => x[0]) : kinds.every(k => STAGE.test(k)) ? [...kinds].sort(natural) : null;
}

const clean = c => String(c ?? '').replace(/\0/g, '').trim();
// Rows of texts, as parseTable or readFile give them. Does the first one hold the names of the columns?
export const hasNames = rows => { const said = (rows[0] || []).filter(Boolean); return rows.length > 1 && said.length > 0 && said.every(c => numberIn(c, true) === null && !BLANK.test(c)) && new Set(said).size === said.length; };
export const onlyOnce = (name, used) => { let x = name; for (let k = 2; used.has(x); k++) x = `${name} (${k})`; used.add(x); return x; };
// head: the first row holds the names; left out, it is worked out.
export function readData(rows, head) {
  const full = rows.map(r => r.map(clean)).filter(r => r.some(Boolean)), width = full.reduce((n, r) => Math.max(n, r.length), 0), first = full[0] || [], named = head ?? hasNames(full);
  const body = named ? full.slice(1) : full, used = new Set(), cols = [];
  for (let i = 0; i < width; i++) { const cells = body.map(r => r[i] ?? ''); if (cells.some(Boolean) || (named && first[i])) cols.push(column(onlyOnce((named && first[i]) || `Column ${i + 1}`, used), cells)); }
  return { cols, n: body.length, named };
}
// What a column holds: number (continuous), ordinal, group (nominal) or id (one value for each person: no test uses it).
// Without a type it is worked out. labels: { code: name }, order: the codes in the person's own order, missing: codes that mean "no value".
// extra: codes that nobody has, to be shown all the same in the tables that count (all).
export function column(name, raw, { type, labels = {}, order, missing = [], extra = [] } = {}) {
  const none = new Set(missing), noneN = new Set(missing.map(m => numberIn(m, true)).filter(x => x !== null)), gone = c => none.has(c) || (noneN.size > 0 && noneN.has(numberIn(c, true)));
  const cells = missing.length ? raw.map(c => (gone(c) ? '' : c)) : raw, seen = cells.filter(c => !BLANK.test(c)), n = seen.length, comma = seen.some(c => COMMA.test(latin(c))), nums = cells.map(c => (BLANK.test(c) ? null : numberIn(c, comma)));
  const got = nums.filter(x => x !== null), kinds = [...new Set(seen)], k = kinds.length, words = name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' '), most = re => n > 0 && seen.filter(c => re.test(c)).length > n / 2;
  const personal = most(PERSONAL) || most(DATE) || (WHO.test(words) && (n === 0 || k > 12 || k > n / 3));
  // Few whole numbers that come back again and again are codes of groups (0 and 1, 1 to 4), not measurements.
  const numeric = n > 0 && got.length >= 0.8 * n, big = got.reduce((m, x) => Math.max(m, Math.abs(x)), 0), number = numeric && (got.some(x => !Number.isInteger(x)) || k > 5 || (k > 2 && k === n) || (big > 9 && n < 4 * k)), each = n > 2 && k > 0.9 * n;
  const scale = numeric ? null : inOrder(kinds), guess = !n || personal || (each && HOLDS.test(words)) || (!numeric && ((n > 4 && each) || (k > 20 && k > n / 2))) ? 'id' : number ? 'number' : scale ? 'ordinal' : 'group';
  const col = { name, raw, cells, nums, type: type || guess, auto: !type, personal, levels: kinds, all: kinds, codes: kinds, bad: [] };
  if (col.type === 'number') col.bad = [...new Set(cells.filter((c, i) => nums[i] === null && !BLANK.test(c)))];
  if (col.type === 'group' || col.type === 'ordinal') {
    const every = extra.length ? [...new Set([...kinds, ...extra])] : kinds; col.codes = (col.type === 'ordinal' && inOrder(every)) || [...every].sort(natural); if (order) { const at = c => { const i = order.indexOf(c); return i < 0 ? order.length : i; }; col.codes = [...col.codes].sort((a, b) => at(a) - at(b)); col.ordered = true; }
    const called = c => (labels[c] && !BLANK.test(labels[c]) ? labels[c] : c), renamed = kinds.some(c => called(c) !== c);
    if (renamed) col.cells = cells.map(c => (BLANK.test(c) ? c : called(c))); col.all = [...new Set(col.codes.map(called))]; const there = new Set(kinds.map(called)); col.levels = col.all.filter(l => there.has(l)); col.ranks = col.type === 'ordinal' && !renamed && n > 0 && got.length === n;   // a score, such as 0 to 10: the tests on ranks take it
  }
  return col;
}
export const retype = (col, type) => column(col.name, col.raw, { type });
export const isBlank = c => BLANK.test(c);
export const canGroup = c => ['group', 'ordinal'].includes(c.type) && (c.answers ?? c.levels.length) > 1 && c.levels.length <= 20;   // answers: how many there are with the rows left out
// Which group is compared with which: a control group stands second, so that the difference reads "treatment minus control".
const CONTROL = /(?<!\p{L})(control|controls|non|normal|içmeyen|غير|طبيعي|طبيعية|placebo|no|none|usual|standard|sham|never|absent|negative|0|hayır|yok|kontrol|plasebo|standart|olağan|negatif|لا|ضابطة|الضابطة|المعتادة|وهمي|وهمية|سلبي)(?!\p{L})/iu;
export function pair(levels) { const c = levels.find(l => CONTROL.test(l)) ?? levels[0]; return [levels.find(l => l !== c) ?? '', c]; }

// ---- the list of tests
// needs: what is chosen for a test. num: a column of numbers, rank: of numbers or ordered scores, grp: of groups, any: several columns; ?: may be left out.
// two: it compares two groups. many: it can take several outcomes at once, and groups that stand in separate columns. paper: the numbers a paper gives.
export const TESTS = [
  { id: 't2', set: 'Compare groups', name: 't test', sub: 'two groups, means', needs: { y: 'num', g: 'grp' }, two: true, many: true, paper: 'means' },
  { id: 'mw', set: 'Compare groups', name: 'Mann-Whitney U test', sub: 'two groups, ranks', needs: { y: 'rank', g: 'grp' }, two: true, many: true },
  { id: 'anova', set: 'Compare groups', name: 'One-way ANOVA', sub: 'three or more groups, means', needs: { y: 'num', g: 'grp' }, many: true, paper: 'means' },
  { id: 'kw', set: 'Compare groups', name: 'Kruskal-Wallis test', sub: 'three or more groups, ranks', needs: { y: 'rank', g: 'grp' }, many: true },
  { id: 'chi', set: 'Compare groups', name: 'Chi-square test', sub: 'counts and percentages', needs: { g: 'grp', y: 'grp', s: 'grp?', w: 'num?' }, paper: 'counts' },
  { id: 'fisher', set: 'Compare groups', name: 'Fisher’s exact test', sub: 'small counts', needs: { g: 'grp', y: 'grp', s: 'grp?', w: 'num?' }, paper: 'counts' },
  { id: 'tpair', set: 'Before and after', name: 'Paired t test', sub: 'the same people twice, means', needs: { before: 'num', after: 'num' }, paper: 'change' },
  { id: 'wilcox', set: 'Before and after', name: 'Wilcoxon signed-rank test', sub: 'the same people twice, ranks', needs: { before: 'rank', after: 'rank' } },
  { id: 'mcnemar', set: 'Before and after', name: 'McNemar’s test', sub: 'the same people twice, yes or no', needs: { before: 'grp', after: 'grp' }, paper: 'twice' },
  { id: 'corr', set: 'Look for a relation', name: 'Correlation', sub: 'Pearson, Spearman, Kendall', needs: { x: 'num', y: 'num' } },
  { id: 'cmat', set: 'Look for a relation', name: 'Correlation matrix', sub: 'three or more measurements', needs: { vars: 'any' } },
  { id: 't1', set: 'One group', name: 'One-sample t test', sub: 'a mean against a known value', needs: { y: 'num' }, paper: 'one' },
  { id: 'binom', set: 'One group', name: 'Binomial test', sub: 'a percentage against a known one', needs: { y: 'grp' }, paper: 'share' },
  { id: 'gof', set: 'One group', name: 'Chi-square goodness of fit', sub: 'counts against expected ones', needs: { y: 'grp' }, paper: 'fit' },
  { id: 'desc', set: 'Describe the sample', name: 'Descriptive statistics', sub: 'mean, median, normality', needs: { vars: 'any', by: 'grp?' } },
  { id: 'table1', set: 'Describe the sample', name: 'Table 1', sub: 'who was in the study', needs: { vars: 'any', by: 'grp?' } },
];
// The models stand with the tests of their kind, in the order of the sets.
{ const all = TESTS.splice(0).concat(MODELS); for (const set of ['Compare groups', 'Before and after', 'Look for a relation', 'Several predictors together', 'Time to an event', 'Agreement and questionnaires', 'One group', 'Describe the sample', 'Plan a study']) TESTS.push(...all.filter(x => x.set === set)); }
export const testOf = id => TESTS.find(x => x.id === id);
export const SETS = [...new Set(TESTS.map(x => x.set))];

// ---- writing R
export const q = s => JSON.stringify(String(s)).replace(/[\u202a-\u202e\u2066-\u2069]/g, c => `\\u${c.charCodeAt(0).toString(16)}`),   // R refuses direction marks as they are
  vec = (l, f = String) => `c(${l.map(f).join(', ')})`, num = x => (x === null || !Number.isFinite(x) ? 'NA' : String(x));
export const lines = (...l) => l.filter(x => x !== null && x !== false && x !== '').join('\n');

// The data frame d, from the rows (to run) and from the person's own file (in the script).
// parts: { name in d: { col, levels? } }; levels makes it a factor. keep: rows with something missing stay (Table 1, descriptives).
function frame(parts, n, keep) {
  const list = Object.entries(parts), join = f => list.map(([k, p]) => `  ${k} = ${f(p)}`).join(',\n');
  const at = p => { const m = new Map(p.levels.map((l, i) => [l, i + 1])); return p.col.cells.map(c => m.get(c) ?? 'NA'); };
  const all = keep ? '' : 'd <- d[complete.cases(d), , drop = FALSE]';
  return {
    run: lines(`d <- data.frame(\n${join(p => (p.levels ? `factor(${vec(at(p))}, levels = 1:${p.levels.length}, labels = ${vec(p.levels, q)})` : `as.numeric(${vec(p.col.nums, num)})`))})`, all),
    file: lines(READ,
      `d <- data.frame(\n${join(p => (p.levels ? `factor(data[[${q(p.col.name)}]], levels = ${vec(p.levels, q)})` : `as.numeric(data[[${q(p.col.name)}]])`))})`, all && `${all}   # people with every value`),
  };
}
// The person's table as data.csv, the file the script reads: numbers with a point, nothing where a value is missing.
export function dataCSV(cols) {
  const cell = s => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s), at = (c, i) => (c.type === 'number' ? (c.nums[i] === null ? '' : String(c.nums[i])) : BLANK.test(c.cells[i]) ? '' : c.cells[i]);
  return '\ufeff' + [cols.map(c => cell(c.name)), ...cols[0].cells.map((_, i) => cols.map(c => cell(at(c, i))))].map(r => r.join(',')).join('\r\n') + '\r\n';
}

// What a test gives back, in the shapes the page reads.
// tail: 'greater' or 'less' for a one-sided p value. The intervals stay the usual two-sided ones.
const ONE = o => `one <- function(x) list(t = x$statistic[[1]], df = x$parameter[[1]], p = ${o.tail ? 'one_sided(x)' : 'x$p.value'}, lo = x$conf.int[1], hi = x$conf.int[2])`;
const SIDE = o => o.tail && `one_sided <- function(x) pt(x$statistic[[1]], x$parameter[[1]], lower.tail = ${o.tail === 'less' ? 'TRUE' : 'FALSE'})   # p value of the one-sided test: ${o.tail === 'less' ? 'lower' : 'higher'}`;
const ALT = o => (o.tail ? `, alternative = "${o.tail}"` : ''), tOf = (o, x) => (o.tail ? `one_sided(${x})` : `${x}$p.value`);
const GROUPS = `groups <- data.frame(name = levels(d$g), n = as.vector(table(d$g)), mean = as.vector(tapply(d$y, d$g, mean)), sd = as.vector(tapply(d$y, d$g, sd)),
  median = as.vector(tapply(d$y, d$g, median)), q1 = as.vector(tapply(d$y, d$g, quantile, 0.25)), q3 = as.vector(tapply(d$y, d$g, quantile, 0.75)))`;
export const NORMAL = `normal <- function(x) if (length(x) >= 3 && length(x) <= 5000 && diff(range(x)) > 0) unlist(shapiro.test(x)[c("statistic", "p.value")], use.names = FALSE) else c(NA, NA)`;
const LEVENE = `spread <- anova(lm(abs(d$y - ave(d$y, d$g, FUN = median)) ~ d$g))   # Levene's test, around the median`;
const SMD = `# Confidence interval of Cohen's d, from the noncentral t distribution
d_ci <- function(t, df, k) {
  end <- function(p) tryCatch(uniroot(function(ncp) pt(t, df, ncp) - p, t + c(-5, 5), extendInt = "downX", tol = 1e-9)$root, error = function(e) NA)
  if (abs(t) > 30) c(NA, NA) else suppressWarnings(k * c(end(0.975), end(0.025)))
}`;
const PAIRS = `# Every two groups: Tukey's test when the spread is taken as equal, Games-Howell when it is not
pairs <- function(name, n, m, s, equal) {
  k <- length(n); at <- t(combn(k, 2)); i <- at[, 1]; j <- at[, 2]; diff <- m[i] - m[j]
  if (equal) { df <- sum(n) - k; se <- sqrt(sum((n - 1) * s^2) / df / 2 * (1 / n[i] + 1 / n[j])) }
  else { v <- s^2 / n; se <- sqrt((v[i] + v[j]) / 2); df <- (v[i] + v[j])^2 / (v[i]^2 / (n[i] - 1) + v[j]^2 / (n[j] - 1)) }
  half <- qtukey(0.95, k, df) * se
  data.frame(a = name[i], b = name[j], diff = diff, lo = diff - half, hi = diff + half, p = ptukey(abs(diff) / se, k, df, lower.tail = FALSE))
}`;
const PAIRS_T = `# Every two groups: t tests, with p values adjusted for the number of pairs. The intervals are adjusted by Bonferroni's method only.
pairs <- function(name, n, m, s, equal, method) {
  k <- length(n); at <- t(combn(k, 2)); i <- at[, 1]; j <- at[, 2]; diff <- m[i] - m[j]
  if (equal) { df <- sum(n) - k; se <- sqrt(sum((n - 1) * s^2) / df * (1 / n[i] + 1 / n[j])) }
  else { v <- s^2 / n; se <- sqrt(v[i] + v[j]); df <- (v[i] + v[j])^2 / (v[i]^2 / (n[i] - 1) + v[j]^2 / (n[j] - 1)) }
  half <- qt(1 - 0.025 / (if (method == "bonferroni") nrow(at) else 1), df) * se
  data.frame(a = name[i], b = name[j], diff = diff, lo = diff - half, hi = diff + half, p = p.adjust(2 * pt(-abs(diff) / se, df), method))
}`;
const DUNN = `# Dunn's test for every two groups, with the correction for ties; p values adjusted for the number of pairs
dunn <- function(y, g, method = "holm") {
  r <- rank(y); N <- length(y); n <- as.vector(table(g)); m <- as.vector(tapply(r, g, mean)); ties <- table(y)
  at <- t(combn(length(n), 2)); i <- at[, 1]; j <- at[, 2]
  z <- (m[i] - m[j]) / sqrt((N * (N + 1) / 12 - sum(ties^3 - ties) / (12 * (N - 1))) * (1 / n[i] + 1 / n[j])); p <- 2 * pnorm(-abs(z))
  data.frame(a = levels(g)[i], b = levels(g)[j], z = z, p1 = p, p = p.adjust(p, method))
}`;
const FISHER = big => (big ? `set.seed(1)
exact <- fisher.test(tab, simulate.p.value = TRUE, B = 100000); simulated <- TRUE   # too many people for the exact sum`
  : `simulated <- FALSE
exact <- tryCatch(fisher.test(tab), error = function(e) {   # the exact sum can be too long for a larger table
  simulated <<- TRUE; set.seed(1); fisher.test(tab, simulate.p.value = TRUE, B = 100000) })`);
const SIMULATE_FROM = 1000;

const body = {
  t2: (raw, o) => ({ code: lines(raw ? lines(GROUPS, `a <- d$y[d$g == levels(d$g)[1]]\nb <- d$y[d$g == levels(d$g)[2]]`, `welch <- t.test(a, b)\nstudent <- t.test(a, b, var.equal = TRUE)`)
    : `# The t test from means, SDs and group sizes
two_groups <- function(m, s, n, equal) {
  v <- s^2 / n; diff <- m[1] - m[2]
  if (equal) { df <- sum(n) - 2; se <- sqrt(sum((n - 1) * s^2) / df * sum(1 / n)) } else { df <- sum(v)^2 / sum(v^2 / (n - 1)); se <- sqrt(sum(v)) }
  list(statistic = c(t = diff / se), parameter = c(df = df), p.value = 2 * pt(-abs(diff / se), df), conf.int = diff + c(-1, 1) * qt(0.975, df) * se)
}
welch <- with(groups, two_groups(mean, sd, n, equal = FALSE))
student <- with(groups, two_groups(mean, sd, n, equal = TRUE))`,
  SMD, `k <- sqrt(sum(1 / groups$n))
cohen <- c(student$statistic[[1]] * k, d_ci(student$statistic[[1]], student$parameter[[1]], k))
df <- student$parameter[[1]]; hedges <- cohen * exp(lgamma(df / 2) - log(sqrt(df / 2)) - lgamma((df - 1) / 2))   # Hedges' g: Cohen's d, corrected for small samples`, SIDE(o),
    raw && o.mw && `exact <- !anyDuplicated(d$y) && max(groups$n) < 50   # the Mann-Whitney U test of the same values
ranks <- wilcox.test(a, b, exact = exact${ALT(o)})`, raw && lines(NORMAL, `shapiro <- sapply(split(d$y, d$g), normal)`, LEVENE)),
  out: `${ONE(o)}\nlist(groups = groups, diff = groups$mean[1] - groups$mean[2], welch = one(welch), student = one(student), d = as.list(cohen), g = as.list(hedges)${raw && o.mw ? ', mw = list(U = min(ranks$statistic, prod(groups$n) - ranks$statistic), p = ranks$p.value)' : ''}${raw ? `, shapiro = data.frame(name = groups$name, w = shapiro[1, ], p = shapiro[2, ]), levene = list(f = spread$F[1], p = spread$P[1])` : ''})`,
  p: tOf(o, o.equal ? 'student' : 'welch'), show: `groups; welch; student${o.tail ? '; one_sided(welch); one_sided(student)' : ''}; cohen; hedges${raw && o.mw ? '; ranks' : ''}${raw ? '; shapiro; spread' : ''}` }),

  mw: (raw, o) => ({ code: lines(GROUPS, `a <- d$y[d$g == levels(d$g)[1]]\nb <- d$y[d$g == levels(d$g)[2]]`,
    `# Exact for fewer than 50 people in each group without ties; otherwise the normal approximation with continuity correction
exact <- !anyDuplicated(d$y) && max(groups$n) < 50
test <- tryCatch(wilcox.test(a, b, exact = exact, conf.int = TRUE), error = function(e) wilcox.test(a, b, exact = exact))
p <- ${o.tail ? `wilcox.test(a, b, exact = exact${ALT(o)})` : 'test'}$p.value
U <- min(test$statistic, prod(groups$n) - test$statistic)
rank_biserial <- 2 * test$statistic[[1]] / prod(groups$n) - 1`),
  out: `list(groups = groups, exact = exact, U = U, p = p, shift = if (is.null(test$estimate)) NA else test$estimate[[1]], lo = if (is.null(test$conf.int)) NA else test$conf.int[1], hi = if (is.null(test$conf.int)) NA else test$conf.int[2], r = rank_biserial)`,
  p: 'p', show: `groups; test${o.tail ? '; p' : ''}; U; rank_biserial` }),

  anova: (raw, o) => ({ code: lines(raw && GROUPS, o.post ? PAIRS_T : PAIRS, raw ? `classic <- anova(lm(y ~ g, data = d))
welch <- oneway.test(y ~ g, data = d)
F <- classic$F[1]; df <- classic$Df; p <- classic$P[1]; eta2 <- classic$S[1] / sum(classic$S)
Fw <- welch$statistic[[1]]; dfw <- as.vector(welch$parameter); pw <- welch$p.value` : `# The analysis of variance from means, SDs and group sizes
n <- groups$n; m <- groups$mean; s <- groups$sd; k <- length(n)
between <- sum(n * (m - sum(n * m) / sum(n))^2); within <- sum((n - 1) * s^2)
df <- c(k - 1, sum(n) - k); F <- (between / df[1]) / (within / df[2]); p <- pf(F, df[1], df[2], lower.tail = FALSE); eta2 <- between / (between + within)
w <- n / s^2; h <- sum((1 - w / sum(w))^2 / (n - 1)); mw <- sum(w * m) / sum(w)   # Welch's version
Fw <- sum(w * (m - mw)^2) / (k - 1) / (1 + 2 * (k - 2) / (k^2 - 1) * h); dfw <- c(k - 1, (k^2 - 1) / (3 * h)); pw <- pf(Fw, dfw[1], dfw[2], lower.tail = FALSE)`,
  `omega2 <- max(0, df[1] * (F - 1) / (df[1] * (F - 1) + sum(df) + 1))   # as eta squared, without its leaning to high values
post <- with(groups, pairs(name, n, mean, sd, equal = ${o.equal ? 'TRUE' : 'FALSE'}${o.post ? `, ${q(o.post)}` : ''}))`, raw && lines(NORMAL, `shapiro <- normal(resid(lm(y ~ g, data = d)))`, LEVENE)),
  out: `list(groups = groups, F = F, df = df, p = p, Fw = Fw, dfw = dfw, pw = pw, eta2 = eta2, omega2 = omega2, pairs = post${raw ? ', shapiro = shapiro, levene = list(f = spread$F[1], p = spread$P[1])' : ''})`,
  p: o.equal ? 'p' : 'pw', show: `groups; c(F = F, df = df, p = p, eta2 = eta2, omega2 = omega2); c(F = Fw, df = dfw, p = pw); post${raw ? '; shapiro; spread' : ''}` }),

  kw: (raw, o) => ({ code: lines(GROUPS, DUNN, `test <- kruskal.test(y ~ g, data = d)
epsilon2 <- test$statistic[[1]] / (nrow(d) - 1)
post <- dunn(d$y, d$g${o.post === 'bonferroni' ? ', "bonferroni"' : ''})`), out: `list(groups = groups, H = test$statistic[[1]], df = test$parameter[[1]], p = test$p.value, e2 = epsilon2, pairs = post)`, p: 'test$p.value', show: 'groups; test; epsilon2; post' }),

  chi: (raw, o) => counts(o, false), fisher: (raw, o) => counts(o, true),

  tpair: (raw, o) => ({ code: raw ? lines(`change <- d$after - d$before\ntest <- t.test(change)   # the same as t.test(d$after, d$before, paired = TRUE)`, `n <- nrow(d); m <- mean(change); s <- sd(change)
both <- data.frame(name = c("before", "after"), n = n, mean = c(mean(d$before), mean(d$after)), sd = c(sd(d$before), sd(d$after)))
r <- cor(d$before, d$after)`, NORMAL, `shapiro <- normal(change)`, SMD, `cohen <- c(m / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`, SIDE(o))
    : lines(ONE_SAMPLE, `test <- one_sample(m, s, n)`, SMD, `cohen <- c(m / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`, SIDE(o)),
  out: `${ONE(o)}\nlist(n = n, diff = m, sd = s, test = one(test), d = as.list(cohen)${raw ? ', both = both, r = r, shapiro = shapiro' : ''})`, show: `${raw ? 'both; ' : ''}test${o.tail ? '; one_sided(test)' : ''}; cohen${raw ? '; shapiro' : ''}` }),

  wilcox: (raw, o) => ({ code: `change <- d$after - d$before; left <- change[change != 0]   # people without a change do not count, as in the classic test
both <- data.frame(name = c("before", "after"), n = nrow(d), median = c(median(d$before), median(d$after)),
  q1 = c(quantile(d$before, 0.25), quantile(d$after, 0.25)), q3 = c(quantile(d$before, 0.75), quantile(d$after, 0.75)))
# Exact for fewer than 50 people without ties; otherwise the normal approximation with continuity correction
exact <- !anyDuplicated(abs(left)) && length(left) == length(change) && length(left) < 50
test <- tryCatch(wilcox.test(left, exact = exact, conf.int = TRUE), error = function(e) wilcox.test(left, exact = exact))
p <- ${o.tail ? `wilcox.test(left, exact = exact${ALT(o)})` : 'test'}$p.value
rank_biserial <- 2 * test$statistic[[1]] / (length(left) * (length(left) + 1) / 2) - 1`,
  out: `list(n = nrow(d), zero = sum(change == 0), up = sum(change > 0), down = sum(change < 0), both = both, exact = exact, V = test$statistic[[1]], p = p, shift = if (is.null(test$estimate)) NA else test$estimate[[1]], lo = if (is.null(test$conf.int)) NA else test$conf.int[1], hi = if (is.null(test$conf.int)) NA else test$conf.int[2], r = rank_biserial)`,
  show: `both; test${o.tail ? '; p' : ''}; rank_biserial` }),

  mcnemar: raw => ({ code: lines(raw && `tab <- table(before = d$before, after = d$after)`, `n <- sum(tab); lost <- tab[1, 2]; won <- tab[2, 1]   # had it only before, only after
test <- mcnemar.test(tab, correct = FALSE)
exact <- binom.test(won, won + lost)
diff <- (won - lost) / n
half <- qnorm(0.975) * sqrt(won + lost - (won - lost)^2 / n) / n
odds <- c(won / lost, exact$conf.int / (1 - exact$conf.int))`),
  out: `list(n = n, tab = matrix(as.vector(tab), nrow(tab)), before = sum(tab[1, ]) / n, after = sum(tab[, 1]) / n, won = won, lost = lost, chi = test$statistic[[1]], p = test$p.value, pe = exact$p.value, diff = diff, lo = diff - half, hi = diff + half, or = as.list(odds))`,
  show: 'tab; test; exact; c(diff = diff, low = diff - half, high = diff + half); odds' }),

  corr: (raw, o) => ({ code: `n <- nrow(d)
pearson <- cor.test(d$x, d$y)
spearman <- suppressWarnings(cor.test(d$x, d$y, method = "spearman"))
kendall <- suppressWarnings(cor.test(d$x, d$y, method = "kendall"))
# Confidence intervals of rank correlations: Bonett and Wright 2000
rs <- spearman$estimate[[1]]; ci_s <- if (n > 3) tanh(atanh(rs) + c(-1, 1) * qnorm(0.975) * sqrt((1 + rs^2 / 2) / (n - 3))) else c(NA, NA)
tau <- kendall$estimate[[1]]; ci_k <- if (n > 4) tanh(atanh(tau) + c(-1, 1) * qnorm(0.975) * sqrt(0.437 / (n - 4))) else c(NA, NA)
line <- coef(lm(y ~ x, data = d))${o.tail ? `
one_sided <- sapply(c("pearson", "spearman", "kendall"), function(m) suppressWarnings(cor.test(d$x, d$y, method = m${ALT(o)}))$p.value)` : ''}`,
  out: `ci <- if (is.null(pearson$conf.int)) c(NA, NA) else as.vector(pearson$conf.int)
list(n = n, all = data.frame(id = c("pearson", "spearman", "kendall"), r = c(pearson$estimate[[1]], rs, tau), lo = c(ci[1], ci_s[1], ci_k[1]), hi = c(ci[2], ci_s[2], ci_k[2]), p = ${o.tail ? 'unname(one_sided)' : 'c(pearson$p.value, spearman$p.value, kendall$p.value)'}), t = pearson$statistic[[1]], df = pearson$parameter[[1]], line = as.vector(line))`,
  show: `pearson; spearman; ci_s; kendall; ci_k${o.tail ? '; one_sided' : ''}` }),

  // Every two of the chosen columns, each pair with the people who have both values.
  cmat: (raw, o) => ({ code: `x <- as.matrix(d); at <- t(combn(ncol(x), 2))
pairs <- do.call(rbind, lapply(seq_len(nrow(at)), function(k) {
  u <- x[, at[k, ]]; u <- u[complete.cases(u), , drop = FALSE]; n <- nrow(u)
  test <- if (n > 3) suppressWarnings(tryCatch(cor.test(u[, 1], u[, 2], method = ${q(o.how)}${ALT(o)}), error = function(e) NULL)); r <- if (is.null(test)) NA else test$estimate[[1]]
  half <- ${o.how === 'pearson' ? '1 / sqrt(n - 3)' : o.how === 'spearman' ? 'sqrt((1 + r^2 / 2) / (n - 3))' : 'if (n > 4) sqrt(0.437 / (n - 4)) else NA'}; ci <- if (is.na(r)) c(NA, NA) else tanh(atanh(r) + c(-1, 1) * qnorm(0.975) * half)   # ${o.how === 'pearson' ? 'Fisher\u2019s z' : 'Bonett and Wright 2000'}
  data.frame(i = at[k, 1], j = at[k, 2], n = n, r = r, lo = ci[1], hi = ci[2], p = if (is.null(test)) NA else test$p.value)
}))
pairs$padj <- p.adjust(pairs$p, ${q(o.adjust || 'none')})`, out: 'list(pairs = pairs)', show: 'pairs' }),

  binom: (raw, o) => ({ code: lines(raw && `n <- nrow(d); x <- sum(d$y == levels(d$y)[1])`, `test <- binom.test(x, n, p = ${num(o.share)})   # exact, with the interval of Clopper and Pearson
wilson <- prop.test(x, n, correct = FALSE)$conf.int   # Wilson's interval, closer to 95% with few people
p <- ${o.tail ? `binom.test(x, n, p = ${num(o.share)}${ALT(o)})` : 'test'}$p.value
h <- 2 * asin(sqrt(x / n)) - 2 * asin(sqrt(${num(o.share)}))   # Cohen's h`),
  out: `list(x = x, n = n, est = x / n, lo = test$conf.int[1], hi = test$conf.int[2], wlo = wilson[1], whi = wilson[2], p = p, h = h)`, show: `test${o.tail ? '; p' : ''}; wilson; h` }),

  gof: (raw, o) => ({ code: lines(raw && 'tab <- table(d$y)', `share <- ${vec(o.ratio, num)}; share <- share / sum(share)   # what was expected
test <- suppressWarnings(chisq.test(tab, p = share))
size <- sqrt(test$statistic[[1]] / sum(tab))   # Cohen's w`, `simulated <- if (min(test$expected) < 5) { set.seed(1); chisq.test(tab, p = share, simulate.p.value = TRUE, B = 100000)$p.value } else NA`),
  out: `list(n = sum(tab), seen = as.vector(tab), expected = as.vector(test$expected), z = as.vector(test$stdres), chi = test$statistic[[1]], df = test$parameter[[1]], p = test$p.value, ps = simulated, w = size)`, show: 'test; test$expected; test$stdres; size; simulated' }),

  t1: (raw, o) => ({ code: lines(raw ? `n <- nrow(d); m <- mean(d$y); s <- sd(d$y)\ntest <- t.test(d$y, mu = ${num(o.mu)})` : lines(ONE_SAMPLE, `test <- one_sample(m, s, n, mu = ${num(o.mu)})`),
    raw && lines(NORMAL, `shapiro <- normal(d$y)`), SMD, `cohen <- c((m - ${num(o.mu)}) / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`, SIDE(o)),
  out: `${ONE(o)}\nlist(n = n, mean = m, sd = s, test = one(test), d = as.list(cohen)${raw ? ', shapiro = shapiro' : ''})`, show: `test${o.tail ? '; one_sided(test)' : ''}; cohen${raw ? '; shapiro' : ''}` }),

  desc: (raw, o) => describe(o, false), table1: (raw, o) => describe(o, true),
};
const ONE_SAMPLE = `# The t test of one mean, from the mean, the SD and the number of people
one_sample <- function(m, s, n, mu = 0) { se <- s / sqrt(n); t <- (m - mu) / se
  list(statistic = c(t = t), parameter = c(df = n - 1), p.value = 2 * pt(-abs(t), n - 1), conf.int = m + c(-1, 1) * qt(0.975, n - 1) * se) }`;

// A table of counts: groups in the rows. With two rows and two columns also the risks, and how they compare.
const LAYERS = `# The same table in each layer, and all layers together: Cochran, Mantel and Haenszel
layers <- layers[, , apply(layers, 3, sum) > 1, drop = FALSE]
mh <- tryCatch(mantelhaen.test(layers, correct = FALSE), error = function(e) NULL)`;
const BRESLOW = `odds_in <- t(apply(layers, 3, function(x) exp(log(x[1, 1] * x[2, 2] / x[1, 2] / x[2, 1]) + c(0, -1, 1) * qnorm(0.975) * sqrt(sum(1 / x)))))
# Do the layers share one odds ratio? Breslow and Day
breslow_day <- function(tabs, or) {
  part <- apply(tabs, 3, function(x) { m <- rowSums(x); k <- sum(x[, 1]); A <- or - 1; B <- -(or * (m[1] + k) + m[2] - k); C <- or * m[1] * k
    a <- if (abs(A) < 1e-9) m[1] * k / sum(x) else { root <- (-B + c(-1, 1) * sqrt(B^2 - 4 * A * C)) / (2 * A); root[root >= max(0, k - m[2]) & root <= min(m[1], k)][1] }
    (x[1, 1] - a)^2 * sum(1 / c(a, m[1] - a, k - a, m[2] - k + a)) }); part <- part[is.finite(part)]
  c(chi = sum(part), df = length(part) - 1, p = if (length(part) > 1) pchisq(sum(part), length(part) - 1, lower.tail = FALSE) else NA)
}
alike <- if (is.null(mh)) c(NA, NA, NA) else breslow_day(layers, mh$estimate[[1]])`;
// More than two groups, or more than two answers: each group against the control group (row k), by the first answer and the others together.
const AGAINST = k => `# Each group against the control group: how often the first answer was given
against <- function(i, k) { a <- tab[c(i, k), 1]; m <- rowSums(tab)[c(i, k)]; b <- m - a; p <- a / m; z <- c(0, -1, 1) * qnorm(0.975)
  unname(c(p[1] - p[2] + z * sqrt(sum(p * (1 - p) / m)), exp(log(p[1] / p[2]) + z * sqrt(sum(1 / a - 1 / m))), exp(log(a[1] * b[2] / b[1] / a[2]) + z * sqrt(sum(1 / a, 1 / b))))) }   # difference, risk ratio, odds ratio
compared <- t(sapply(setdiff(seq_len(nrow(tab)), ${k}), against, k = ${k})); colnames(compared) <- c("rd", "rd_low", "rd_high", "rr", "rr_low", "rr_high", "or", "or_low", "or_high")`;
function counts({ r, c, n, layers, base }, exactFirst) {
  const two = r === 2 && c === 2, exact = exactFirst || two;
  return { code: lines(`chi <- suppressWarnings(chisq.test(tab, correct = FALSE))`, `G <- 2 * sum(ifelse(tab > 0, tab * log(tab / chi$expected), 0)); pG <- pchisq(G, chi$parameter[[1]], lower.tail = FALSE)   # the likelihood ratio test`, two && `yates <- suppressWarnings(chisq.test(tab))   # with Yates' continuity correction`, exact && FISHER(!two && n > SIMULATE_FROM),
    `cramer <- sqrt(chi$statistic[[1]] / sum(tab) / (min(dim(tab)) - 1))`,
    two && `size <- rowSums(tab); risk <- tab[, 1] / size; z <- qnorm(0.975)
difference <- risk[1] - risk[2]; difference <- difference + c(0, -1, 1) * z * sqrt(sum(risk * (1 - risk) / size))
ratio <- exp(log(risk[1] / risk[2]) + c(0, -1, 1) * z * sqrt(sum(1 / tab[, 1] - 1 / size)))
odds <- exp(log(tab[1, 1] * tab[2, 2] / tab[1, 2] / tab[2, 1]) + c(0, -1, 1) * z * sqrt(sum(1 / tab)))`, base && AGAINST(base), layers && LAYERS, layers && two && BRESLOW),
  out: `sure <- function(x) as.list(ifelse(is.finite(x), x, NA))
list(tab = matrix(as.vector(tab), nrow(tab)), expected = unname(chi$expected), chi = chi$statistic[[1]], df = chi$parameter[[1]], p = chi$p.value, G = G, pG = pG, v = cramer${layers ? `, layers = list(names = dimnames(layers)[[3]], tabs = lapply(seq_len(dim(layers)[3]), function(k) matrix(as.vector(layers[, , k]), nrow(tab))), chi = if (is.null(mh)) NA else mh$statistic[[1]], df = if (is.null(mh)) NA else mh$parameter[[1]], p = if (is.null(mh)) NA else mh$p.value${two ? ', odds = lapply(seq_len(nrow(odds_in)), function(k) sure(unname(odds_in[k, ]))), or = if (is.null(mh)) NULL else sure(c(mh$estimate[[1]], mh$conf.int)), alike = sure(unname(alike))' : ''})` : ''}${two ? `, yates = yates$p.value, yc = yates$statistic[[1]], rd = sure(unname(difference)), rr = sure(unname(ratio)), or = sure(odds), orx = sure(c(exact$estimate[[1]], exact$conf.int))` : ''}${base ? ', against = lapply(seq_len(nrow(compared)), function(k) sure(unname(compared[k, ])))' : ''}${exact ? ', pe = exact$p.value, simulated = simulated' : ''})`,
  show: `tab; round(chi$expected, 1); chi; c(G = G, p = pG); cramer${layers ? `; layers; mh${two ? '; odds_in; alike' : ''}` : ''}${two ? '; yates; difference; ratio; odds' : ''}${base ? '; compared' : ''}${exact ? '; exact' : ''}` };
}
// One column after the other, for each group of `by`. For Table 1 with tests: Welch or ANOVA for means, ranks for medians, chi-square or Fisher for counts.
const SHAPE = `# Skewness and excess kurtosis with their standard errors, as in SPSS, SAS and jamovi
shape <- function(v) { n <- length(v); m <- mean(v); s2 <- mean((v - m)^2); if (n < 4 || s2 == 0) return(rep(NA, 4)); g1 <- mean((v - m)^3) / s2^1.5; g2 <- mean((v - m)^4) / s2^2 - 3; se <- sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3)))
  c(g1 * sqrt(n * (n - 1)) / (n - 2), se, (n - 1) / ((n - 2) * (n - 3)) * ((n + 1) * g2 + 6), 2 * se * sqrt((n^2 - 1) / ((n - 3) * (n + 5)))) }`;
function describe({ kinds, by, tests, n, shape, cuts = [] }, table) {
  const big = n > SIMULATE_FROM;
  return { code: lines(NORMAL, shape && SHAPE, `numbers <- function(x, g) do.call(rbind, lapply(split(x, g), function(v) { m <- sum(is.na(v)); v <- v[!is.na(v)]; w <- normal(v); s <- quantile(v, c(0.25, 0.5, 0.75), names = FALSE)
  data.frame(n = length(v), missing = m, mean = mean(v), sd = sd(v), median = s[2], q1 = s[1], q3 = s[3], min = if (length(v)) min(v) else NA, max = if (length(v)) max(v) else NA, w = w[1], p = w[2]${shape ? ', t(setNames(shape(v), c("skew", "skew_se", "kurt", "kurt_se")))' : ''}${cuts.length ? `, t(setNames(quantile(v, ${vec(cuts, x => num(x / 100))}, names = FALSE), ${vec(cuts, x => q(`p${x}`))}))` : ''}) }))`,
    `counts <- function(x, g) { tab <- table(x, g); matrix(as.vector(tab), nrow(tab)) }`,
    tests && `compare <- function(x, g, how) tryCatch({
  g <- droplevels(g[!is.na(x)]); x <- x[!is.na(x)]
  if (how == "mean") oneway.test(x ~ g)$p.value   # Welch's version: with two groups it is Welch's t test
  else if (how == "median") { if (nlevels(g) == 2) wilcox.test(x ~ g, exact = !anyDuplicated(x) && max(table(g)) < 50)$p.value else kruskal.test(x, g)$p.value }
  else { tab <- table(droplevels(x), g); e <- suppressWarnings(chisq.test(tab, correct = FALSE))
    if (mean(e$expected < 5) <= 0.2 && min(e$expected) >= 1) e$p.value
    else { ${big ? '' : 'v <- tryCatch(fisher.test(tab)$p.value, error = function(e) NULL); if (!is.null(v)) return(structure(v, exact = TRUE)); '}set.seed(1); structure(fisher.test(tab, simulate.p.value = TRUE, B = 100000)$p.value, exact = TRUE) } }
}, error = function(e) NA)`,
    `result <- list(${kinds.map((k, i) => `\n  v${i + 1} = ${k === 'count' ? 'counts' : 'numbers'}(d$v${i + 1}, d$g)`).join(',')})`,
    tests && `p <- list(${kinds.map((k, i) => `\n  v${i + 1} = compare(d$v${i + 1}, d$g, ${q(k)})`).join(',')})`),
  out: `list(sizes = as.vector(table(d$g)), vars = unname(result)${tests ? `, p = unname(lapply(p, function(x) list(p = as.numeric(x), exact = isTRUE(attr(x, "exact")))))` : ''})`, show: `result${tests ? '; p' : ''}` };
}

// ---- plots, with ggplot2
export const COLOURS = { colour: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], one: ['#257de0'], grey: ['#4d4d4d', '#8c8c8c', '#b8b8b8', '#6e6e6e', '#d0d0d0', '#333333', '#a0a0a0', '#5c5c5c'], black: ['#111111'] };
const THEME = `look <- theme_classic(base_size = 13) + theme(plot.title = element_text(face = "bold", size = 14), plot.subtitle = element_text(colour = "#444444", size = 11.5), axis.text = element_text(colour = "#222222"),
  strip.background = element_blank(), strip.text = element_text(face = "bold"), legend.title = element_text(size = 12), legend.position = "top", plot.margin = margin(10, 14, 10, 10))`;
export const KINDS = { t2: ['box', 'violin', 'means', 'qq'], mw: ['box', 'violin'], anova: ['box', 'violin', 'means', 'qq'], kw: ['box', 'violin'], chi: ['dodge', 'stack'], fisher: ['dodge', 'stack'], tpair: ['lines', 'pbox', 'dhist', 'dqq'], wilcox: ['lines', 'pbox', 'dhist'], mcnemar: ['twice'], corr: ['fit', 'points'], cmat: ['pairs', 'heat'], t1: ['hist', 'qq1'], binom: ['share'], gof: ['fitted'], desc: ['hist', 'qq1', 'box1', 'violin1', 'bars'], table1: [], ...MODEL_KINDS };
// What a plot of the values can show at once, and what it shows until the person says otherwise.
export const LAYERS_OF = { box: ['box', 'points'], pbox: ['box', 'points'], box1: ['box', 'points'], violin: ['violin', 'box'], violin1: ['violin', 'box'] };
export const kindsOf = (id, raw) => (raw || isModel(id) || ['chi', 'fisher', 'mcnemar', 'binom', 'gof'].includes(id) ? KINDS[id] : ['t2', 'anova'].includes(id) ? ['means'] : []);
// p: { kind, title, sub, x, y, colours, names: [before, after], n, mu, show: [violin, box, points] }
// Labels under the axis, of up to 15 letters a line, that would run into each other are turned. xs: the labels; w: the width they share, in inches.
// → how far the first one then reaches past the left of the axis, in points, or 0 when they fit.
const turned = (xs, w) => { const line = (l, max = 16) => { let at = 0, most = 0; for (const x of String(l).split(/\s+/)) { at = at && at + 1 + x.length < max ? at + 1 + x.length : x.length; most = Math.max(most, at); } return most; }; return Math.max(0, ...xs.map(l => line(l))) * 0.078 > 0.95 * w / xs.length ? Math.max(10, Math.round(72 * (line(xs[0], 28) * 0.078 * 0.82 - 0.5 * w / xs.length) - 25)) : 0; };
function plot(p) {
  const many = p.n > 1500, pal = COLOURS[p.colours] || COLOURS.colour, fill = k => vec(Array.from({ length: k }, (_, i) => pal[i % pal.length]), q);
  const across = p.kind === 'bars' && p.by ? Math.ceil(Math.sqrt(p.k)) + (p.k === 3) : 1, turn = turned(p.xs || [], (p.w - (p.kind === 'heat' ? 1.9 : 0.9)) / across), wrap = `scale_x_discrete(labels = scales::label_wrap(${turn ? 28 : 16}))`;
  const c1 = q(pal[0]), c2 = q(pal[1] || '#8c8c8c');
  const has = l => (p.show || LAYERS_OF[p.kind]).includes(l), box = (d, x, k) => lines(`ggplot(${d}, aes(${x}, y, colour = ${x}, fill = ${x})) +`, has('violin') && '  geom_violin(alpha = 0.18, linewidth = 0.6) +',
    has('box') && `  geom_boxplot(width = ${has('violin') ? 0.14 : 0.5}, fill = ${has('violin') ? '"white"' : 'NA'}, linewidth = 0.6${has('points') && many ? '' : has('points') || has('violin') ? ', outlier.shape = NA' : ''}) +`,
    has('points') && (!many || !has('box')) && `  geom_point(position = position_jitter(width = ${has('violin') ? 0.07 : 0.12}, height = 0, seed = 1), size = 1.6, alpha = ${many ? 0.2 : 0.55}) +`, `  scale_colour_manual(values = ${fill(k)}, guide = "none") + scale_fill_manual(values = ${fill(k)}, guide = "none") + ${wrap}`);
  const long = `long <- data.frame(id = rep(seq_len(nrow(d)), 2), g = factor(rep(1:2, each = nrow(d)), labels = ${vec(p.names || [], q)}), y = c(d$before, d$after))`;
  const hist = (d, v) => `ggplot(${d}, aes(${v})) + geom_histogram(bins = ${Math.max(6, Math.min(30, Math.ceil(Math.log2(p.n || 2) + 1) + 4))}, fill = ${c1}, colour = "white", linewidth = 0.3) + scale_y_continuous(expand = expansion(c(0, 0.05)))`;
  const qq = (d, v) => `ggplot(${d}, aes(sample = ${v})) + stat_qq_line(colour = "#8c8c8c") + stat_qq(colour = ${c1}, size = 1.6, alpha = 0.7)`;
  const facet = p.by ? ` + facet_wrap(~ g, scales = "free")` : '';
  const g = {
    box: () => box('d', 'g', p.k), pbox: () => [long, box('long', 'g', 2)],
    violin: () => box('d', 'g', p.k), violin1: () => box('d', 'g', p.k),
    means: () => [`bars <- transform(groups, name = factor(name, levels = name), half = qt(0.975, n - 1) * sd / sqrt(n))`, lines(`ggplot(bars, aes(name, mean, colour = name)) +`, `  geom_errorbar(aes(ymin = mean - half, ymax = mean + half), width = 0.12, linewidth = 0.7) + geom_point(size = 3.4) +`, `  scale_colour_manual(values = ${fill(p.k)}, guide = "none") + ${wrap}`)],
    qq: () => `${qq('d', 'y')} + facet_wrap(~ g, scales = "free")`, qq1: () => qq('d', 'y') + facet, hist: () => hist('d', 'y') + (p.mu == null ? facet : ` +\n  geom_vline(xintercept = ${num(p.mu)}, linetype = 2) + geom_vline(xintercept = mean(d$y), colour = ${c2}, linewidth = 0.9)`), box1: () => box('d', 'g', p.k),
    dhist: () => `${hist('data.frame(change = d$after - d$before)', 'change')} + geom_vline(xintercept = 0, linetype = 2)`, dqq: () => qq('data.frame(change = d$after - d$before)', 'change'),
    lines: () => [long, lines(`ggplot(long, aes(g, y)) +`, `  geom_line(aes(group = id), colour = "#9a9a9a", linewidth = 0.35, alpha = ${p.n > 150 ? 0.25 : 0.7}) + geom_point(aes(colour = g), size = 1.8, alpha = 0.75) +`, `  stat_summary(aes(group = 1), fun = ${p.middle}, geom = "line", linewidth = 1.3) + stat_summary(fun = ${p.middle}, geom = "point", size = 3.4) +`, `  scale_colour_manual(values = ${fill(2)}, guide = "none") + ${wrap}`)],
    points: () => `ggplot(d, aes(x, y)) + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.7})`,
    fit: () => lines(`ggplot(d, aes(x, y)) + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.7}) +`, `  geom_smooth(method = "lm", formula = y ~ x, colour = ${c2}, fill = ${c2}, alpha = 0.15, linewidth = 0.9)`),
    bars: () => [`shares <- as.data.frame(as.table(100 * prop.table(table(d$y, d$g), 2))); names(shares) <- c("y", "g", "share")`, `ggplot(shares, aes(y, share)) + geom_col(fill = ${c1}, width = 0.7) + geom_text(aes(label = sprintf("%.0f%%", share)), vjust = -0.5, size = 3.6) +\n  scale_y_continuous(expand = expansion(c(0, 0.12))) + ${wrap}${p.by ? ' + facet_wrap(~ g)' : ''}`],
    share: () => [`seen <- data.frame(g = ${q(p.names[0])}, est = 100 * x / n, lo = 100 * test$conf.int[1], hi = 100 * test$conf.int[2])`, lines(`ggplot(seen, aes(g, est)) + geom_hline(yintercept = ${num(100 * p.share)}, linetype = 2) + geom_col(width = 0.35, fill = ${c1}) +`, `  geom_errorbar(aes(ymin = lo, ymax = hi), width = 0.08, linewidth = 0.7) + scale_y_continuous(limits = c(0, 100), breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    fitted: () => [`seen <- data.frame(g = factor(names(tab), levels = names(tab)), n = as.vector(tab), e = as.vector(test$expected))`, lines(`ggplot(seen, aes(g, n)) + geom_col(width = 0.6, fill = ${c1}) + geom_text(aes(label = n), vjust = -0.5, size = 3.6) +`, `  geom_segment(aes(x = as.numeric(g) - 0.36, xend = as.numeric(g) + 0.36, y = e, yend = e), linetype = 2, linewidth = 0.8) + scale_y_continuous(expand = expansion(c(0, 0.12))) + ${wrap}`)],
    heat: () => [`name <- ${vec(p.names, q)}; cells <- with(pairs, data.frame(x = factor(name[i], levels = name), y = factor(name[j], levels = rev(name)), r = r))`, lines(`ggplot(cells, aes(x, y, fill = r)) + geom_tile(colour = "white", linewidth = 1) + geom_text(aes(label = ifelse(is.na(r), "", sprintf("%.2f", r)), colour = abs(r) > 0.6), size = 4) +`, `  scale_fill_gradient2(low = ${q(pal === COLOURS.colour ? '#f47230' : '#8c8c8c')}, mid = "#f4f4f4", high = ${c1}, limits = c(-1, 1), name = NULL) + scale_colour_manual(values = c("#222222", "white"), guide = "none") +`, `  ${wrap} + scale_y_discrete(labels = scales::label_wrap(16))`)],
    pairs: () => [`k <- ncol(x); name <- ${vec(p.names, q)}; side <- function(i) factor(name[i], levels = name)
cells <- expand.grid(i = seq_len(k), j = seq_len(k))
below <- do.call(rbind, lapply(which(cells$i > cells$j), function(c) data.frame(row = side(cells$i[c]), col = side(cells$j[c]), x = x[, cells$j[c]], y = x[, cells$i[c]])))
below <- below[complete.cases(below), ]
shape <- do.call(rbind, lapply(seq_len(k), function(i) { v <- x[!is.na(x[, i]), i]; h <- density(v); at <- range(v); data.frame(row = side(i), col = side(i), x = h$x, base = at[1], y = at[1] + 0.95 * diff(at) * h$y / max(h$y)) }))
middle <- function(i) mean(range(x[, i], na.rm = TRUE))
above <- with(pairs, data.frame(row = side(i), col = side(j), x = sapply(j, middle), y = sapply(i, middle), label = ifelse(is.na(r), "", sprintf("%.2f", r))))`,
    lines(`ggplot(below, aes(x, y)) + geom_point(colour = ${c1}, size = 1, alpha = ${many ? 0.2 : 0.5}) + geom_smooth(method = "lm", formula = y ~ x, se = FALSE, colour = ${c2}, linewidth = 0.7) +`, `  geom_ribbon(data = shape, aes(ymin = base, ymax = y), fill = ${c1}, alpha = 0.25) + geom_line(data = shape, colour = ${c1}) + geom_text(data = above, aes(label = label), size = 4.4) +`, `  facet_grid(row ~ col, scales = "free", labeller = label_wrap_gen(14)) + scale_x_continuous(n.breaks = 3) + scale_y_continuous(n.breaks = 3)`)],
    dodge: () => [`shares <- as.data.frame(as.table(100 * prop.table(tab, 1))); names(shares) <- c("g", "y", "share")`, lines(`ggplot(shares, aes(g, share, fill = y)) +`, `  geom_col(position = position_dodge(0.8), width = 0.76) + geom_text(aes(label = sprintf("%.0f%%", share)), position = position_dodge(0.8), vjust = -0.5, size = 3.6) +`, `  scale_fill_manual(values = ${fill(p.k)}) + scale_y_continuous(limits = c(0, 108), breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    stack: () => [`shares <- as.data.frame(as.table(100 * prop.table(tab, 1))); names(shares) <- c("g", "y", "share")`, lines(`ggplot(shares, aes(g, share, fill = y)) +`, `  geom_col(width = 0.6, colour = "white", linewidth = 0.6) + geom_text(aes(label = ifelse(share < 4, "", sprintf("%.0f%%", share))), position = position_stack(0.5), size = 3.6) +`, `  scale_fill_manual(values = ${fill(p.k)}) + scale_y_continuous(breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    twice: () => [`shares <- data.frame(g = factor(1:2, labels = ${vec(p.names || [], q)}), share = 100 * c(sum(tab[1, ]), sum(tab[, 1])) / sum(tab))`, lines(`ggplot(shares, aes(g, share, fill = g)) + geom_col(width = 0.5) + geom_text(aes(label = sprintf("%.1f%%", share)), vjust = -0.5, size = 4) +`, `  scale_fill_manual(values = ${fill(2)}, guide = "none") + scale_y_continuous(limits = c(0, 108), breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    ...modelPlots(p, { fill, c1, c2, wrap, many }),
  }[p.kind]();
  const [before, main, after] = Array.isArray(g) ? g : ['', g], text = Object.entries({ title: p.title, subtitle: p.sub, x: p.x, y: p.y, ...(['dodge', 'stack'].includes(p.kind) && { fill: p.legend }), ...(p.grouped && { colour: p.legend, fill: p.legend }), ...(p.kind === 'power' && p.grouped && { linetype: p.legend }) }).map(([k, v]) => `${k} = ${v ? q(v) : 'NULL'}`).join(', ');
  return lines(THEME, before, `figure <- ${main} +\n  labs(${text}) + look${turn ? ` + theme(axis.text.x = element_text(angle = 35, hjust = 1), plot.margin = margin(10, 14, 10, ${turn}))` : ''}${p.kind === 'pairs' ? ' + theme(panel.border = element_rect(fill = NA, colour = "#c8c8c8"), axis.line = element_blank(), axis.text = element_text(size = 8))' : p.kind === 'heat' || p.kind === 'agree' ? ' + theme(axis.line = element_blank(), axis.ticks = element_blank(), legend.position = "right")' : ''}`, after);
}

// ---- one test, ready to run
// input: { cols, pick, nums, opts }: the table and the chosen columns, or the numbers from a paper.
// → { stop: [why, values] } when it cannot run, else { code, script(name, plot), draw(plot), facts }.
export const stop = (why, v) => ({ stop: [why, v] });
const NUMERIC = new Set(['num', 'rank']);
const READ = `data <- read.csv("data.csv", check.names = FALSE, colClasses = "character", na.strings = "", fileEncoding = "UTF-8-BOM")`;
// Groups in separate columns, such as Drug_SBP and Placebo_SBP: the words that all names share say what was measured, the rest is the group.
export function wideNames(names) {
  const parts = names.map(n => n.split(/[\s_.:·-]+/).filter(Boolean)), same = (i, end) => parts.every(p => p.length > 1 && (end ? p.at(-1 - i) : p[i])?.toLowerCase() === (end ? parts[0].at(-1 - i) : parts[0][i])?.toLowerCase()), short = Math.min(...parts.map(p => p.length));
  let a = 0, z = 0; while (a < short - 1 && same(a)) a++; while (z < short - 1 - a && same(z, true)) z++;
  const groups = parts.map(p => p.slice(a, p.length - z).join(' ')); return new Set(groups).size < names.length ? { y: '', groups: names } : { y: [...parts[0].slice(0, a), ...parts[0].slice(parts[0].length - z)].join(' '), groups: a || z ? groups : names };
}
// One row for each value, with its group, as the tests want it. Blank cells are not people: the columns may have different lengths.
function widen(list) {
  const labels = wideNames(list.map(c => c.name)).groups, nums = [], cells = [], of = [];
  list.forEach((c, k) => c.cells.forEach((x, i) => { if (BLANK.test(x) && c.nums[i] === null) return; nums.push(c.nums[i]); cells.push(x); of.push(labels[k]); }));
  return { cols: [{ name: '', cells, nums, levels: [], type: 'number' }, { name: '', cells: of, levels: labels, type: 'group' }], labels,
    file: lines(READ, `wide <- data.frame(lapply(data[${vec(list.map(c => c.name), q)}], as.numeric)); names(wide) <- ${vec(labels, q)}`, `d <- stack(wide); names(d) <- c("y", "g")   # one row for each value, with its group`, `d <- d[complete.cases(d), , drop = FALSE]; d$g <- droplevels(d$g)`) };
}
// Text of several scripts in one: what the first already defines or reads is not written again.
const SHARED = () => [READ, NORMAL, SMD, PAIRS, PAIRS_T, DUNN, SHAPE, ONE_SAMPLE, ...SHARED_MODELS, GROUPS, 'library(ggplot2)', THEME];
function once(texts) { let all = ''; return texts.map(x => { for (const k of SHARED()) if (all.includes(k) && k !== GROUPS) x = x.split(k).join(''); all += x; return x.replace(/\n{3,}/g, '\n\n').trim(); }); }
const HEADER = (title, raw) => [`# ${title}`, '# Made with Pooled, https://pooled-app.github.io', ...(raw ? ['# Keep data.csv in the same folder as this script. It holds your table; this script does not.'] : []), ''].join('\n');
// All results in one script. l: [{ title, text (its own script), file (the table it reads, or '') }].
export function together(l) {
  let at = ''; const files = [...new Set(l.map(x => x.file).filter(Boolean))], own = l.map(x => x.text.replace(/^# .*\n# Made with Pooled.*\n(# Keep data\.csv.*\n)?/, '')), body = once(own).map((x, i) => {
    const { file, title } = l[i], read = file && file !== at ? `${READ.replace('data.csv', file)}\n` : ''; at = file || at;
    return `# ---- ${i + 1}. ${title.replace(/\s+/g, ' ')}\n${read}${x.split(READ).join('').replace('ggsave("figure.png"', `ggsave("figure-${i + 1}.png"`).trim()}`;
  });
  return ['# Statistics', '# Made with Pooled, https://pooled-app.github.io', ...(files.length ? [`# Keep ${files.join(' and ')} in the same folder as this script.`] : []), '', body.join('\n\n\n'), ''].join('\n');
}

export function build(id, input) {
  const { pick = {}, cols, opts = {} } = input; if (!(pick.ys?.length > 1)) { const b = single(id, input); return b.stop ? b : { ...b, code: `local({\n${b.inner}\n})`, script: (title, p) => `${HEADER(title, b.facts.raw)}${once([b.say(p)])[0]}\n` }; }
  // Several outcomes in one go: each is the whole test of its own, and an outcome that cannot run says why and leaves the others alone.
  const parts = pick.ys.map(y => ({ name: cols[y].name, ...single(id, { ...input, pick: { ...pick, y } }) })), ok = parts.filter(x => !x.stop), adjust = q(opts.adjust || 'none'); if (!ok.length) return { stop: parts[0].stop };
  let k = 0; for (const x of parts) x.at = x.stop ? -1 : k++;
  return { parts, facts: { ...ok[0].facts, many: true }, code: `local({\nparts <- list(${ok.map(x => `local({\n${x.before}\nlist(main = ${x.p}, r = {\n${x.after}\n})\n})`).join(',\n')})\nlist(parts = lapply(parts, function(x) x$r), p = as.list(p.adjust(vapply(parts, function(x) as.numeric(x$main), 0), ${adjust})))\n})`,
    draw: p => parts[p.of].draw(p),
    script: (title, p) => `${HEADER(title, true)}p_values <- c()\n\n${once(parts.map((x, i) => (x.stop ? `# ${x.name}: this test cannot run` : `# ---- ${x.name.replace(/\s+/g, ' ')}\n${x.say(p && p.of === i ? p : null)}\np_values[${q(x.name)}] <- ${x.p}`))).join('\n\n')}\n\n# All outcomes together\nprint(p.adjust(p_values, ${adjust}))\n` };
}
function single(id, { cols = null, pick = {}, nums = null, opts = {} }) {
  const T = testOf(id), raw = !nums, o = { ...opts }; let run = '', file = '', facts = { raw }, set = '', wide = null;
  if (raw) {
    if (!cols) return stop('Open your data first.');
    if (pick.cols) {
      const list = pick.cols.filter(i => i !== undefined).map(i => cols[i]); if (list.length < 2 || (T.two && list.length !== 2)) return stop('Choose the column of each group.'); if (new Set(list).size < list.length) return stop('Choose two different columns.');
      wide = widen(list); cols = wide.cols; pick = { y: 0, g: 1 }; if (T.two) [o.first, o.second] = wide.labels;
    }
    const LIST = ['any', 'terms', 'terms?', 'nums', 'answers', 'scores'], C = Object.fromEntries(Object.entries(T.needs).filter(([, k]) => !LIST.includes(k)).map(([k]) => [k, cols[pick[k]]])), n = cols[0]?.cells.length || 0;
    const missing = Object.entries(T.needs).find(([k, kind]) => !kind.endsWith('?') && !LIST.includes(kind) && !C[k]); if (missing) return stop('Choose the columns first.');
    const usable = (...keys) => Array.from({ length: n }, (_, i) => i).filter(i => keys.every(k => (NUMERIC.has(T.needs[k].replace('?', '')) ? C[k].nums[i] !== null : !BLANK.test(C[k].cells[i]))));
    const twin = (a, b) => C[a] === C[b];
    let parts, keep = false;
    if (isModel(id)) { const m = prepare(id, { cols, pick, o }); if (m.stop) return m; parts = m.parts; keep = !!m.keep; Object.assign(facts, m.facts); Object.assign(o, m.opts); }
    else if (['t2', 'mw', 'anova', 'kw', 'chi', 'fisher'].includes(id)) {
      const extra = ['s', 'w'].filter(k => C[k]); if (twin('y', 'g') || extra.some(k => twin(k, 'y') || twin(k, 'g'))) return stop('Choose two different columns.');
      let levels = C.g.levels, rows = usable('y', 'g', ...extra); if (T.two) { levels = [o.first, o.second]; if (levels[0] === levels[1] || !levels.every(l => C.g.levels.includes(l))) return stop('Choose two different groups.'); }
      if (C.w) { if (rows.some(i => !whole(C.w.nums[i]))) return stop('Counts must be whole numbers, 0 or more.'); rows = rows.filter(i => C.w.nums[i] > 0); }
      levels = levels.filter(l => rows.some(i => C.g.cells[i] === l)); rows = rows.filter(i => levels.includes(C.g.cells[i])); facts.used = rows.length; facts.levels = levels;
      const of = l => rows.filter(i => C.g.cells[i] === l);
      if (levels.length < 2) return stop('There is only one group with values.');
      if (NUMERIC.has(T.needs.y)) {
        const small = levels.find(l => of(l).length < 2); if (small !== undefined && ['t2', 'anova'].includes(id)) return stop('The group “{g}” has fewer than 2 values.', { g: small });
        if (new Set(rows.map(i => C.y.nums[i])).size < 2) return stop('Every value is the same, so there is nothing to compare.');
        if (['t2', 'anova'].includes(id) && levels[id === 't2' ? 'every' : 'some'](l => new Set(of(l).map(i => C.y.nums[i])).size < 2)) return stop('All values within a group are the same, so this test cannot measure the spread.');
        parts = { y: { col: C.y }, g: { col: C.g, levels } };
      } else {
        const said = C.y.levels.filter(l => rows.some(i => C.y.cells[i] === l)), event = said.includes(o.event) ? o.event : said[0], ys = [event, ...said.filter(l => l !== event)]; if (ys.length < 2) return stop('The outcome is the same for everyone, so there is nothing to compare.');
        if (levels.length === 2 && levels.includes(o.second)) levels = [levels.find(l => l !== o.second), o.second]; facts.levels = levels; facts.ys = ys; const at = levels.indexOf(o.second), many = (levels.length > 2 || ys.length > 2) && at >= 0; if (many) facts.base = at; const all = C.w ? rows.reduce((a, i) => a + C.w.nums[i], 0) : rows.length; Object.assign(o, { r: levels.length, c: ys.length, n: all, layers: !!C.s, base: many && at + 1 }); if (C.w) facts.weighted = C.w.name;
        const strata = C.s ? C.s.levels.filter(l => rows.some(i => C.s.cells[i] === l)) : []; if (C.s && strata.length < 2) return stop('The layers need at least two different answers.'); if (C.s) facts.layer = C.s.name;
        const cross = by => (C.w ? `xtabs(w ~ ${by.join(' + ')}, data = d)` : `table(${by.map(k => `d$${k}`).join(', ')})`);
        parts = { g: { col: C.g, levels }, y: { col: C.y, levels: ys }, ...(C.s && { s: { col: C.s, levels: strata } }), ...(C.w && { w: { col: C.w } }) }; set = lines(`tab <- ${cross(['g', 'y'])}`, C.s && `layers <- ${cross(['g', 'y', 's'])}`);
      }
    } else if (['tpair', 'wilcox', 'mcnemar'].includes(id)) {
      if (twin('before', 'after')) return stop('Choose two different columns.'); const rows = usable('before', 'after'); facts.used = rows.length; facts.names = [C.before.name, C.after.name];
      if (id === 'mcnemar') {
        const l = [...new Set(rows.flatMap(i => [C.before.cells[i], C.after.cells[i]]))].sort(natural); if (l.length !== 2) return stop('Both columns must hold the same two answers, such as yes and no. These hold: {list}', { list: l.slice(0, 6).join(', ') || '–' });
        if (rows.every(i => C.before.cells[i] === C.after.cells[i])) return stop('Nobody changed between the two times, so there is nothing to test.');
        const event = l.includes(o.event) ? o.event : pair(l)[0], ys = [event, l.find(x => x !== event)]; facts.ys = ys; parts = { before: { col: C.before, levels: ys }, after: { col: C.after, levels: ys } };
      } else {
        const change = rows.map(i => C.after.nums[i] - C.before.nums[i]); if (rows.length < 2) return stop('This needs at least 2 people with both values.');
        if (id === 'tpair' ? new Set(change).size < 2 : change.every(x => !x)) return stop('Everyone changed by the same amount, so there is nothing to test.');
        parts = { before: { col: C.before }, after: { col: C.after } };
      }
    } else if (id === 'corr') {
      if (twin('x', 'y')) return stop('Choose two different columns.'); const rows = usable('x', 'y'); facts.used = rows.length; if (rows.length < 4) return stop('This needs at least 4 people with both values.');
      if (['x', 'y'].some(k => new Set(rows.map(i => C[k].nums[i])).size < 2)) return stop('Every value is the same, so there is nothing to compare.'); parts = { x: { col: C.x }, y: { col: C.y } };
    } else if (id === 'cmat') {
      const list = (pick.vars || []).map(i => cols[i]).filter(Boolean); if (list.length < 3) return stop('Tick at least three columns.'); if (list.length > MOST) return stop('Tick {n} columns or fewer.', { n: MOST });
      const flat = list.find(c => new Set(c.nums.filter(x => x !== null)).size < 2); if (flat) return stop('Every value of “{name}” is the same, so it cannot be correlated.', { name: flat.name });
      o.how ||= 'pearson'; facts.names = list.map(c => c.name); facts.used = n; keep = true; parts = Object.fromEntries(list.map((c, i) => [`v${i + 1}`, { col: c }]));
    } else if (id === 'binom' || id === 'gof') {
      const rows = usable('y'), levels = C.y.all.filter(l => id === 'gof' || rows.some(i => C.y.cells[i] === l)); facts.used = rows.length; if (levels.length < 2) return stop('The outcome is the same for everyone, so there is nothing to compare.');
      if (id === 'binom') { const event = levels.includes(o.event) ? o.event : levels[0]; facts.names = [event]; facts.ys = [event]; parts = { y: { col: C.y, levels: [event, ...levels.filter(l => l !== event)] } }; if (!known(o.share)) return stop(SHARE); }
      else { o.ratio = levels.map(l => (o.expect?.[l] === undefined ? 1 : o.expect[l])); if (!o.ratio.every(x => x > 0)) return stop(RATIO); facts.levels = levels; facts.ratio = o.ratio; parts = { y: { col: C.y, levels } }; }
    } else if (id === 't1') {
      if (o.mu === null || !Number.isFinite(o.mu)) return stop('Type the value to compare with.'); const rows = usable('y'); facts.used = rows.length; if (rows.length < 2) return stop('This needs at least 2 values.');
      if (new Set(rows.map(i => C.y.nums[i])).size < 2) return stop('Every value is the same, so there is nothing to compare.'); parts = { y: { col: C.y } };
    } else {
      const chosen = (pick.vars || []).map(i => cols[i]).filter(c => c && c !== C.by); if (!chosen.length) return stop('Tick at least one column.');
      const by = C.by, levels = by ? by.levels : ['all'], how = c => (c.type !== 'number' ? 'count' : (o.median || []).includes(c.name) ? 'median' : 'mean'); keep = true;
      facts.vars = chosen.map(c => ({ name: c.name, kind: how(c), levels: c.all, ordered: c.type === 'ordinal', missing: c.cells.filter((x, i) => (c.type === 'number' ? c.nums[i] === null : BLANK.test(x)) && (!by || !BLANK.test(by.cells[i]))).length })); facts.levels = by ? levels : null; facts.by = by?.name; facts.used = by ? by.cells.filter(c => !BLANK.test(c)).length : n;
      parts = Object.fromEntries(chosen.map((c, i) => [`v${i + 1}`, c.type === 'number' ? { col: c } : { col: c, levels: c.all }]));
      const everyone = { cells: Array(n).fill('all'), name: '' }; parts.g = by ? { col: by, levels } : { col: everyone, levels: ['all'] };
      Object.assign(o, { kinds: facts.vars.map(v => v.kind), by: !!by, tests: id === 'table1' && !!by && o.tests, n: facts.used, shape: id === 'desc' && o.shape, cuts: id === 'desc' ? o.cuts || [] : [] }); facts.cuts = o.cuts;
    }
    const f = frame(parts, n, keep), tidy = keep && parts.g ? 'd <- d[!is.na(d$g), , drop = FALSE]' : ''; run = lines(f.run, tidy, set); file = lines(wide ? wide.file : pick.by == null && keep ? f.file.replace('factor(data[[""]], levels = c("all"))', 'factor(rep("all", nrow(data)))') : f.file, tidy, set); facts.dropped = n - facts.used;
  } else {
    const made = paper[T.paper](nums, id); if (made.stop) return made; run = file = made.code; Object.assign(facts, made.facts); Object.assign(o, made.opts); if (id === 't1' && (o.mu === null || !Number.isFinite(o.mu))) return stop('Type the value to compare with.'); if (id === 'binom' && !known(o.share)) return stop(SHARE);
  }
  const b = (body[id] || modelBody[id])(raw, o), fig = p => plot({ ...p, id, terms: facts.terms, times: facts.times, levels: facts.levels, grouped: o.grouped, percent: id === 'logit' ? '100 * ' : '', k: Math.max(facts.ys?.length || 0, facts.levels?.length || 1), names: facts.names, n: facts.used, goal: o.goal, xs: { bars: facts.vars?.[p.at]?.levels, heat: facts.names, pbox: facts.names, lines: facts.names, twice: facts.names, course: facts.times, people: facts.times, spread: facts.ys, agree: facts.names?.length > 2 ? facts.names : facts.ys, answers: facts.ys, emm: facts.terms?.[p.at || 0]?.levels }[p.kind] || (['box', 'violin', 'violin1', 'box1', 'means', 'dodge', 'stack', 'fitted'].includes(p.kind) && facts.levels) || [], middle: id === 'wilcox' ? 'median' : 'mean', share: o.share, ...(id === 't1' && { mu: o.mu }), ...(id === 'desc' && { by: !!o.by }) });
  // Only one column is drawn for the descriptives: p.at, its place among the ticked ones.
  const one = p => (id === 'desc' ? `d <- data.frame(y = d$v${(p.at || 0) + 1}, g = d$g); d <- d[!is.na(d$y), ]` : '');
  const work = ['cmat', 'binom', 'gof'].includes(id) || isModel(id) ? () => b.code : p => (p.kind === 'means' && raw ? GROUPS : '');   // the numbers that a plot needs
  return { facts, before: `${run}\n${b.code}`, after: b.out, p: b.p, inner: `${run}\n${b.code}\n${b.out}`,
    draw: p => `local({\n${lines(run, work(p), one(p), fig(p))}\nprint(figure)\n})`,
    say: p => [file, '', b.code, '', ...b.show.split('; ').map(x => `print(${x})`), ...(p ? ['', '# The plot', 'library(ggplot2)', one(p), fig(p), 'print(figure)', `ggsave("figure.png", figure, width = ${p.w}, height = ${p.h}, dpi = 300)`] : [])].filter(x => x !== false && x !== null).join('\n') };
}
const MOST = 12, SHARE = 'Type the percentage to compare with, above 0 and below 100.', RATIO = 'Each expected share must be a number above 0.', known = x => Number.isFinite(x) && x > 0 && x < 1;

// ---- the numbers from a paper
const whole = x => Number.isInteger(x) && x >= 0;
const paper = {
  plan,
  means({ rows }, id) {
    const l = rows.filter(r => [r.mean, r.sd, r.n].some(x => x !== null)); if (l.length < 2 || l.some(r => [r.mean, r.sd, r.n].includes(null))) return stop('Fill in the mean, the SD and N of each group.');
    if (l.some(r => r.sd < 0) || l.every(r => r.sd === 0) || (id === 'anova' && l.some(r => r.sd === 0))) return stop('An SD must be above 0.'); if (l.some(r => !whole(r.n) || r.n < 2)) return stop('N must be a whole number, 2 or more.');
    const names = l.map(r => r.name); if (new Set(names).size < names.length) return stop('Give each group a name of its own.');
    return { code: `groups <- data.frame(name = ${vec(names, q)}, n = ${vec(l.map(r => r.n))}, mean = ${vec(l.map(r => r.mean))}, sd = ${vec(l.map(r => r.sd))})`, facts: { levels: names, used: l.reduce((n, r) => n + r.n, 0) } };
  },
  counts({ rows, cols, cells }) {
    const all = cells.flat(); if (all.includes(null)) return stop('Fill in every count. Write 0 where there was nobody.'); if (!all.every(whole)) return stop('Counts must be whole numbers, 0 or more.');
    if (cells.some(r => !r.some(Boolean)) || cols.some((_, j) => cells.every(r => !r[j]))) return stop('Every row and every column needs at least one person.'); if (new Set(rows).size < rows.length || new Set(cols).size < cols.length) return stop('Give each group a name of its own.');
    const n = all.reduce((a, b) => a + b, 0); return { code: `tab <- matrix(${vec(all)}, nrow = ${rows.length}, byrow = TRUE, dimnames = list(${vec(rows, q)}, ${vec(cols, q)}))`, facts: { levels: rows, ys: cols, used: n }, opts: { r: rows.length, c: cols.length, n } };
  },
  twice({ cells, cols, names }) {
    const all = cells.flat(); if (all.includes(null)) return stop('Fill in every count. Write 0 where there was nobody.'); if (!all.every(whole)) return stop('Counts must be whole numbers, 0 or more.');
    if (!cells[0][1] && !cells[1][0]) return stop('Nobody changed between the two times, so there is nothing to test.');
    return { code: `tab <- matrix(${vec(all)}, nrow = 2, byrow = TRUE, dimnames = list(before = ${vec(cols, q)}, after = ${vec(cols, q)}))`, facts: { ys: cols, names, used: all.reduce((a, b) => a + b, 0) } };
  },
  share({ x, n }) { if ([x, n].includes(null)) return stop('Fill in how many people had it, and how many there were.'); if (![x, n].every(whole) || x > n || n < 1) return stop('Counts must be whole numbers, and those who had it cannot be more than everyone.'); return { code: `x <- ${x}; n <- ${n}`, facts: { used: n, names: [''], ys: [''] } }; },
  fit({ rows }) {
    const l = rows.filter(r => r.n !== null || r.e !== null); if (l.length < 2 || l.some(r => r.n === null)) return stop('Fill in every count. Write 0 where there was nobody.'); if (!l.every(r => whole(r.n)) || !l.some(r => r.n)) return stop('Counts must be whole numbers, 0 or more.');
    const ratio = l.map(r => (r.e === null ? 1 : r.e)); if (!ratio.every(x => x > 0)) return stop(RATIO); const names = l.map(r => r.name); if (new Set(names).size < names.length) return stop('Give each group a name of its own.');
    return { code: `tab <- c(${l.map(r => `${q(r.name)} = ${r.n}`).join(', ')})`, facts: { levels: names, ratio, used: l.reduce((a, r) => a + r.n, 0) }, opts: { ratio } };
  },
  change: r => simple(r, 'Fill in the mean change, its SD and N.'), one: r => simple(r, 'Fill in the mean, the SD and N.'),
};
function simple({ mean, sd, n }, why) { if ([mean, sd, n].includes(null)) return stop(why); if (sd <= 0) return stop('An SD must be above 0.'); if (!whole(n) || n < 2) return stop('N must be a whole number, 2 or more.'); return { code: `m <- ${mean}; s <- ${sd}; n <- ${n}`, facts: { used: n } }; }
