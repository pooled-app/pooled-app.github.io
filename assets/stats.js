// The Statistics page's tests: how a table is read, and the R code of each test. No page code here.
//
// A test is a body of ordinary R that works on a data frame d. Pooled runs that body and asks for its numbers as JSON; the script
// people download is the same body, reading their own file, so the two cannot give different answers.
// Participants' rows are only ever put in the code that runs in this browser. The script never holds them.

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
export const canGroup = c => ['group', 'ordinal'].includes(c.type) && c.levels.length > 1 && c.levels.length <= 20;
// Which group is compared with which: a control group stands second, so that the difference reads "treatment minus control".
const CONTROL = /(?<!\p{L})(control|controls|non|normal|içmeyen|غير|طبيعي|طبيعية|placebo|no|none|usual|standard|sham|never|absent|negative|0|hayır|yok|kontrol|plasebo|standart|olağan|negatif|لا|ضابطة|الضابطة|المعتادة|وهمي|وهمية|سلبي)(?!\p{L})/iu;
export function pair(levels) { const c = levels.find(l => CONTROL.test(l)) ?? levels[0]; return [levels.find(l => l !== c) ?? '', c]; }

// ---- the list of tests
// needs: what is chosen for a test. num: a column of numbers, rank: of numbers or ordered scores, grp: of groups, any: several columns. paper: the numbers a paper gives.
export const TESTS = [
  { id: 't2', set: 'Compare groups', name: 't test', sub: 'two groups, means', needs: { y: 'num', g: 'grp' }, two: true, paper: 'means' },
  { id: 'mw', set: 'Compare groups', name: 'Mann-Whitney U test', sub: 'two groups, ranks', needs: { y: 'rank', g: 'grp' }, two: true },
  { id: 'anova', set: 'Compare groups', name: 'One-way ANOVA', sub: 'three or more groups, means', needs: { y: 'num', g: 'grp' }, paper: 'means' },
  { id: 'kw', set: 'Compare groups', name: 'Kruskal-Wallis test', sub: 'three or more groups, ranks', needs: { y: 'rank', g: 'grp' } },
  { id: 'chi', set: 'Compare groups', name: 'Chi-square test', sub: 'counts and percentages', needs: { g: 'grp', y: 'grp' }, paper: 'counts' },
  { id: 'fisher', set: 'Compare groups', name: 'Fisher’s exact test', sub: 'small counts', needs: { g: 'grp', y: 'grp' }, paper: 'counts' },
  { id: 'tpair', set: 'Before and after', name: 'Paired t test', sub: 'the same people twice, means', needs: { before: 'num', after: 'num' }, paper: 'change' },
  { id: 'wilcox', set: 'Before and after', name: 'Wilcoxon signed-rank test', sub: 'the same people twice, ranks', needs: { before: 'rank', after: 'rank' } },
  { id: 'mcnemar', set: 'Before and after', name: 'McNemar’s test', sub: 'the same people twice, yes or no', needs: { before: 'grp', after: 'grp' }, paper: 'twice' },
  { id: 'corr', set: 'Look for a relation', name: 'Correlation', sub: 'Pearson, Spearman, Kendall', needs: { x: 'num', y: 'num' } },
  { id: 't1', set: 'One group', name: 'One-sample t test', sub: 'a mean against a known value', needs: { y: 'num' }, paper: 'one' },
  { id: 'desc', set: 'Describe the sample', name: 'Descriptive statistics', sub: 'mean, median, normality', needs: { vars: 'any', by: 'grp?' } },
  { id: 'table1', set: 'Describe the sample', name: 'Table 1', sub: 'who was in the study', needs: { vars: 'any', by: 'grp?' } },
];
export const testOf = id => TESTS.find(x => x.id === id);
export const SETS = [...new Set(TESTS.map(x => x.set))];

// ---- writing R
const q = s => JSON.stringify(String(s)).replace(/[\u202a-\u202e\u2066-\u2069]/g, c => `\\u${c.charCodeAt(0).toString(16)}`),   // R refuses direction marks as they are
  vec = (l, f = String) => `c(${l.map(f).join(', ')})`, num = x => (x === null || !Number.isFinite(x) ? 'NA' : String(x));
const lines = (...l) => l.filter(x => x !== null && x !== false && x !== '').join('\n');

// The data frame d, from the rows (to run) and from the person's own file (in the script).
// parts: { name in d: { col, levels? } }; levels makes it a factor. keep: rows with something missing stay (Table 1, descriptives).
function frame(parts, n, keep) {
  const list = Object.entries(parts), join = f => list.map(([k, p]) => `  ${k} = ${f(p)}`).join(',\n');
  const at = p => { const m = new Map(p.levels.map((l, i) => [l, i + 1])); return p.col.cells.map(c => m.get(c) ?? 'NA'); };
  const all = keep ? '' : 'd <- d[complete.cases(d), , drop = FALSE]';
  return {
    run: lines(`d <- data.frame(\n${join(p => (p.levels ? `factor(${vec(at(p))}, levels = 1:${p.levels.length}, labels = ${vec(p.levels, q)})` : `as.numeric(${vec(p.col.nums, num)})`))})`, all),
    file: lines(`data <- read.csv("data.csv", check.names = FALSE, colClasses = "character", na.strings = "", fileEncoding = "UTF-8-BOM")`,
      `d <- data.frame(\n${join(p => (p.levels ? `factor(data[[${q(p.col.name)}]], levels = ${vec(p.levels, q)})` : `as.numeric(data[[${q(p.col.name)}]])`))})`, all && `${all}   # people with every value`),
  };
}
// The person's table as data.csv, the file the script reads: numbers with a point, nothing where a value is missing.
export function dataCSV(cols) {
  const cell = s => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s), at = (c, i) => (c.type === 'number' ? (c.nums[i] === null ? '' : String(c.nums[i])) : BLANK.test(c.cells[i]) ? '' : c.cells[i]);
  return '\ufeff' + [cols.map(c => cell(c.name)), ...cols[0].cells.map((_, i) => cols.map(c => cell(at(c, i))))].map(r => r.join(',')).join('\r\n') + '\r\n';
}

// What a test gives back, in the shapes the page reads.
const ONE = `one <- function(x) list(t = x$statistic[[1]], df = x$parameter[[1]], p = x$p.value, lo = x$conf.int[1], hi = x$conf.int[2])`;
const GROUPS = `groups <- data.frame(name = levels(d$g), n = as.vector(table(d$g)), mean = as.vector(tapply(d$y, d$g, mean)), sd = as.vector(tapply(d$y, d$g, sd)),
  median = as.vector(tapply(d$y, d$g, median)), q1 = as.vector(tapply(d$y, d$g, quantile, 0.25)), q3 = as.vector(tapply(d$y, d$g, quantile, 0.75)))`;
const NORMAL = `normal <- function(x) if (length(x) >= 3 && length(x) <= 5000 && diff(range(x)) > 0) unlist(shapiro.test(x)[c("statistic", "p.value")], use.names = FALSE) else c(NA, NA)`;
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
const DUNN = `# Dunn's test for every two groups, with the correction for ties; p values adjusted by Holm's method
dunn <- function(y, g) {
  r <- rank(y); N <- length(y); n <- as.vector(table(g)); m <- as.vector(tapply(r, g, mean)); ties <- table(y)
  at <- t(combn(length(n), 2)); i <- at[, 1]; j <- at[, 2]
  z <- (m[i] - m[j]) / sqrt((N * (N + 1) / 12 - sum(ties^3 - ties) / (12 * (N - 1))) * (1 / n[i] + 1 / n[j])); p <- 2 * pnorm(-abs(z))
  data.frame(a = levels(g)[i], b = levels(g)[j], z = z, p1 = p, p = p.adjust(p, "holm"))
}`;
const FISHER = big => (big ? `set.seed(1)
exact <- fisher.test(tab, simulate.p.value = TRUE, B = 100000); simulated <- TRUE   # too many people for the exact sum`
  : `simulated <- FALSE
exact <- tryCatch(fisher.test(tab), error = function(e) {   # the exact sum can be too long for a larger table
  simulated <<- TRUE; set.seed(1); fisher.test(tab, simulate.p.value = TRUE, B = 100000) })`);
const SIMULATE_FROM = 1000;

const body = {
  t2: raw => ({ code: lines(raw ? lines(GROUPS, `a <- d$y[d$g == levels(d$g)[1]]\nb <- d$y[d$g == levels(d$g)[2]]`, `welch <- t.test(a, b)\nstudent <- t.test(a, b, var.equal = TRUE)`)
    : `# The t test from means, SDs and group sizes
two_groups <- function(m, s, n, equal) {
  v <- s^2 / n; diff <- m[1] - m[2]
  if (equal) { df <- sum(n) - 2; se <- sqrt(sum((n - 1) * s^2) / df * sum(1 / n)) } else { df <- sum(v)^2 / sum(v^2 / (n - 1)); se <- sqrt(sum(v)) }
  list(statistic = c(t = diff / se), parameter = c(df = df), p.value = 2 * pt(-abs(diff / se), df), conf.int = diff + c(-1, 1) * qt(0.975, df) * se)
}
welch <- with(groups, two_groups(mean, sd, n, equal = FALSE))
student <- with(groups, two_groups(mean, sd, n, equal = TRUE))`,
  SMD, `k <- sqrt(sum(1 / groups$n))
cohen <- c(student$statistic[[1]] * k, d_ci(student$statistic[[1]], student$parameter[[1]], k))`, raw && lines(NORMAL, `shapiro <- sapply(split(d$y, d$g), normal)`, LEVENE)),
  out: `${ONE}\nlist(groups = groups, diff = groups$mean[1] - groups$mean[2], welch = one(welch), student = one(student), d = as.list(cohen)${raw ? `, shapiro = data.frame(name = groups$name, w = shapiro[1, ], p = shapiro[2, ]), levene = list(f = spread$F[1], p = spread$P[1])` : ''})`,
  show: raw ? 'groups; welch; student; cohen; shapiro; spread' : 'groups; welch; student; cohen' }),

  mw: () => ({ code: lines(GROUPS, `a <- d$y[d$g == levels(d$g)[1]]\nb <- d$y[d$g == levels(d$g)[2]]`,
    `# Exact for fewer than 50 people in each group without ties; otherwise the normal approximation with continuity correction
exact <- !anyDuplicated(d$y) && max(groups$n) < 50
test <- tryCatch(wilcox.test(a, b, exact = exact, conf.int = TRUE), error = function(e) wilcox.test(a, b, exact = exact))
U <- min(test$statistic, prod(groups$n) - test$statistic)
rank_biserial <- 2 * test$statistic[[1]] / prod(groups$n) - 1`),
  out: `list(groups = groups, exact = exact, U = U, p = test$p.value, shift = if (is.null(test$estimate)) NA else test$estimate[[1]], lo = if (is.null(test$conf.int)) NA else test$conf.int[1], hi = if (is.null(test$conf.int)) NA else test$conf.int[2], r = rank_biserial)`,
  show: 'groups; test; U; rank_biserial' }),

  anova: (raw, o) => ({ code: lines(raw && GROUPS, PAIRS, raw ? `classic <- anova(lm(y ~ g, data = d))
welch <- oneway.test(y ~ g, data = d)
F <- classic$F[1]; df <- classic$Df; p <- classic$P[1]; eta2 <- classic$S[1] / sum(classic$S)
Fw <- welch$statistic[[1]]; dfw <- as.vector(welch$parameter); pw <- welch$p.value` : `# The analysis of variance from means, SDs and group sizes
n <- groups$n; m <- groups$mean; s <- groups$sd; k <- length(n)
between <- sum(n * (m - sum(n * m) / sum(n))^2); within <- sum((n - 1) * s^2)
df <- c(k - 1, sum(n) - k); F <- (between / df[1]) / (within / df[2]); p <- pf(F, df[1], df[2], lower.tail = FALSE); eta2 <- between / (between + within)
w <- n / s^2; h <- sum((1 - w / sum(w))^2 / (n - 1)); mw <- sum(w * m) / sum(w)   # Welch's version
Fw <- sum(w * (m - mw)^2) / (k - 1) / (1 + 2 * (k - 2) / (k^2 - 1) * h); dfw <- c(k - 1, (k^2 - 1) / (3 * h)); pw <- pf(Fw, dfw[1], dfw[2], lower.tail = FALSE)`,
  `post <- with(groups, pairs(name, n, mean, sd, equal = ${o.equal ? 'TRUE' : 'FALSE'}))`, raw && lines(NORMAL, `shapiro <- normal(resid(lm(y ~ g, data = d)))`, LEVENE)),
  out: `list(groups = groups, F = F, df = df, p = p, Fw = Fw, dfw = dfw, pw = pw, eta2 = eta2, pairs = post${raw ? ', shapiro = shapiro, levene = list(f = spread$F[1], p = spread$P[1])' : ''})`,
  show: `groups; c(F = F, df = df, p = p, eta2 = eta2); c(F = Fw, df = dfw, p = pw); post${raw ? '; shapiro; spread' : ''}` }),

  kw: () => ({ code: lines(GROUPS, DUNN, `test <- kruskal.test(y ~ g, data = d)
epsilon2 <- test$statistic[[1]] / (nrow(d) - 1)
post <- dunn(d$y, d$g)`), out: `list(groups = groups, H = test$statistic[[1]], df = test$parameter[[1]], p = test$p.value, e2 = epsilon2, pairs = post)`, show: 'groups; test; epsilon2; post' }),

  chi: (raw, o) => counts(o, false), fisher: (raw, o) => counts(o, true),

  tpair: raw => ({ code: raw ? lines(`change <- d$after - d$before\ntest <- t.test(change)   # the same as t.test(d$after, d$before, paired = TRUE)`, `n <- nrow(d); m <- mean(change); s <- sd(change)
both <- data.frame(name = c("before", "after"), n = n, mean = c(mean(d$before), mean(d$after)), sd = c(sd(d$before), sd(d$after)))
r <- cor(d$before, d$after)`, NORMAL, `shapiro <- normal(change)`, SMD, `cohen <- c(m / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`)
    : lines(ONE_SAMPLE, `test <- one_sample(m, s, n)`, SMD, `cohen <- c(m / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`),
  out: `${ONE}\nlist(n = n, diff = m, sd = s, test = one(test), d = as.list(cohen)${raw ? ', both = both, r = r, shapiro = shapiro' : ''})`, show: raw ? 'both; test; cohen; shapiro' : 'test; cohen' }),

  wilcox: () => ({ code: `change <- d$after - d$before; left <- change[change != 0]   # people without a change do not count, as in the classic test
both <- data.frame(name = c("before", "after"), n = nrow(d), median = c(median(d$before), median(d$after)),
  q1 = c(quantile(d$before, 0.25), quantile(d$after, 0.25)), q3 = c(quantile(d$before, 0.75), quantile(d$after, 0.75)))
# Exact for fewer than 50 people without ties; otherwise the normal approximation with continuity correction
exact <- !anyDuplicated(abs(left)) && length(left) == length(change) && length(left) < 50
test <- tryCatch(wilcox.test(left, exact = exact, conf.int = TRUE), error = function(e) wilcox.test(left, exact = exact))
rank_biserial <- 2 * test$statistic[[1]] / (length(left) * (length(left) + 1) / 2) - 1`,
  out: `list(n = nrow(d), zero = sum(change == 0), up = sum(change > 0), down = sum(change < 0), both = both, exact = exact, V = test$statistic[[1]], p = test$p.value, shift = if (is.null(test$estimate)) NA else test$estimate[[1]], lo = if (is.null(test$conf.int)) NA else test$conf.int[1], hi = if (is.null(test$conf.int)) NA else test$conf.int[2], r = rank_biserial)`,
  show: 'both; test; rank_biserial' }),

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
line <- coef(lm(y ~ x, data = d))`,
  out: `ci <- if (is.null(pearson$conf.int)) c(NA, NA) else as.vector(pearson$conf.int)
list(n = n, all = data.frame(id = c("pearson", "spearman", "kendall"), r = c(pearson$estimate[[1]], rs, tau), lo = c(ci[1], ci_s[1], ci_k[1]), hi = c(ci[2], ci_s[2], ci_k[2]), p = c(pearson$p.value, spearman$p.value, kendall$p.value)), t = pearson$statistic[[1]], df = pearson$parameter[[1]], line = as.vector(line))`,
  show: 'pearson; spearman; ci_s; kendall; ci_k' }),

  t1: (raw, o) => ({ code: lines(raw ? `n <- nrow(d); m <- mean(d$y); s <- sd(d$y)\ntest <- t.test(d$y, mu = ${num(o.mu)})` : lines(ONE_SAMPLE, `test <- one_sample(m, s, n, mu = ${num(o.mu)})`),
    raw && lines(NORMAL, `shapiro <- normal(d$y)`), SMD, `cohen <- c((m - ${num(o.mu)}) / s, d_ci(test$statistic[[1]], n - 1, 1 / sqrt(n)))`),
  out: `${ONE}\nlist(n = n, mean = m, sd = s, test = one(test), d = as.list(cohen)${raw ? ', shapiro = shapiro' : ''})`, show: raw ? 'test; cohen; shapiro' : 'test; cohen' }),

  desc: (raw, o) => describe(o, false), table1: (raw, o) => describe(o, true),
};
const ONE_SAMPLE = `# The t test of one mean, from the mean, the SD and the number of people
one_sample <- function(m, s, n, mu = 0) { se <- s / sqrt(n); t <- (m - mu) / se
  list(statistic = c(t = t), parameter = c(df = n - 1), p.value = 2 * pt(-abs(t), n - 1), conf.int = m + c(-1, 1) * qt(0.975, n - 1) * se) }`;

// A table of counts: groups in the rows. With two rows and two columns also the risks, and how they compare.
function counts({ r, c, n }, exactFirst) {
  const two = r === 2 && c === 2, exact = exactFirst || two;
  return { code: lines(`chi <- suppressWarnings(chisq.test(tab, correct = FALSE))`, two && `yates <- suppressWarnings(chisq.test(tab))   # with Yates' continuity correction`, exact && FISHER(!two && n > SIMULATE_FROM),
    `cramer <- sqrt(chi$statistic[[1]] / sum(tab) / (min(dim(tab)) - 1))`,
    two && `size <- rowSums(tab); risk <- tab[, 1] / size; z <- qnorm(0.975)
difference <- risk[1] - risk[2]; difference <- difference + c(0, -1, 1) * z * sqrt(sum(risk * (1 - risk) / size))
ratio <- exp(log(risk[1] / risk[2]) + c(0, -1, 1) * z * sqrt(sum(1 / tab[, 1] - 1 / size)))
odds <- exp(log(tab[1, 1] * tab[2, 2] / tab[1, 2] / tab[2, 1]) + c(0, -1, 1) * z * sqrt(sum(1 / tab)))`),
  out: `sure <- function(x) as.list(ifelse(is.finite(x), x, NA))
list(tab = matrix(as.vector(tab), nrow(tab)), expected = unname(chi$expected), chi = chi$statistic[[1]], df = chi$parameter[[1]], p = chi$p.value, v = cramer${two ? `, yates = yates$p.value, rd = sure(unname(difference)), rr = sure(unname(ratio)), or = sure(odds), orx = sure(c(exact$estimate[[1]], exact$conf.int))` : ''}${exact ? ', pe = exact$p.value, simulated = simulated' : ''})`,
  show: `tab; round(chi$expected, 1); chi; cramer${two ? '; yates; difference; ratio; odds' : ''}${exact ? '; exact' : ''}` };
}
// One column after the other, for each group of `by`. For Table 1 with tests: Welch or ANOVA for means, ranks for medians, chi-square or Fisher for counts.
function describe({ kinds, by, tests, n }, table) {
  const big = n > SIMULATE_FROM;
  return { code: lines(NORMAL, `numbers <- function(x, g) do.call(rbind, lapply(split(x, g), function(v) { m <- sum(is.na(v)); v <- v[!is.na(v)]; w <- normal(v); s <- quantile(v, c(0.25, 0.5, 0.75), names = FALSE)
  data.frame(n = length(v), missing = m, mean = mean(v), sd = sd(v), median = s[2], q1 = s[1], q3 = s[3], min = if (length(v)) min(v) else NA, max = if (length(v)) max(v) else NA, w = w[1], p = w[2]) }))`,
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
export const KINDS = { t2: ['box', 'violin', 'means', 'qq'], mw: ['box', 'violin'], anova: ['box', 'violin', 'means', 'qq'], kw: ['box', 'violin'], chi: ['dodge', 'stack'], fisher: ['dodge', 'stack'], tpair: ['lines', 'pbox', 'dhist', 'dqq'], wilcox: ['lines', 'pbox', 'dhist'], mcnemar: ['twice'], corr: ['fit', 'points'], t1: ['hist', 'qq1'], desc: ['hist', 'qq1', 'box1'], table1: [] };
export const kindsOf = (id, raw) => (raw || ['chi', 'fisher', 'mcnemar'].includes(id) ? KINDS[id] : ['t2', 'anova'].includes(id) ? ['means'] : []);
// p: { kind, title, sub, x, y, colours, names: [before, after], n, mu, mean, shares }
function plot(p) {
  const many = p.n > 1500, pal = COLOURS[p.colours] || COLOURS.colour, fill = k => vec(Array.from({ length: k }, (_, i) => pal[i % pal.length]), q), wrap = 'scale_x_discrete(labels = scales::label_wrap(16))';
  const dots = `geom_point(position = position_jitter(width = 0.12, height = 0, seed = 1), size = 1.6, alpha = 0.55)`, c1 = q(pal[0]), c2 = q(pal[1] || '#8c8c8c');
  const box = (d, x, k) => lines(`ggplot(${d}, aes(${x}, y, colour = ${x})) +`, `  geom_boxplot(width = 0.5, fill = NA, linewidth = 0.6${many ? '' : ', outlier.shape = NA'}) +`, many ? '' : `  ${dots} +`, `  scale_colour_manual(values = ${fill(k)}, guide = "none") + ${wrap}`);
  const long = `long <- data.frame(id = rep(seq_len(nrow(d)), 2), g = factor(rep(1:2, each = nrow(d)), labels = ${vec(p.names || [], q)}), y = c(d$before, d$after))`;
  const hist = (d, v) => `ggplot(${d}, aes(${v})) + geom_histogram(bins = ${Math.max(6, Math.min(30, Math.ceil(Math.log2(p.n || 2) + 1) + 4))}, fill = ${c1}, colour = "white", linewidth = 0.3) + scale_y_continuous(expand = expansion(c(0, 0.05)))`;
  const qq = (d, v) => `ggplot(${d}, aes(sample = ${v})) + stat_qq_line(colour = "#8c8c8c") + stat_qq(colour = ${c1}, size = 1.6, alpha = 0.7)`;
  const facet = p.by ? ` + facet_wrap(~ g, scales = "free")` : '';
  const g = {
    box: () => box('d', 'g', p.k), pbox: () => [long, box('long', 'g', 2)],
    violin: () => lines(`ggplot(d, aes(g, y, colour = g, fill = g)) +`, `  geom_violin(alpha = 0.18, linewidth = 0.6) + geom_boxplot(width = 0.14, fill = "white", outlier.shape = NA) +`, `  scale_colour_manual(values = ${fill(p.k)}, guide = "none") + scale_fill_manual(values = ${fill(p.k)}, guide = "none") + ${wrap}`),
    means: () => [`bars <- transform(groups, name = factor(name, levels = name), half = qt(0.975, n - 1) * sd / sqrt(n))`, lines(`ggplot(bars, aes(name, mean, colour = name)) +`, `  geom_errorbar(aes(ymin = mean - half, ymax = mean + half), width = 0.12, linewidth = 0.7) + geom_point(size = 3.4) +`, `  scale_colour_manual(values = ${fill(p.k)}, guide = "none") + ${wrap}`)],
    qq: () => `${qq('d', 'y')} + facet_wrap(~ g, scales = "free")`, qq1: () => qq('d', 'y') + facet, hist: () => hist('d', 'y') + (p.mu == null ? facet : ` +\n  geom_vline(xintercept = ${num(p.mu)}, linetype = 2) + geom_vline(xintercept = mean(d$y), colour = ${c2}, linewidth = 0.9)`), box1: () => box('d', 'g', p.k),
    dhist: () => `${hist('data.frame(change = d$after - d$before)', 'change')} + geom_vline(xintercept = 0, linetype = 2)`, dqq: () => qq('data.frame(change = d$after - d$before)', 'change'),
    lines: () => [long, lines(`ggplot(long, aes(g, y)) +`, `  geom_line(aes(group = id), colour = "#9a9a9a", linewidth = 0.35, alpha = ${p.n > 150 ? 0.25 : 0.7}) + geom_point(aes(colour = g), size = 1.8, alpha = 0.75) +`, `  stat_summary(aes(group = 1), fun = ${p.middle}, geom = "line", linewidth = 1.3) + stat_summary(fun = ${p.middle}, geom = "point", size = 3.4) +`, `  scale_colour_manual(values = ${fill(2)}, guide = "none") + ${wrap}`)],
    points: () => `ggplot(d, aes(x, y)) + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.7})`,
    fit: () => lines(`ggplot(d, aes(x, y)) + geom_point(colour = ${c1}, size = 2, alpha = ${many ? 0.3 : 0.7}) +`, `  geom_smooth(method = "lm", formula = y ~ x, colour = ${c2}, fill = ${c2}, alpha = 0.15, linewidth = 0.9)`),
    dodge: () => [`shares <- as.data.frame(as.table(100 * prop.table(tab, 1))); names(shares) <- c("g", "y", "share")`, lines(`ggplot(shares, aes(g, share, fill = y)) +`, `  geom_col(position = position_dodge(0.8), width = 0.76) + geom_text(aes(label = sprintf("%.0f%%", share)), position = position_dodge(0.8), vjust = -0.5, size = 3.6) +`, `  scale_fill_manual(values = ${fill(p.k)}) + scale_y_continuous(limits = c(0, 108), breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    stack: () => [`shares <- as.data.frame(as.table(100 * prop.table(tab, 1))); names(shares) <- c("g", "y", "share")`, lines(`ggplot(shares, aes(g, share, fill = y)) +`, `  geom_col(width = 0.6, colour = "white", linewidth = 0.6) + geom_text(aes(label = ifelse(share < 4, "", sprintf("%.0f%%", share))), position = position_stack(0.5), size = 3.6) +`, `  scale_fill_manual(values = ${fill(p.k)}) + scale_y_continuous(breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
    twice: () => [`shares <- data.frame(g = factor(1:2, labels = ${vec(p.names || [], q)}), share = 100 * c(sum(tab[1, ]), sum(tab[, 1])) / sum(tab))`, lines(`ggplot(shares, aes(g, share, fill = g)) + geom_col(width = 0.5) + geom_text(aes(label = sprintf("%.1f%%", share)), vjust = -0.5, size = 4) +`, `  scale_fill_manual(values = ${fill(2)}, guide = "none") + scale_y_continuous(limits = c(0, 108), breaks = seq(0, 100, 20), expand = c(0, 0)) + ${wrap}`)],
  }[p.kind]();
  const [before, main] = Array.isArray(g) ? g : ['', g], text = Object.entries({ title: p.title, subtitle: p.sub, x: p.x, y: p.y, ...(['dodge', 'stack'].includes(p.kind) && { fill: p.legend }) }).map(([k, v]) => `${k} = ${v ? q(v) : 'NULL'}`).join(', ');
  return lines(THEME, before, `figure <- ${main} +\n  labs(${text}) + look`);
}

// ---- one test, ready to run
// input: { cols, pick, nums, opts }: the table and the chosen columns, or the numbers from a paper.
// → { stop: [why, values] } when it cannot run, else { code, script(name, plot), draw(plot), facts }.
const stop = (why, v) => ({ stop: [why, v] }), NUMERIC = new Set(['num', 'rank']);
export function build(id, { cols = null, pick = {}, nums = null, opts = {} }) {
  const T = testOf(id), raw = !nums, o = { ...opts }; let run = '', file = '', facts = { raw }, set = '';
  if (raw) {
    if (!cols) return stop('Open your data first.');
    const C = Object.fromEntries(Object.entries(T.needs).filter(([, k]) => k !== 'any').map(([k]) => [k, cols[pick[k]]])), n = cols[0]?.cells.length || 0;
    const missing = Object.entries(T.needs).find(([k, kind]) => !kind.endsWith('?') && kind !== 'any' && !C[k]); if (missing) return stop('Choose the columns first.');
    const usable = (...keys) => Array.from({ length: n }, (_, i) => i).filter(i => keys.every(k => (NUMERIC.has(T.needs[k]) ? C[k].nums[i] !== null : !BLANK.test(C[k].cells[i]))));
    const twin = (a, b) => C[a] === C[b];
    let parts, keep = false;
    if (['t2', 'mw', 'anova', 'kw', 'chi', 'fisher'].includes(id)) {
      if (twin('y', 'g')) return stop('Choose two different columns.');
      let levels = C.g.levels, rows = usable('y', 'g'); if (T.two) { levels = [o.first, o.second]; if (levels[0] === levels[1] || !levels.every(l => C.g.levels.includes(l))) return stop('Choose two different groups.'); }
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
        if (levels.length === 2 && levels.includes(o.second)) levels = [levels.find(l => l !== o.second), o.second]; facts.levels = levels; facts.ys = ys; Object.assign(o, { r: levels.length, c: ys.length, n: rows.length });
        parts = { g: { col: C.g, levels }, y: { col: C.y, levels: ys } }; set = 'tab <- table(d$g, d$y)';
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
    } else if (id === 't1') {
      if (o.mu === null || !Number.isFinite(o.mu)) return stop('Type the value to compare with.'); const rows = usable('y'); facts.used = rows.length; if (rows.length < 2) return stop('This needs at least 2 values.');
      if (new Set(rows.map(i => C.y.nums[i])).size < 2) return stop('Every value is the same, so there is nothing to compare.'); parts = { y: { col: C.y } };
    } else {
      const chosen = (pick.vars || []).map(i => cols[i]).filter(c => c && c !== C.by); if (!chosen.length) return stop('Tick at least one column.');
      const by = C.by, levels = by ? by.levels : ['all'], how = c => (c.type !== 'number' ? 'count' : (o.median || []).includes(c.name) ? 'median' : 'mean'); keep = true;
      facts.vars = chosen.map(c => ({ name: c.name, kind: how(c), levels: c.all, missing: c.cells.filter((x, i) => (c.type === 'number' ? c.nums[i] === null : BLANK.test(x)) && (!by || !BLANK.test(by.cells[i]))).length })); facts.levels = by ? levels : null; facts.by = by?.name; facts.used = by ? by.cells.filter(c => !BLANK.test(c)).length : n;
      parts = Object.fromEntries(chosen.map((c, i) => [`v${i + 1}`, c.type === 'number' ? { col: c } : { col: c, levels: c.all }]));
      const everyone = { cells: Array(n).fill('all'), name: '' }; parts.g = by ? { col: by, levels } : { col: everyone, levels: ['all'] };
      Object.assign(o, { kinds: facts.vars.map(v => v.kind), by: !!by, tests: id === 'table1' && !!by && o.tests, n: facts.used });
    }
    const f = frame(parts, n, keep), tidy = keep ? 'd <- d[!is.na(d$g), , drop = FALSE]' : ''; run = lines(f.run, tidy, set); file = lines(pick.by == null && keep ? f.file.replace('factor(data[[""]], levels = c("all"))', 'factor(rep("all", nrow(data)))') : f.file, tidy, set); facts.dropped = n - facts.used;
  } else {
    const made = paper[T.paper](nums, id); if (made.stop) return made; run = file = made.code; Object.assign(facts, made.facts); Object.assign(o, made.opts); if (id === 't1' && (o.mu === null || !Number.isFinite(o.mu))) return stop('Type the value to compare with.');
  }
  const b = body[id](raw, o), fig = p => plot({ ...p, k: Math.max(facts.ys?.length || 0, facts.levels?.length || 1), names: facts.names, n: facts.used, middle: id === 'wilcox' ? 'median' : 'mean', ...(id === 't1' && { mu: o.mu }), ...(id === 'desc' && { by: !!o.by }) });
  // Only one column is drawn for the descriptives: p.at, its place among the ticked ones.
  const one = p => (id === 'desc' ? `d <- data.frame(y = d$v${(p.at || 0) + 1}, g = d$g); d <- d[!is.na(d$y), ]` : '');
  const work = id === 't2' || id === 'anova' ? (raw ? GROUPS : '') : '';   // the means plot needs the groups
  return { facts, code: `local({\n${run}\n${b.code}\n${b.out}\n})`,
    draw: p => `local({\n${lines(run, p.kind === 'means' && work, one(p), fig(p))}\nprint(figure)\n})`,
    script: (title, p) => [`# ${title}`, `# Made with Pooled, https://pooled-app.github.io`, raw && '# Keep data.csv in the same folder as this script. It holds your table; this script does not.', '', file, '', b.code, '', ...b.show.split('; ').map(x => `print(${x})`), ...(p ? ['', '# The plot', 'library(ggplot2)', one(p), fig(p), 'print(figure)', `ggsave("figure.png", figure, width = ${p.w}, height = ${p.h}, dpi = 300)`] : [])].filter(x => x !== false && x !== null).join('\n').replace(/\n{3,}/g, '\n\n') + '\n' };
}

// ---- the numbers from a paper
const whole = x => Number.isInteger(x) && x >= 0;
const paper = {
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
  change: r => simple(r, 'Fill in the mean change, its SD and N.'), one: r => simple(r, 'Fill in the mean, the SD and N.'),
};
function simple({ mean, sd, n }, why) { if ([mean, sd, n].includes(null)) return stop(why); if (sd <= 0) return stop('An SD must be above 0.'); if (!whole(n) || n < 2) return stop('N must be a whole number, 2 or more.'); return { code: `m <- ${mean}; s <- ${sd}; n <- ${n}`, facts: { used: n } }; }
