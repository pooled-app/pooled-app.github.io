// What the Statistics page says about a result: the headline, the tables, the checks and the sentence for an article. No page code here.
//
// words(id, r, facts, opts, h) → { label, big, unit, ci, note, read: [..], tables: [{ title, head, rows, foot }], checks: [{ is, text, go }], article, sub }
// r: the numbers of R. h: { t, iso, rtl, names }. iso keeps a number's minus sign in its place inside Arabic. All texts come back translated and unescaped.
// A group called Yes or 1 says nothing in a sentence: it gets the name of its column too.
export const PLAIN = /^(yes|no|true|false|y|n|\d{1,2}|[-+]|evet|hayır|var|yok|نعم|لا)$/i;
const named = (r, facts, y, g) => {
  const full = (col, l) => (col && PLAIN.test(l) ? `${col}: ${l}` : l), G = l => full(g, l), list = x => (x ? [].concat(x) : x);
  return [{ ...r, ...(r.groups && { groups: list(r.groups).map(x => ({ ...x, name: G(x.name) })) }), ...(r.pairs && { pairs: list(r.pairs).map(x => ({ ...x, a: G(x.a), b: G(x.b) })) }), ...(r.levene && { shapiro: Array.isArray(r.shapiro) && r.shapiro[0]?.name !== undefined ? r.shapiro.map(x => ({ ...x, name: G(x.name) })) : r.shapiro }) },
    { ...facts, ...(facts.levels && g && { levels: facts.levels.map(G) }), ...(facts.ys && y && { ys: facts.ys.map(l => full(y, l)) }) }];
};
// How a sentence names an answer: "Cured" for the Yes of the column Cured, else the answer itself.
const event = (t, y, l) => (/^(.+): (yes|true|y|evet|var|نعم)$/i.exec(l)?.[1] ?? (y && l === y ? y : t('“{e}”', { e: l })));
// Three decimals below 0.1, and one more around 0.05, so that a p value never looks to be on the other side of it.
export const pOf = p => (p === null || p === undefined || !Number.isFinite(p) ? '–' : p < 0.0001 ? '< 0.0001' : p.toFixed(p < 0.001 || (p >= 0.0495 && p < 0.0505) ? 4 : p < 0.1 ? 3 : 2));
// A unit in the name of a column belongs to the numbers: "Birth weight (g)" → 283.8 g. Only what is surely a unit.
const UNIT = /^(.*\S)\s*[([]((?:[kmµμn]?g|mcg|lbs?|[cmk]?m|[mµμd]?l|m[²2]|mm ?hg|m?iu|u|[mµμnp]?mol|°c|bpm|beats|years?|months?|weeks?|days?|hours?|h|minutes?|min|seconds?|sec|s|yıl|ay|hafta|gün|saat|dakika|غ|كغ|كجم|مغ|سم|مم|رطل|سنة|شهر|أسبوع|يوم|ساعة|دقيقة)(?:\/(?:[mµμn]?g|[kd]g|[mµμd]?l|m[²2]|min|h|day|دقيقة|يوم))?)[)\]]$/i;
export const unitOf = name => { const m = UNIT.exec(name || ''); return m ? [m[1], m[2]] : [name, '']; };
export function words(id, r, facts, opts, { t, iso = s => s, rtl = false, names = {} }) {
  const { y = '', g = '' } = names, fmtP = p => iso(pOf(p)), C = rtl ? '، ' : ', ', S = rtl ? '؛ ' : '; ', P = p => (p !== null && p < 0.0001 ? 'p\u00a0<\u00a00.0001' : `p\u00a0=\u00a0${pOf(p)}`), list = x => (x === null || x === undefined ? [] : [].concat(x));
  [r, facts] = named(r, facts, y, g);
  // As many decimals as suit a spread: 659.6, 5.47, 0.87, 0.314.
  const places = s => { const a = Math.abs(s); return !a ? 2 : a >= 10 ? 1 : a >= 0.5 ? 2 : a >= 0.05 ? 3 : 4; };
  const N = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '–' : iso(x.toFixed(d).replace(/^-(0\.?0*)$/, '$1'))), pct = (x, d = 1) => t('{n}%', { n: N(100 * x, d) }), span = (lo, hi, d) => t('{lo} to {hi}', { lo: N(lo, d), hi: N(hi, d) });
  const ci = (lo, hi, d) => (lo === null || lo === undefined ? '' : `${t('95% CI')} ${span(lo, hi, d)}`), df = x => (Number.isInteger(x) ? String(x) : N(x, 1));
  const clear = p => p < 0.05, difference = p => t(clear(p) ? 'A difference this large would be unusual if the groups did not differ ({p}).' : 'The data do not show a clear difference ({p}). That is not proof that there is none.', { p: P(p) });
  const changed = p => t(clear(p) ? 'A change this large would be unusual if nothing had changed ({p}).' : 'The data do not show a clear change ({p}). That is not proof that there is none.', { p: P(p) });
  const out = { label: '', big: '', unit: '', ci: '', note: '', read: [], tables: [], checks: [], article: '', sub: '' }, say = (is, text, go) => out.checks.push({ is, text, go }), limits = [];   // limits: assumptions that failed, for the article
  // ---- The text for the article: the finding with its size, interval and test; the values; what the interval allows for. It says
  // "no clear difference", never "no difference" or "significant" (as article.js does), and nothing the numbers do not show.
  const [Y, u] = id === 'chi' || id === 'fisher' ? [y, ''] : unitOf(y), it = Y || t('The outcome'), text = (...l) => l.filter(Boolean).join(' '), inside = (...l) => l.filter(Boolean).join(S);
  const Q = (x, d, unit = u) => `${N(x, d)}${unit ? ` ${unit}` : ''}`, est = (name, x, lo, hi, d, unit = u) => (x === null ? '' : `${t(name)} ${Q(x, d, unit)}${lo === null || lo === undefined ? '' : `${C}${ci(lo, hi, d)}`}`), run = (...l) => l.filter(Boolean).join(C);
  const cohenSize = d => { const a = Math.round(100 * Math.abs(d)) / 100; return t(a < 0.2 ? 'very small' : a < 0.5 ? 'small' : a < 0.8 ? 'medium' : 'large'); }, strength = v => { const a = Math.round(100 * Math.abs(v)) / 100; return t(a < 0.1 ? 'very weak' : a < 0.3 ? 'weak' : a < 0.5 ? 'moderate' : 'strong'); };
  // The two ends of an interval, nearest to nothing first; null when it does not go with the p value.
  const ends = (p, lo, hi, show) => { if ([lo, hi].some(x => x === null || x === undefined || !Number.isFinite(x)) || (clear(p) ? lo * hi <= 0 : lo > 0 || hi < 0)) return null; const [a, b] = [Math.abs(lo), Math.abs(hi)]; return clear(p) ? { lo: show(Math.min(a, b)), hi: show(Math.max(a, b)) } : { lo: show(a), hi: show(b) }; };
  const range = (p, lo, hi, show, { a, d, change } = {}) => { const e = ends(p, lo, hi, show); if (!e) return '';
    if (!clear(p)) return change ? t('The interval runs from a fall of {lo} to a rise of {hi}, so a change in either direction cannot be ruled out.', e) : t('The interval runs from {lo} lower to {hi} higher in the {a} group, so a difference in either direction cannot be ruled out.', { ...e, a });
    if (d === undefined || d === null) return t(change ? 'The true change could plausibly be as small as {lo} or as large as {hi}.' : 'The true difference could plausibly be as small as {lo} or as large as {hi}.', e);
    return t(change ? 'This was a {size} change by Cohen’s d ({d}), and the true mean change could plausibly be as small as {lo} or as large as {hi}.' : 'This was a {size} difference by Cohen’s d ({d}), and the true difference could plausibly be as small as {lo} or as large as {hi}.', { ...e, size: cohenSize(d), d: N(d) }); };
  const series = l => (l.length < 2 ? l.join('') : t('{list}; and {last}', { list: l.slice(0, -1).join(S), last: l.at(-1) }));
  const points = x => `${N(x, 1)} ${t('percentage points')}`;
  // Every two groups, the higher one first. pairs: { a, b, up: a is the higher one, est }
  const pairText = (pairs, all, post) => { if (all < 2) return ''; if (!pairs.length) return t('No single pair of groups stood out in pairwise comparisons ({post}).', { post }); if (pairs.length > 4) return t(pairs.length === all ? 'In pairwise comparisons ({post}), all {n} pairs of groups differed.' : 'In pairwise comparisons ({post}), {k} of the {n} pairs of groups differed.', { post, k: pairs.length, n: all });
    return t('In pairwise comparisons ({post}), {list}.', { post, list: series(pairs.map(x => t('the {a} group had higher values than the {b} group ({est})', { a: x.up ? x.a : x.b, b: x.up ? x.b : x.a, est: x.est }))) }); };

  const groups = list(r.groups), levels = facts.levels || [], ys = facts.ys || [];
  const means = (rows, d) => ({ title: t('The groups'), head: [t('Group'), t('Mean'), t('SD'), ...(rows[0]?.median !== undefined ? [t('Median (Q1 to Q3)')] : []), 'N'], rows: rows.map(x => [x.name, N(x.mean, d), N(x.sd, d), ...(x.median !== undefined ? [`${N(x.median, d)} (${span(x.q1, x.q3, d)})`] : []), String(x.n)]) });
  const normal = (list, n, go) => {   // list: [name or '', w, p]
    const bad = list.filter(x => x[2] !== null && x[2] < 0.05), said = list.filter(x => x[2] !== null).map(x => (x[0] ? `${x[0]}: ${P(x[2])}` : P(x[2]))).join(S); if (!said) return;
    if (!bad.length) say('ok', t('Normality: no sign of a problem (Shapiro-Wilk, {p}).', { p: said }));
    else if (n >= 30) say('info', t('Normality: the values are not quite normal (Shapiro-Wilk, {p}). With {n} people or more in each group, this test usually copes with that. Look at the Q-Q plot for values far off the line.', { p: said, n }));
    else { say('warn', t('Normality: the values are not normal (Shapiro-Wilk, {p}), and there are few people. A test on ranks is safer.', { p: said }), go); limits.push(t('The values departed from a normal distribution (Shapiro-Wilk, {p}) with as few as {n} people, so this result needs caution.', { p: said, n })); }
  };

  if (id === 't2') {
    const [a, b] = groups, s = opts.equal ? r.student : r.welch, d = places(Math.max(a.sd, b.sd)), how = t(opts.equal ? 'Student’s t test' : 'Welch’s t test'), D = list(r.d);
    Object.assign(out, { label: t('Mean difference, {a} minus {b}', { a: a.name, b: b.name }), big: N(r.diff, d), ci: ci(s.lo, s.hi, d), note: `${P(s.p)} · t(${df(s.df)}) = ${N(s.t)}`, sub: `${how}: ${P(s.p)}` });
    out.read = [t(r.diff === 0 ? 'The two means are the same.' : r.diff > 0 ? 'The mean was {d} higher in “{a}” than in “{b}”.' : 'The mean was {d} lower in “{a}” than in “{b}”.', { d: N(Math.abs(r.diff), d), a: a.name, b: b.name }), difference(s.p)];
    out.tables = [means(groups, d), { title: t('The test'), head: [t('Test'), 't', 'df', 'p', t('Mean difference (95% CI)')], rows: [['Welch', r.welch], ['Student', r.student]].map(([n, x]) => [t(n === 'Welch' ? 'Welch (spread may differ)' : 'Student (equal spread)'), N(x.t), df(x.df), fmtP(x.p), `${N(r.diff, d)} (${span(x.lo, x.hi, d)})`]), foot: t('Cohen’s d = {d}: the difference in SDs, with the pooled SD.', { d: D[1] === null ? N(D[0]) : `${N(D[0])} (${ci(D[1], D[2], 2)})` }) }];
    if (facts.raw) {
      normal(list(r.shapiro).map(x => [x.name, x.w, x.p]), Math.min(a.n, b.n), 'mw');
      if (r.levene.p !== null) say(clear(r.levene.p) ? (opts.equal ? 'warn' : 'info') : 'ok', t(!clear(r.levene.p) ? 'Equal spread: no sign of a problem (Levene’s test around the median, {p}).' : opts.equal ? 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Use Welch’s version.' : 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Welch’s version allows for that.', { p: P(r.levene.p) }));
      if (opts.equal && r.levene.p !== null && clear(r.levene.p)) limits.push(t('The spread differed between the groups (Levene’s test, {p}), which this version of the test does not allow for.', { p: P(r.levene.p) }));
    }
    out.article = text(t(!clear(s.p) ? '{y} did not differ clearly between the {a} and {b} groups ({est}).' : r.diff > 0 ? '{y} was higher in the {a} group than in the {b} group ({est}).' : '{y} was lower in the {a} group than in the {b} group ({est}).', { y: it, a: a.name, b: b.name, est: inside(est('mean difference', r.diff, s.lo, s.hi, d), run(how, iso(`t(${df(s.df)}) = ${N(s.t)}`), P(s.p))) }),
      t('The mean was {m1} (SD {s1}, n = {n1}) in the {a} group and {m2} (SD {s2}, n = {n2}) in the {b} group.', { a: a.name, b: b.name, m1: Q(a.mean, d), s1: N(a.sd, d), n1: a.n, m2: Q(b.mean, d), s2: N(b.sd, d), n2: b.n }), range(s.p, s.lo, s.hi, x => Q(x, d), { a: a.name, d: D[0] }));
  }

  if (id === 'mw') {
    const [a, b] = groups, d = places(Math.max(a.sd, b.sd)), has = r.shift !== null;
    Object.assign(out, { label: has ? t('Typical difference, {a} minus {b}', { a: a.name, b: b.name }) : 'U', big: has ? N(r.shift, d) : N(r.U, 1), ci: ci(r.lo, r.hi, d), note: `${P(r.p)} · U = ${N(r.U, r.U % 1 ? 1 : 0)}`, sub: `${t('Mann-Whitney U test')}: ${P(r.p)}` });
    out.read = [t('The median was {m1} in “{a}” and {m2} in “{b}”.', { m1: N(a.median, d), a: a.name, m2: N(b.median, d), b: b.name }), difference(r.p)];
    out.tables = [means(groups, d), { title: t('The test'), head: ['U', 'p', t('Typical difference (95% CI)'), t('Rank-biserial correlation')], rows: [[N(r.U, 1), fmtP(r.p), has ? `${N(r.shift, d)} (${span(r.lo, r.hi, d)})` : '–', N(r.r)]], foot: t('The typical difference is the Hodges-Lehmann estimate: the middle of all differences between a person in one group and a person in the other. It is not the difference between the two medians.') }];
    say('info', t(r.exact ? 'The p value is exact.' : 'The p value comes from the normal approximation with a correction for ties and continuity, because of ties or 50 people or more in a group.'));
    out.article = text(t(!clear(r.p) ? '{y} did not differ clearly between the {a} and {b} groups ({est}).' : r.r > 0 ? '{y} tended to be higher in the {a} group than in the {b} group ({est}).' : '{y} tended to be lower in the {a} group than in the {b} group ({est}).', { y: it, a: a.name, b: b.name, est: inside(est('Hodges-Lehmann difference', r.shift, r.lo, r.hi, d), run(t('Mann-Whitney U test'), iso(`U = ${N(r.U, r.U % 1 ? 1 : 0)}`), P(r.p))) }),
      t('The median was {m1} (Q1 to Q3: {q1}, n = {n1}) in the {a} group and {m2} (Q1 to Q3: {q2}, n = {n2}) in the {b} group.', { a: a.name, b: b.name, m1: Q(a.median, d), q1: span(a.q1, a.q3, d), n1: a.n, m2: Q(b.median, d), q2: span(b.q1, b.q3, d), n2: b.n }), range(r.p, r.lo, r.hi, x => Q(x, d), { a: a.name }));
  }

  if (id === 'anova') {
    const d = places(Math.max(...groups.map(x => x.sd))), w = !opts.equal, F = w ? r.Fw : r.F, D = w ? r.dfw : r.df, p = w ? r.pw : r.p, how = t(w ? 'Welch’s ANOVA' : 'one-way ANOVA'), stat = iso(`F(${df(D[0])}, ${df(D[1])}) = ${N(F)}`), by = [...groups].sort((x, z) => z.mean - x.mean), top = by[0], low = by[by.length - 1], pairs = list(r.pairs), sure = pairs.filter(x => clear(x.p));
    Object.assign(out, { label: t(w ? 'F, Welch’s ANOVA' : 'F, one-way ANOVA'), big: N(F), ci: P(p), note: stat, sub: `${how[0].toLocaleUpperCase()}${how.slice(1)}: ${P(p)}` });
    out.read = [t('The highest mean was {m1} in “{a}”, the lowest {m2} in “{b}”.', { m1: N(top.mean, d), a: top.name, m2: N(low.mean, d), b: low.name }), difference(p), pairs.length > 1 ? (sure.length ? t('Pairs that differ: {list}.', { list: sure.map(x => `${x.a} – ${x.b}`).join(S) }) : t('No single pair of groups stands out.')) : ''];
    out.tables = [means(groups, d), { title: t('The test'), head: [t('Test'), 'F', 'df', 'p'], rows: [[t('Welch (spread may differ)'), N(r.Fw), iso(`${df(r.dfw[0])}; ${df(r.dfw[1])}`), fmtP(r.pw)], [t('Classic ANOVA (equal spread)'), N(r.F), iso(`${df(r.df[0])}; ${df(r.df[1])}`), fmtP(r.p)]], foot: t('η² = {e}: the share of all variation that lies between the groups.', { e: N(r.eta2, 3) }) },
      { title: t('Every two groups'), head: [t('Groups'), t('Mean difference (95% CI)'), 'p'], rows: pairs.map(x => [`${x.a} – ${x.b}`, `${N(x.diff, d)} (${span(x.lo, x.hi, d)})`, fmtP(x.p)]), foot: t(w ? 'Games-Howell test. The p values and intervals allow for the number of pairs.' : 'Tukey’s test. The p values and intervals allow for the number of pairs.') }];
    if (facts.raw) {
      const s = list(r.shapiro); normal([['', s[0], s[1]]], Math.min(...groups.map(x => x.n)), 'kw');
      if (r.levene.p !== null) say(clear(r.levene.p) ? (w ? 'info' : 'warn') : 'ok', t(!clear(r.levene.p) ? 'Equal spread: no sign of a problem (Levene’s test around the median, {p}).' : w ? 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Welch’s version allows for that.' : 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Use Welch’s version.', { p: P(r.levene.p) }));
      if (!w && r.levene.p !== null && clear(r.levene.p)) limits.push(t('The spread differed between the groups (Levene’s test, {p}), which this version of the test does not allow for.', { p: P(r.levene.p) }));
    }
    const up = Math.max(...pairs.flatMap(x => [Math.abs(x.lo), Math.abs(x.hi)]));
    out.article = text(t(clear(p) ? '{y} differed between the {k} groups ({est}).' : '{y} did not differ clearly between the {k} groups ({est}).', { y: it, k: groups.length, est: run(how, stat, P(p)) }),
      t('The mean was {list}.', { list: series(groups.map(x => t('{m} in the {a} group (SD {s}, n = {n})', { a: x.name, m: Q(x.mean, d), s: N(x.sd, d), n: x.n }))) }),
      clear(p) ? pairText(sure.map(x => ({ ...x, up: x.diff > 0, est: `${x.diff > 0 ? est('mean difference', x.diff, x.lo, x.hi, d) : est('mean difference', -x.diff, -x.hi, -x.lo, d)}${C}${P(x.p)}` })), pairs.length, t(w ? 'Games-Howell' : 'Tukey')) : Number.isFinite(up) ? t('The intervals of the pairwise comparisons still allow for a difference of up to {d} between two groups.', { d: Q(up, d) }) : '',
      clear(p) && t(r.eta2 < 0.5 ? 'The groups accounted for {e} of the variation (η² = {v}), so most of it lay between people within the same group.' : 'The groups accounted for {e} of the variation (η² = {v}).', { e: pct(r.eta2), v: N(r.eta2, 3) }));
  }

  if (id === 'kw') {
    const d = places(Math.max(...groups.map(x => x.sd))), stat = iso(`H(${r.df}) = ${N(r.H)}`), by = [...groups].sort((x, z) => z.median - x.median), top = by[0], low = by[by.length - 1], pairs = list(r.pairs), sure = pairs.filter(x => clear(x.p));
    Object.assign(out, { label: t('H, Kruskal-Wallis test'), big: N(r.H), ci: P(r.p), note: stat, sub: `${t('Kruskal-Wallis test')}: ${P(r.p)}` });
    out.read = [t('The highest median was {m1} in “{a}”, the lowest {m2} in “{b}”.', { m1: N(top.median, d), a: top.name, m2: N(low.median, d), b: low.name }), difference(r.p), pairs.length > 1 ? (sure.length ? t('Pairs that differ: {list}.', { list: sure.map(x => `${x.a} – ${x.b}`).join(S) }) : t('No single pair of groups stands out.')) : ''];
    out.tables = [means(groups, d), { title: t('Every two groups'), head: [t('Groups'), 'z', t('p, adjusted'), t('p, not adjusted')], rows: pairs.map(x => [`${x.a} – ${x.b}`, N(x.z), fmtP(x.p), fmtP(x.p1)]), foot: t('Dunn’s test, adjusted for the number of pairs by Holm’s method. ε² = {e}: the share of the variation in ranks that lies between the groups.', { e: N(r.e2, 3) }) }];
    out.article = text(t(clear(r.p) ? '{y} differed between the {k} groups ({est}).' : '{y} did not differ clearly between the {k} groups ({est}).', { y: it, k: groups.length, est: run(t('Kruskal-Wallis test'), stat, P(r.p)) }),
      t('The median was {list}.', { list: series(groups.map(x => t('{m} in the {a} group (Q1 to Q3: {q}, n = {n})', { a: x.name, m: Q(x.median, d), q: span(x.q1, x.q3, d), n: x.n }))) }),
      clear(r.p) && pairText(sure.map(x => ({ ...x, up: x.z > 0, est: P(x.p) })), pairs.length, t('Dunn, Holm')), t('The groups accounted for {e} of the variation in ranks (ε² = {v}).', { e: pct(r.e2), v: N(r.e2, 3) }));
  }

  if (id === 'chi' || id === 'fisher') {
    const tab = r.tab, two = tab.length === 2 && tab[0].length === 2, exact = id === 'fisher', size = tab.map(x => x.reduce((a, b) => a + b, 0)), all = size.reduce((a, b) => a + b, 0), p = exact ? r.pe : r.p, expected = r.expected.flat(), few = expected.filter(x => x < 5).length / expected.length, small = few > 0.2 || Math.min(...expected) < 1;
    const stat = iso(`χ²(${r.df}) = ${N(r.chi)}`), how = t(exact ? 'Fisher’s exact test' : 'chi-square test'), share = i => pct(tab[i][0] / size[i]);
    if (two) {
      const [a, b] = levels, or = exact ? r.orx : r.or;
      Object.assign(out, exact ? { label: t('Odds ratio, {a} against {b}', { a, b }), big: N(or[0]), unit: 'OR', ci: ci(or[1], or[2], 2), note: P(p) } : { label: t('Difference, {a} minus {b}', { a, b }), big: N(100 * r.rd[0], 1), unit: t('percentage points'), ci: ci(100 * r.rd[1], 100 * r.rd[2], 1), note: `${P(p)} · ${stat}` });
      out.read = [t('“{e}” was seen in {p1} of “{a}” ({k1} of {n1}) and in {p2} of “{b}” ({k2} of {n2}).', { e: ys[0], p1: share(0), a, k1: tab[0][0], n1: size[0], p2: share(1), b, k2: tab[1][0], n2: size[1] }), difference(p)];
      const line = (n, x, d = 2, k = 1) => [n, x[0] === null ? '–' : N(k * x[0], d), x[1] === null ? '–' : span(k * x[1], k * x[2], d)];
      out.tables.push({ title: t('How the two groups compare'), head: ['', t('Estimate'), '95% CI'], rows: [line(t('Difference, percentage points'), r.rd, 1, 100), line(t('Risk ratio'), r.rr), line(t('Odds ratio'), r.or), ...(exact ? [line(t('Odds ratio, exact'), r.orx)] : [])], foot: t('In a study that picked people because they had the outcome (case-control), only the odds ratio has a meaning.') });
      const e = event(t, y, ys[0]), end = or[1] === null || !Number.isFinite(or[2]) ? '' : clear(p) === (or[1] > 1 || or[2] < 1) ? t(clear(p) ? 'The true odds in the {a} group could plausibly be as low as {lo} times or as high as {hi} times those in the {b} group.' : 'The interval allows for odds from {lo} to {hi} times those in the {b} group, so a difference in either direction cannot be ruled out.', { a, b, lo: N(or[1]), hi: N(or[2]) }) : '';
      out.article = text(t(!clear(p) ? 'The frequency of {e} did not differ clearly between the {a} and {b} groups ({est}).' : r.rd[0] > 0 ? '{e} was more common in the {a} group than in the {b} group ({est}).' : '{e} was less common in the {a} group than in the {b} group ({est}).', { e, a, b, est: inside(!exact && `${t('difference')} ${points(100 * r.rd[0])}${C}${ci(100 * r.rd[1], 100 * r.rd[2], 1)}`, or[0] !== null && est('odds ratio', or[0], or[1], or[2], 2, ''), run(how, !exact && stat, P(p))) }),
        t('It was seen in {k1} of {n1} people ({p1}) in the {a} group and in {k2} of {n2} ({p2}) in the {b} group.', { k1: tab[0][0], n1: size[0], p1: share(0), a, k2: tab[1][0], n2: size[1], p2: share(1), b }), exact ? end : range(p, 100 * r.rd[1], 100 * r.rd[2], points, { a }));
    } else {
      Object.assign(out, exact ? { label: t('p value, Fisher’s exact test'), big: p < 0.0001 ? '< 0.0001' : fmtP(p), note: '' } : { label: t('Cramér’s V, from 0 (no relation) to 1'), big: N(r.v), ci: P(p), note: stat });
      out.read = [t(clear(p) ? 'Percentages this different would be unusual if the groups did not differ ({p}).' : 'The data do not show a clear difference ({p}). That is not proof that there is none.', { p: P(p) })];
      // Where the groups lie furthest apart: the answer whose share differs most between two of them.
      const part = tab.map((x, i) => x.map(k => k / size[i])), far = ys.map((_, j) => { const by = part.map((x, i) => [x[j], i]).sort((m, n) => n[0] - m[0]); return { j, hi: by[0][1], lo: by.at(-1)[1], gap: by[0][0] - by.at(-1)[0] }; }).sort((m, n) => n.gap - m.gap)[0], at = i => pct(part[i][far.j]);
      out.article = text(t(levels.length > 2 ? (clear(p) ? '{y} was distributed differently across the {k} groups ({est}).' : '{y} showed no clear difference in distribution across the {k} groups ({est}).') : clear(p) ? '{y} was distributed differently in the {a} and {b} groups ({est}).' : '{y} showed no clear difference in distribution between the {a} and {b} groups ({est}).', { y: it, k: levels.length, a: levels[0], b: levels[1], est: inside(run(how, !exact && stat, P(p)), `n = ${all}`) }),
        t('The widest gap was for {e}: {p1} in the {a} group ({k1} of {n1}) and {p2} in the {b} group ({k2} of {n2}).', { e: event(t, y, ys[far.j]), a: levels[far.hi], b: levels[far.lo], p1: at(far.hi), p2: at(far.lo), k1: tab[far.hi][far.j], n1: size[far.hi], k2: tab[far.lo][far.j], n2: size[far.lo] }),
        t('The association was {size} by Cohen’s benchmarks (Cramér’s V = {v}).', { size: strength(r.v * Math.sqrt(Math.min(tab.length, tab[0].length) - 1)), v: N(r.v) }));
    }
    out.sub = `${t(exact ? 'Fisher’s exact test' : 'Chi-square test')}: ${P(p)}`;
    out.tables.unshift({ title: t('The counts'), head: [t('Group'), ...ys, t('Total')], rows: tab.map((row, i) => [levels[i], ...row.map(k => `${k} (${pct(k / size[i])})`), String(size[i])]) });
    out.tables.push({ title: t('The tests'), head: [t('Test'), 'χ²', 'df', 'p'], rows: [[t('Chi-square'), N(r.chi), String(r.df), fmtP(r.p)], ...(r.yates !== undefined ? [[t('Chi-square with Yates’ correction'), '', String(r.df), fmtP(r.yates)]] : []), ...(r.pe !== undefined ? [[t('Fisher’s exact test'), '', '', fmtP(r.pe)]] : [])], foot: two ? `${t('Cramér’s V')} = ${N(r.v)}` : '' });
    if (exact) { if (r.simulated) say('info', t('The table is too large for the exact sum, so the p value comes from 100,000 simulated tables.')); if (!small && !two) say('info', t('The counts are large enough for the chi-square test too.'), 'chi'); if (two) say('info', t('The odds ratio is the conditional estimate that belongs to Fisher’s test. It differs a little from the plain one in the table.')); }
    else say(small ? 'warn' : 'ok', t(small ? 'Expected counts: {k} of cells are below 5 (lowest {m}). Fisher’s exact test is safer.' : 'Expected counts: large enough for this test (lowest {m}).', { k: pct(few, 0), m: N(Math.min(...expected), 1) }), small ? 'fisher' : undefined);
    if (small && !exact) limits.push(t('Expected counts were below 5 in {k} of cells, so the p value of this test is only approximate.', { k: pct(few, 0) }));
  }

  if (id === 'tpair' || id === 't1') {
    const s = r.test, d = places(r.sd), D = list(r.d), stat = iso(`t(${s.df}) = ${N(s.t)}`), cohen = D[1] === null ? N(D[0]) : `${N(D[0])} (${ci(D[1], D[2], 2)})`;
    if (id === 'tpair') {
      const [a, b] = facts.names || [t('First'), t('Second')];
      Object.assign(out, { label: facts.raw ? t('Mean change, second minus first') : t('Mean change'), big: N(r.diff, d), ci: ci(s.lo, s.hi, d), note: `${P(s.p)} · ${stat}`, sub: `${t('Paired t test')}: ${P(s.p)}` });
      out.read = [t(r.diff === 0 ? 'On average nothing changed.' : r.diff > 0 ? 'On average the value went up by {d}.' : 'On average the value went down by {d}.', { d: N(Math.abs(r.diff), d) }), changed(s.p)];
      const both = list(r.both); if (both.length) out.tables.push({ title: t('The two measurements'), head: ['', t('Mean'), t('SD'), 'N'], rows: [...both.map((x, i) => [[a, b][i], N(x.mean, d), N(x.sd, d), String(x.n)]), [t('The change'), N(r.diff, d), N(r.sd, d), String(r.n)]], foot: t('Correlation between the two: r = {r}', { r: N(r.r) }) });
      out.tables.push({ title: t('The test'), head: ['t', 'df', 'p', t('Mean change (95% CI)')], rows: [[N(s.t), String(s.df), fmtP(s.p), `${N(r.diff, d)} (${span(s.lo, s.hi, d)})`]], foot: t('Cohen’s d of the change = {d}: the mean change divided by the SD of the changes.', { d: cohen }) });
      if (facts.raw) { const w = list(r.shapiro); normal([['', w[0], w[1]]], r.n, 'wilcox'); }
      const [[A, ua], [B, ub]] = [unitOf(a), unitOf(b)], one = ua === ub, U = one ? ua : '', names2 = one ? { a: A, b: B } : { a, b }, said = inside(est('mean change', r.diff, s.lo, s.hi, d, U), run(t('paired t test'), stat, P(s.p)), `n = ${r.n}`);
      out.article = text(both.length ? t(!clear(s.p) ? 'The mean did not change clearly from “{a}” to “{b}” ({est}).' : r.diff > 0 ? 'The mean rose from “{a}” to “{b}” ({est}).' : 'The mean fell from “{a}” to “{b}” ({est}).', { ...names2, est: said }) : t(!clear(s.p) ? 'There was no clear change on average ({est}).' : r.diff > 0 ? 'Values rose on average ({est}).' : 'Values fell on average ({est}).', { est: said }),
        both.length && t('It was {m1} (SD {s1}) for “{a}” and {m2} (SD {s2}) for “{b}”.', { ...names2, m1: Q(both[0].mean, d, U), s1: N(both[0].sd, d), m2: Q(both[1].mean, d, U), s2: N(both[1].sd, d) }), range(s.p, s.lo, s.hi, x => Q(x, d, U), { d: D[0], change: true }));
    } else {
      Object.assign(out, { label: t('Mean'), big: N(r.mean, d), ci: ci(s.lo, s.hi, d), note: `${P(s.p)} · ${stat}`, sub: `${t('One-sample t test')}: ${P(s.p)}` }); const gap = r.mean - opts.mu;
      out.read = [t(gap === 0 ? 'The mean is exactly {mu}.' : gap > 0 ? 'The mean was {d} above {mu}.' : 'The mean was {d} below {mu}.', { d: N(Math.abs(gap), d), mu: opts.mu }), t(clear(s.p) ? 'A mean this far off would be unusual if the true mean were {mu} ({p}).' : 'The data do not show a clear difference from {mu} ({p}). That is not proof that there is none.', { mu: opts.mu, p: P(s.p) })];
      out.tables.push({ title: t('The test'), head: [t('Mean'), t('SD'), 'N', 't', 'df', 'p'], rows: [[N(r.mean, d), N(r.sd, d), String(r.n), N(s.t), String(s.df), fmtP(s.p)]], foot: t('Cohen’s d = {d}: the distance from {mu} in SDs.', { d: cohen, mu: opts.mu }) });
      if (facts.raw) { const w = list(r.shapiro); normal([['', w[0], w[1]]], r.n); }
      const far = ends(s.p, s.lo - opts.mu, s.hi - opts.mu, x => Q(x, d));
      out.article = text(t(!clear(s.p) ? '{y} did not differ clearly from the reference value of {mu} ({est}).' : gap > 0 ? '{y} was higher than the reference value of {mu} ({est}).' : '{y} was lower than the reference value of {mu} ({est}).', { y: it, mu: Q(opts.mu, String(opts.mu).split('.')[1]?.length || 0), est: inside(est('mean', r.mean, s.lo, s.hi, d), `${t('SD')} ${N(r.sd, d)}`, run(t('one-sample t test'), stat, P(s.p)), `n = ${r.n}`) }),
        far && !clear(s.p) ? t('The interval runs from {lo} below it to {hi} above it, so a difference in either direction cannot be ruled out.', far) : range(s.p, s.lo - opts.mu, s.hi - opts.mu, x => Q(x, d), { d: D[0] }));
    }
  }

  if (id === 'wilcox') {
    const both = list(r.both), d = places(Math.max(...both.map(x => x.q3 - x.q1))), [a, b] = facts.names, has = r.shift !== null;
    Object.assign(out, { label: has ? t('Typical change, second minus first') : 'V', big: has ? N(r.shift, d) : N(r.V, 1), ci: ci(r.lo, r.hi, d), note: `${P(r.p)} · V = ${N(r.V, r.V % 1 ? 1 : 0)}`, sub: `${t('Wilcoxon signed-rank test')}: ${P(r.p)}` });
    out.read = [t('The value went up in {u} people, down in {d} and stayed the same in {z}.', { u: r.up, d: r.down, z: r.zero }), changed(r.p)];
    out.tables = [{ title: t('The two measurements'), head: ['', t('Median (Q1 to Q3)'), 'N'], rows: both.map((x, i) => [[a, b][i], `${N(x.median, d)} (${span(x.q1, x.q3, d)})`, String(x.n)]) }, { title: t('The test'), head: ['V', 'p', t('Typical change (95% CI)'), t('Rank-biserial correlation')], rows: [[N(r.V, 1), fmtP(r.p), has ? `${N(r.shift, d)} (${span(r.lo, r.hi, d)})` : '–', N(r.r)]], foot: t('The typical change is the Hodges-Lehmann estimate, not the difference between the two medians. People whose value stayed the same do not count in this test.') }];
    say('info', t(r.exact ? 'The p value is exact.' : 'The p value comes from the normal approximation with a correction for ties and continuity, the classic method that jamovi uses too. R itself, from version 4.6, can give a slightly different one.'));
    const [[A, ua], [B, ub]] = [unitOf(a), unitOf(b)], one = ua === ub, U = one ? ua : '', names2 = one ? { a: A, b: B } : { a, b };
    out.article = text(t(!clear(r.p) ? 'Values did not change clearly from “{a}” to “{b}” ({est}).' : r.r > 0 ? 'Values tended to rise from “{a}” to “{b}” ({est}).' : 'Values tended to fall from “{a}” to “{b}” ({est}).', { ...names2, est: inside(est('Hodges-Lehmann change', r.shift, r.lo, r.hi, d, U), run(t('Wilcoxon signed-rank test'), iso(`V = ${N(r.V, r.V % 1 ? 1 : 0)}`), P(r.p)), `n = ${r.n}`) }),
      t('The median was {m1} (Q1 to Q3: {q1}) for “{a}” and {m2} (Q1 to Q3: {q2}) for “{b}”.', { ...names2, m1: Q(both[0].median, d, U), q1: span(both[0].q1, both[0].q3, d), m2: Q(both[1].median, d, U), q2: span(both[1].q1, both[1].q3, d) }), t('The value went up in {u} people, down in {d} and stayed the same in {z}.', { u: r.up, d: r.down, z: r.zero }), range(r.p, r.lo, r.hi, x => Q(x, d, U), { change: true }));
  }

  if (id === 'mcnemar') {
    const moved = r.won + r.lost, exact = moved < 25, p = exact ? r.pe : r.p, [a, b] = facts.names, how = t(exact ? 'exact McNemar test' : 'McNemar’s test'), stat = exact ? '' : `${iso(`χ²(1) = ${N(r.chi)}`)}${C}`, or = list(r.or);
    Object.assign(out, { label: t('Change in “{e}”, second minus first', { e: ys[0] }), big: N(100 * r.diff, 1), unit: t('percentage points'), ci: ci(100 * r.lo, 100 * r.hi, 1), note: `${P(p)}${exact ? '' : ` · χ²(1) = ${N(r.chi)}`}`, sub: `${t('McNemar’s test')}: ${P(p)}` });
    out.read = [t('“{e}” went from {p1} to {p2}: {w} people gained it and {l} lost it.', { e: ys[0], p1: pct(r.before), p2: pct(r.after), w: r.won, l: r.lost }), changed(p)];
    out.tables = [{ title: t('The counts'), head: [`${a} ↓ · ${b} →`, ...ys, t('Total')], rows: r.tab.map((x, i) => [ys[i], ...x.map(String), String(x[0] + x[1])]) }, { title: t('The tests'), head: [t('Test'), 'χ²', 'df', 'p'], rows: [[t('McNemar’s test'), N(r.chi), '1', fmtP(r.p)], [t('Exact McNemar test'), '', '', fmtP(r.pe)]], foot: or[0] === null || or[2] === null || !Number.isFinite(or[0]) ? '' : t('Odds ratio of gaining to losing it: {o}', { o: `${N(or[0])} (${ci(or[1], or[2], 2)})` }) }];
    if (exact) say('info', t('Only {n} people changed, so the exact version of the test is shown.', { n: moved }));
    out.article = text(t(!clear(p) ? 'The frequency of {e} did not change clearly from “{a}” to “{b}” ({est}).' : r.diff > 0 ? '{e} became more common from “{a}” to “{b}” ({est}).' : '{e} became less common from “{a}” to “{b}” ({est}).', { e: event(t, '', ys[0]), a, b, est: inside(`${t('change')} ${points(100 * r.diff)}${C}${ci(100 * r.lo, 100 * r.hi, 1)}`, `${run(how, !exact && iso(`χ²(1) = ${N(r.chi)}`), P(p))}`, `n = ${r.n}`) }),
      t('It went from {p1} to {p2}: {w} people changed to it and {l} changed away from it.', { p1: pct(r.before), p2: pct(r.after), w: r.won, l: r.lost }), range(p, 100 * r.lo, 100 * r.hi, points, { change: true }));
  }

  if (id === 'corr') {
    const pick = opts.how || 'pearson', NAME = { pearson: 'Pearson’s r', spearman: 'Spearman’s ρ', kendall: 'Kendall’s τ' }, SIGN = { pearson: 'r', spearman: 'ρ', kendall: 'τ' }, all = list(r.all), c = all.find(x => x.id === pick), size = Math.abs(c.r), { x } = names;
    Object.assign(out, { label: t(NAME[pick]), big: N(c.r), ci: ci(c.lo, c.hi, 2), note: `${P(c.p)} · n = ${r.n}`, sub: `${t(NAME[pick])} = ${N(c.r)}, ${P(c.p)}` });
    out.read = [t(size < 0.005 ? 'The two do not move together.' : c.r > 0 ? 'People with a higher “{x}” tend to have a higher “{y}”.' : 'People with a higher “{x}” tend to have a lower “{y}”.', { x, y }), t(clear(c.p) ? 'A relation this strong would be unusual if there were none ({p}). It does not show that one causes the other.' : 'The data do not show a clear relation ({p}). That is not proof that there is none.', { p: P(c.p) })];
    out.tables = [{ title: t('The three correlations'), head: ['', t('Estimate'), '95% CI', 'p'], rows: all.map(z => [t(NAME[z.id]), N(z.r), z.lo === null ? '–' : span(z.lo, z.hi, 2), fmtP(z.p)]), foot: t('Pearson measures a straight line. Spearman and Kendall use ranks, so they suit any steady rise or fall and scores. Their intervals follow Bonett and Wright (2000). r² = {v}: the share of the variation that a straight line explains.', { v: N(all[0].r ** 2) }) }];
    const gap = Math.abs(all[0].r - all[1].r); if (pick === 'pearson' && gap >= 0.15) { limits.push(t('Pearson’s r ({r}) and Spearman’s ρ ({s}) differed, which suggests extreme values or a curved relation.', { r: N(all[0].r), s: N(all[1].r) })); say('warn', t('Pearson and Spearman differ. A few extreme values or a curved relation may be the reason: look at the plot.')); } else say('info', t('Look at the plot: one correlation can stand for very different patterns.'));
    const none = !clear(c.p), e = c.lo === null || (none ? c.lo > 0 || c.hi < 0 : c.lo * c.hi <= 0) ? null : none || c.r > 0 ? { lo: N(c.lo), hi: N(c.hi) } : { lo: N(c.hi), hi: N(c.lo) };
    out.article = text(t(none ? '{x} and {y} showed no clear correlation ({est}).' : c.r > 0 ? '{x} and {y} were positively correlated ({est}).' : '{x} and {y} were negatively correlated ({est}).', { x: unitOf(x)[0], y: it, est: inside(`${t(NAME[pick])} = ${N(c.r)}${c.lo === null ? '' : `${C}${ci(c.lo, c.hi, 2)}`}`, P(c.p), `n = ${r.n}`) }),
      !none && pick !== 'kendall' && (pick === 'pearson' ? t('The correlation was {size} by Cohen’s benchmarks: a straight line explained {v} of the variation.', { size: strength(c.r), v: pct(c.r ** 2) }) : t('The correlation was {size} by Cohen’s benchmarks.', { size: strength(c.r) })),
      e && t(none ? 'The interval runs from {lo} to {hi}, so a relation in either direction cannot be ruled out.' : 'The true correlation could plausibly be as weak as {lo} or as strong as {hi}.', e), !none && t('This association does not show that one causes the other.'));
  }

  if (id === 'desc' || id === 'table1') {
    const vars = r.vars, sizes = list(r.sizes), cols = facts.by ? levels : [t('All')], one = id === 'table1', D = v => places(Math.max(...list(v).map(x => x.sd || 0)));
    if (one) {
      const marks = {}, foot = [], mark = s => { if (!marks[s]) { marks[s] = 'abcdef'[Object.keys(marks).length]; foot.push(`${marks[s]} ${t(s)}`); } return marks[s]; }, rows = [];
      facts.vars.forEach((v, i) => {
        const p = r.p && r.p[i], how = p && p.p !== null ? mark(v.kind === 'mean' ? (cols.length === 2 ? 'Welch’s t test' : 'Welch’s ANOVA') : v.kind === 'median' ? (cols.length === 2 ? 'Mann-Whitney U test' : 'Kruskal-Wallis test') : p.exact ? 'Fisher’s exact test' : 'Chi-square test') : '', last = r.p ? [p && p.p !== null ? `${fmtP(p.p)} ${how}` : '–'] : [], gone = v.missing ? ` [${t('missing: {n}', { n: v.missing })}]` : '';
        if (v.kind === 'count') { const tab = vars[i], sum = cols.map((_, j) => tab.reduce((a, x) => a + x[j], 0)); rows.push([`${v.name}${C}${t('n (%)')}${gone}`, ...cols.map(() => ''), ...last]); tab.forEach((x, k) => rows.push([`\u2003${v.levels[k]}`, ...x.map((n, j) => (sum[j] ? `${n} (${pct(n / sum[j])})` : '–')), ...(r.p ? [''] : [])])); }
        else { const l = list(vars[i]), d = Math.min(D(l), 2) === 2 && Math.max(...l.map(x => x.sd || 0)) >= 2 ? 1 : D(l); rows.push([`${v.name}${C}${t(v.kind === 'mean' ? 'mean (SD)' : 'median (Q1 to Q3)')}${gone}`, ...l.map(x => (v.kind === 'mean' ? `${N(x.mean, d)} (${N(x.sd, d)})` : `${N(x.median, d)} (${span(x.q1, x.q3, d)})`)), ...last]); }
      });
      out.tables = [{ title: t('Who was in the study'), wide: true, head: ['', ...cols.map((c, j) => `${c} (n = ${sizes[j]})`), ...(r.p ? ['p'] : [])], rows, foot: foot.join(S) }];
    } else {
      const nums = facts.vars.map((v, i) => [v, vars[i]]).filter(x => x[0].kind !== 'count'), rest = facts.vars.map((v, i) => [v, vars[i]]).filter(x => x[0].kind === 'count');
      if (nums.length) out.tables.push({ title: t('Numbers'), wide: true, head: ['', ...(facts.by ? [t('Group')] : []), 'N', t('Missing'), t('Mean'), t('SD'), t('Median (Q1 to Q3)'), t('Lowest'), t('Highest'), t('Shapiro-Wilk p')], rows: nums.flatMap(([v, l]) => { const d = D(l); return list(l).map((x, j) => [j ? '' : v.name, ...(facts.by ? [cols[j]] : []), String(x.n), String(x.missing), N(x.mean, d), N(x.sd, d), `${N(x.median, d)} (${span(x.q1, x.q3, d)})`, N(x.min, d), N(x.max, d), x.p === null ? '–' : fmtP(x.p)]); }), foot: t('A small Shapiro-Wilk p means that the values are not normally distributed. With hundreds of people it is small for harmless departures too, so look at the plot.') });
      for (const [v, tab] of rest) { const sum = cols.map((_, j) => tab.reduce((a, x) => a + x[j], 0)); out.tables.push({ title: v.name, head: ['', ...cols], rows: [...tab.map((x, k) => [v.levels[k], ...x.map((n, j) => (sum[j] ? `${n} (${pct(n / sum[j])})` : '–'))]), [t('Total'), ...sum.map(String)]], foot: v.missing ? t('missing: {n}', { n: v.missing }) : '' }); }
    }
  }
  if (facts.dropped > 0) say('info', t(facts.by !== undefined && facts.by !== null ? '{k} of {n} rows were left out, because their group is missing.' : ['t2', 'mw'].includes(id) ? 'Rows left out: {k} of {n}. A value is missing there, or the row belongs to a group that is not compared.' : 'Rows left out: {k} of {n}. A value is missing there.', { k: facts.dropped, n: facts.dropped + facts.used }));
  out.article = [out.article, ...limits].filter(Boolean).join(' '); out.read = out.read.filter(Boolean); return out;
}
