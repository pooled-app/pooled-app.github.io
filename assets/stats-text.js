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
// Three decimals below 0.1, and one more around 0.05, so that a p value never looks to be on the other side of it.
export const pOf = p => (p === null || p === undefined || !Number.isFinite(p) ? '–' : p < 0.0001 ? '< 0.0001' : p.toFixed(p < 0.001 || (p >= 0.0495 && p < 0.0505) ? 4 : p < 0.1 ? 3 : 2));
export function words(id, r, facts, opts, { t, iso = s => s, rtl = false, names = {} }) {
  const { y = '', g = '' } = names, fmtP = p => iso(pOf(p)), C = rtl ? '، ' : ', ', S = rtl ? '؛ ' : '; ', P = p => (p !== null && p < 0.0001 ? 'p\u00a0<\u00a00.0001' : `p\u00a0=\u00a0${pOf(p)}`), list = x => (x === null || x === undefined ? [] : [].concat(x));
  [r, facts] = named(r, facts, y, g);
  // As many decimals as suit a spread: 659.6, 5.47, 0.87, 0.314.
  const places = s => { const a = Math.abs(s); return !a ? 2 : a >= 10 ? 1 : a >= 0.5 ? 2 : a >= 0.05 ? 3 : 4; };
  const N = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '–' : iso(x.toFixed(d).replace(/^-(0\.?0*)$/, '$1'))), pct = (x, d = 1) => t('{n}%', { n: N(100 * x, d) }), span = (lo, hi, d) => t('{lo} to {hi}', { lo: N(lo, d), hi: N(hi, d) });
  const ci = (lo, hi, d) => (lo === null || lo === undefined ? '' : `${t('95% CI')} ${span(lo, hi, d)}`), df = x => (Number.isInteger(x) ? String(x) : N(x, 1));
  const clear = p => p < 0.05, difference = p => t(clear(p) ? 'A difference this large would be unusual if the groups did not differ ({p}).' : 'The data do not show a clear difference ({p}). That is not proof that there is none.', { p: P(p) });
  const changed = p => t(clear(p) ? 'A change this large would be unusual if nothing had changed ({p}).' : 'The data do not show a clear change ({p}). That is not proof that there is none.', { p: P(p) });
  const out = { label: '', big: '', unit: '', ci: '', note: '', read: [], tables: [], checks: [], article: '', sub: '' }, say = (is, text, go) => out.checks.push({ is, text, go });
  const groups = list(r.groups), levels = facts.levels || [], ys = facts.ys || [];
  const means = (rows, d) => ({ title: t('The groups'), head: [t('Group'), t('Mean'), t('SD'), ...(rows[0]?.median !== undefined ? [t('Median (Q1 to Q3)')] : []), 'N'], rows: rows.map(x => [x.name, N(x.mean, d), N(x.sd, d), ...(x.median !== undefined ? [`${N(x.median, d)} (${span(x.q1, x.q3, d)})`] : []), String(x.n)]) });
  const normal = (list, n, go) => {   // list: [name or '', w, p]
    const bad = list.filter(x => x[2] !== null && x[2] < 0.05), said = list.filter(x => x[2] !== null).map(x => (x[0] ? `${x[0]}: ${P(x[2])}` : P(x[2]))).join(S); if (!said) return;
    if (!bad.length) say('ok', t('Normality: no sign of a problem (Shapiro-Wilk, {p}).', { p: said }));
    else if (n >= 30) say('info', t('Normality: the values are not quite normal (Shapiro-Wilk, {p}). With {n} people or more in each group, this test usually copes with that. Look at the Q-Q plot for values far off the line.', { p: said, n }));
    else say('warn', t('Normality: the values are not normal (Shapiro-Wilk, {p}), and there are few people. A test on ranks is safer.', { p: said }), go);
  };

  if (id === 't2') {
    const [a, b] = groups, s = opts.equal ? r.student : r.welch, d = places(Math.max(a.sd, b.sd)), how = t(opts.equal ? 'Student’s t test' : 'Welch’s t test'), D = list(r.d);
    Object.assign(out, { label: t('Mean difference, {a} minus {b}', { a: a.name, b: b.name }), big: N(r.diff, d), ci: ci(s.lo, s.hi, d), note: `${P(s.p)} · t(${df(s.df)}) = ${N(s.t)}`, sub: `${how}: ${P(s.p)}` });
    out.read = [t(r.diff === 0 ? 'The two means are the same.' : r.diff > 0 ? 'The mean was {d} higher in “{a}” than in “{b}”.' : 'The mean was {d} lower in “{a}” than in “{b}”.', { d: N(Math.abs(r.diff), d), a: a.name, b: b.name }), difference(s.p)];
    out.tables = [means(groups, d), { title: t('The test'), head: [t('Test'), 't', 'df', 'p', t('Mean difference (95% CI)')], rows: [['Welch', r.welch], ['Student', r.student]].map(([n, x]) => [t(n === 'Welch' ? 'Welch (spread may differ)' : 'Student (equal spread)'), N(x.t), df(x.df), fmtP(x.p), `${N(r.diff, d)} (${span(x.lo, x.hi, d)})`]), foot: t('Cohen’s d = {d}: the difference in SDs, with the pooled SD.', { d: D[1] === null ? N(D[0]) : `${N(D[0])} (${ci(D[1], D[2], 2)})` }) }];
    if (facts.raw) {
      normal(list(r.shapiro).map(x => [x.name, x.w, x.p]), Math.min(a.n, b.n), 'mw');
      if (r.levene.p !== null) say(clear(r.levene.p) ? (opts.equal ? 'warn' : 'info') : 'ok', t(!clear(r.levene.p) ? 'Equal spread: no sign of a problem (Levene’s test around the median, {p}).' : opts.equal ? 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Use Welch’s version.' : 'Equal spread: the groups differ in spread (Levene’s test around the median, {p}). Welch’s version allows for that.', { p: P(r.levene.p) }));
    }
    out.article = t('{y}: the mean was {m1} (SD {s1}, n = {n1}) in the {a} group and {m2} (SD {s2}, n = {n2}) in the {b} group. The mean difference was {d} ({ci}; {how}, {stat}, {p}).', { y: y || t('Outcome'), a: a.name, b: b.name, m1: N(a.mean, d), s1: N(a.sd, d), n1: a.n, m2: N(b.mean, d), s2: N(b.sd, d), n2: b.n, d: N(r.diff, d), ci: ci(s.lo, s.hi, d), how, stat: iso(`t(${df(s.df)}) = ${N(s.t)}`), p: P(s.p) });
  }

  if (id === 'mw') {
    const [a, b] = groups, d = places(Math.max(a.sd, b.sd)), has = r.shift !== null;
    Object.assign(out, { label: has ? t('Typical difference, {a} minus {b}', { a: a.name, b: b.name }) : 'U', big: has ? N(r.shift, d) : N(r.U, 1), ci: ci(r.lo, r.hi, d), note: `${P(r.p)} · U = ${N(r.U, r.U % 1 ? 1 : 0)}`, sub: `${t('Mann-Whitney U test')}: ${P(r.p)}` });
    out.read = [t('The median was {m1} in “{a}” and {m2} in “{b}”.', { m1: N(a.median, d), a: a.name, m2: N(b.median, d), b: b.name }), difference(r.p)];
    out.tables = [means(groups, d), { title: t('The test'), head: ['U', 'p', t('Typical difference (95% CI)'), t('Rank-biserial correlation')], rows: [[N(r.U, 1), fmtP(r.p), has ? `${N(r.shift, d)} (${span(r.lo, r.hi, d)})` : '–', N(r.r)]], foot: t('The typical difference is the Hodges-Lehmann estimate: the middle of all differences between a person in one group and a person in the other. It is not the difference between the two medians.') }];
    say('info', t(r.exact ? 'The p value is exact.' : 'The p value comes from the normal approximation with a correction for ties and continuity, because of ties or 50 people or more in a group.'));
    out.article = t('{y}: the median was {m1} (Q1 to Q3: {q1}, n = {n1}) in the {a} group and {m2} (Q1 to Q3: {q2}, n = {n2}) in the {b} group (Mann-Whitney U = {U}, {p}).', { y, a: a.name, b: b.name, m1: N(a.median, d), q1: span(a.q1, a.q3, d), n1: a.n, m2: N(b.median, d), q2: span(b.q1, b.q3, d), n2: b.n, U: N(r.U, r.U % 1 ? 1 : 0), p: P(r.p) });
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
    }
    out.article = t('{y}: {list}. {how}: {stat}, {p}, η² = {e}.', { y: y || t('Outcome'), list: groups.map(x => t('{a}, mean {m} (SD {s}, n = {n})', { a: x.name, m: N(x.mean, d), s: N(x.sd, d), n: x.n })).join(S), how: how[0].toLocaleUpperCase() + how.slice(1), stat, p: P(p), e: N(r.eta2, 3) });
    if (sure.length && clear(p)) out.article += ` ${t('Groups that differed ({post}): {list}.', { post: t(w ? 'Games-Howell' : 'Tukey'), list: sure.map(x => `${x.a} – ${x.b} (${N(x.diff, d)}${C}${ci(x.lo, x.hi, d)}${C}${P(x.p)})`).join(S) })}`;
  }

  if (id === 'kw') {
    const d = places(Math.max(...groups.map(x => x.sd))), stat = iso(`H(${r.df}) = ${N(r.H)}`), by = [...groups].sort((x, z) => z.median - x.median), top = by[0], low = by[by.length - 1], pairs = list(r.pairs), sure = pairs.filter(x => clear(x.p));
    Object.assign(out, { label: t('H, Kruskal-Wallis test'), big: N(r.H), ci: P(r.p), note: stat, sub: `${t('Kruskal-Wallis test')}: ${P(r.p)}` });
    out.read = [t('The highest median was {m1} in “{a}”, the lowest {m2} in “{b}”.', { m1: N(top.median, d), a: top.name, m2: N(low.median, d), b: low.name }), difference(r.p), pairs.length > 1 ? (sure.length ? t('Pairs that differ: {list}.', { list: sure.map(x => `${x.a} – ${x.b}`).join(S) }) : t('No single pair of groups stands out.')) : ''];
    out.tables = [means(groups, d), { title: t('Every two groups'), head: [t('Groups'), 'z', t('p, adjusted'), t('p, not adjusted')], rows: pairs.map(x => [`${x.a} – ${x.b}`, N(x.z), fmtP(x.p), fmtP(x.p1)]), foot: t('Dunn’s test, adjusted for the number of pairs by Holm’s method. ε² = {e}: the share of the variation in ranks that lies between the groups.', { e: N(r.e2, 3) }) }];
    out.article = t('{y}: {list}. {how}: {stat}, {p}.', { y, list: groups.map(x => t('{a}, median {m} (Q1 to Q3: {q}, n = {n})', { a: x.name, m: N(x.median, d), q: span(x.q1, x.q3, d), n: x.n })).join(S), how: t('Kruskal-Wallis test'), stat, p: P(r.p) });
    if (sure.length && clear(r.p)) out.article += ` ${t('Groups that differed ({post}): {list}.', { post: t('Dunn, Holm'), list: sure.map(x => `${x.a} – ${x.b} (${P(x.p)})`).join(S) })}`;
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
      out.article = (y && !ys[0].startsWith(y) ? `${y}: ` : '') + t('“{e}” was seen in {k1} of {n1} people ({p1}) in the {a} group and in {k2} of {n2} ({p2}) in the {b} group ({est}; {how}, {p}).', { e: ys[0], k1: tab[0][0], n1: size[0], p1: share(0), a, k2: tab[1][0], n2: size[1], p2: share(1), b, est: `${t('odds ratio')} ${N(or[0])}${or[1] === null ? '' : `${C}${ci(or[1], or[2], 2)}`}`, how: exact ? how : `${how}${C}${stat}`, p: P(p) });
    } else {
      Object.assign(out, exact ? { label: t('p value, Fisher’s exact test'), big: p < 0.0001 ? '< 0.0001' : fmtP(p), note: '' } : { label: t('Cramér’s V, from 0 (no relation) to 1'), big: N(r.v), ci: P(p), note: stat });
      out.read = [t(clear(p) ? 'Percentages this different would be unusual if the groups did not differ ({p}).' : 'The data do not show a clear difference ({p}). That is not proof that there is none.', { p: P(p) })];
      out.article = t('Comparison of the groups: {how} ({stat}{p}; n = {n}; Cramér’s V = {v}).', { how, stat: exact ? '' : `${stat}${C}`, p: P(p), n: all, v: N(r.v) });
    }
    out.sub = `${t(exact ? 'Fisher’s exact test' : 'Chi-square test')}: ${P(p)}`;
    out.tables.unshift({ title: t('The counts'), head: [t('Group'), ...ys, t('Total')], rows: tab.map((row, i) => [levels[i], ...row.map(k => `${k} (${pct(k / size[i])})`), String(size[i])]) });
    out.tables.push({ title: t('The tests'), head: [t('Test'), 'χ²', 'df', 'p'], rows: [[t('Chi-square'), N(r.chi), String(r.df), fmtP(r.p)], ...(r.yates !== undefined ? [[t('Chi-square with Yates’ correction'), '', String(r.df), fmtP(r.yates)]] : []), ...(r.pe !== undefined ? [[t('Fisher’s exact test'), '', '', fmtP(r.pe)]] : [])], foot: two ? `${t('Cramér’s V')} = ${N(r.v)}` : '' });
    if (exact) { if (r.simulated) say('info', t('The table is too large for the exact sum, so the p value comes from 100,000 simulated tables.')); if (!small && !two) say('info', t('The counts are large enough for the chi-square test too.'), 'chi'); if (two) say('info', t('The odds ratio is the conditional estimate that belongs to Fisher’s test. It differs a little from the plain one in the table.')); }
    else say(small ? 'warn' : 'ok', t(small ? 'Expected counts: {k} of cells are below 5 (lowest {m}). Fisher’s exact test is safer.' : 'Expected counts: large enough for this test (lowest {m}).', { k: pct(few, 0), m: N(Math.min(...expected), 1) }), small ? 'fisher' : undefined);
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
      out.article = both.length ? t('The mean was {m1} (SD {s1}) for “{a}” and {m2} (SD {s2}) for “{b}” (n = {n}). The mean change was {d} ({ci}; paired t test, {stat}, {p}).', { a, b, m1: N(both[0].mean, d), s1: N(both[0].sd, d), m2: N(both[1].mean, d), s2: N(both[1].sd, d), n: r.n, d: N(r.diff, d), ci: ci(s.lo, s.hi, d), stat, p: P(s.p) }) : t('The mean change was {d} ({ci}; paired t test, {stat}, {p}; n = {n}).', { d: N(r.diff, d), ci: ci(s.lo, s.hi, d), stat, p: P(s.p), n: r.n });
    } else {
      Object.assign(out, { label: t('Mean'), big: N(r.mean, d), ci: ci(s.lo, s.hi, d), note: `${P(s.p)} · ${stat}`, sub: `${t('One-sample t test')}: ${P(s.p)}` }); const gap = r.mean - opts.mu;
      out.read = [t(gap === 0 ? 'The mean is exactly {mu}.' : gap > 0 ? 'The mean was {d} above {mu}.' : 'The mean was {d} below {mu}.', { d: N(Math.abs(gap), d), mu: opts.mu }), t(clear(s.p) ? 'A mean this far off would be unusual if the true mean were {mu} ({p}).' : 'The data do not show a clear difference from {mu} ({p}). That is not proof that there is none.', { mu: opts.mu, p: P(s.p) })];
      out.tables.push({ title: t('The test'), head: [t('Mean'), t('SD'), 'N', 't', 'df', 'p'], rows: [[N(r.mean, d), N(r.sd, d), String(r.n), N(s.t), String(s.df), fmtP(s.p)]], foot: t('Cohen’s d = {d}: the distance from {mu} in SDs.', { d: cohen, mu: opts.mu }) });
      if (facts.raw) { const w = list(r.shapiro); normal([['', w[0], w[1]]], r.n); }
      out.article = t('{y}: the mean was {m} (SD {s}, n = {n}; {ci}), compared with {mu} (one-sample t test, {stat}, {p}).', { y: y || t('Outcome'), m: N(r.mean, d), s: N(r.sd, d), n: r.n, ci: ci(s.lo, s.hi, d), mu: opts.mu, stat, p: P(s.p) });
    }
  }

  if (id === 'wilcox') {
    const both = list(r.both), d = places(Math.max(...both.map(x => x.q3 - x.q1))), [a, b] = facts.names, has = r.shift !== null;
    Object.assign(out, { label: has ? t('Typical change, second minus first') : 'V', big: has ? N(r.shift, d) : N(r.V, 1), ci: ci(r.lo, r.hi, d), note: `${P(r.p)} · V = ${N(r.V, r.V % 1 ? 1 : 0)}`, sub: `${t('Wilcoxon signed-rank test')}: ${P(r.p)}` });
    out.read = [t('The value went up in {u} people, down in {d} and stayed the same in {z}.', { u: r.up, d: r.down, z: r.zero }), changed(r.p)];
    out.tables = [{ title: t('The two measurements'), head: ['', t('Median (Q1 to Q3)'), 'N'], rows: both.map((x, i) => [[a, b][i], `${N(x.median, d)} (${span(x.q1, x.q3, d)})`, String(x.n)]) }, { title: t('The test'), head: ['V', 'p', t('Typical change (95% CI)'), t('Rank-biserial correlation')], rows: [[N(r.V, 1), fmtP(r.p), has ? `${N(r.shift, d)} (${span(r.lo, r.hi, d)})` : '–', N(r.r)]], foot: t('The typical change is the Hodges-Lehmann estimate, not the difference between the two medians. People whose value stayed the same do not count in this test.') }];
    say('info', t(r.exact ? 'The p value is exact.' : 'The p value comes from the normal approximation with a correction for ties and continuity, the classic method that jamovi uses too. R itself, from version 4.6, can give a slightly different one.'));
    out.article = t('The median was {m1} (Q1 to Q3: {q1}) for “{a}” and {m2} (Q1 to Q3: {q2}) for “{b}” (n = {n}; Wilcoxon signed-rank test, V = {V}, {p}).', { a, b, m1: N(both[0].median, d), q1: span(both[0].q1, both[0].q3, d), m2: N(both[1].median, d), q2: span(both[1].q1, both[1].q3, d), n: r.n, V: N(r.V, r.V % 1 ? 1 : 0), p: P(r.p) });
  }

  if (id === 'mcnemar') {
    const moved = r.won + r.lost, exact = moved < 25, p = exact ? r.pe : r.p, [a, b] = facts.names, how = t(exact ? 'exact McNemar test' : 'McNemar’s test'), stat = exact ? '' : `${iso(`χ²(1) = ${N(r.chi)}`)}${C}`, or = list(r.or);
    Object.assign(out, { label: t('Change in “{e}”, second minus first', { e: ys[0] }), big: N(100 * r.diff, 1), unit: t('percentage points'), ci: ci(100 * r.lo, 100 * r.hi, 1), note: `${P(p)}${exact ? '' : ` · χ²(1) = ${N(r.chi)}`}`, sub: `${t('McNemar’s test')}: ${P(p)}` });
    out.read = [t('“{e}” went from {p1} to {p2}: {w} people gained it and {l} lost it.', { e: ys[0], p1: pct(r.before), p2: pct(r.after), w: r.won, l: r.lost }), changed(p)];
    out.tables = [{ title: t('The counts'), head: [`${a} ↓ · ${b} →`, ...ys, t('Total')], rows: r.tab.map((x, i) => [ys[i], ...x.map(String), String(x[0] + x[1])]) }, { title: t('The tests'), head: [t('Test'), 'χ²', 'df', 'p'], rows: [[t('McNemar’s test'), N(r.chi), '1', fmtP(r.p)], [t('Exact McNemar test'), '', '', fmtP(r.pe)]], foot: or[0] === null || or[2] === null || !Number.isFinite(or[0]) ? '' : t('Odds ratio of gaining to losing it: {o}', { o: `${N(or[0])} (${ci(or[1], or[2], 2)})` }) }];
    if (exact) say('info', t('Only {n} people changed, so the exact version of the test is shown.', { n: moved }));
    out.article = t('{e} changed from {p1} to {p2} (n = {n}), a change of {d} percentage points ({ci}; {how}, {stat}{p}).', { e: ys[0], p1: pct(r.before), p2: pct(r.after), n: r.n, d: N(100 * r.diff, 1), ci: ci(100 * r.lo, 100 * r.hi, 1), how, stat, p: P(p) });
  }

  if (id === 'corr') {
    const pick = opts.how || 'pearson', NAME = { pearson: 'Pearson’s r', spearman: 'Spearman’s ρ', kendall: 'Kendall’s τ' }, SIGN = { pearson: 'r', spearman: 'ρ', kendall: 'τ' }, all = list(r.all), c = all.find(x => x.id === pick), size = Math.abs(c.r), { x } = names;
    Object.assign(out, { label: t(NAME[pick]), big: N(c.r), ci: ci(c.lo, c.hi, 2), note: `${P(c.p)} · n = ${r.n}`, sub: `${t(NAME[pick])} = ${N(c.r)}, ${P(c.p)}` });
    out.read = [t(size < 0.005 ? 'The two do not move together.' : c.r > 0 ? 'People with a higher “{x}” tend to have a higher “{y}”.' : 'People with a higher “{x}” tend to have a lower “{y}”.', { x, y }), t(clear(c.p) ? 'A relation this strong would be unusual if there were none ({p}). It does not show that one causes the other.' : 'The data do not show a clear relation ({p}). That is not proof that there is none.', { p: P(c.p) })];
    out.tables = [{ title: t('The three correlations'), head: ['', t('Estimate'), '95% CI', 'p'], rows: all.map(z => [t(NAME[z.id]), N(z.r), z.lo === null ? '–' : span(z.lo, z.hi, 2), fmtP(z.p)]), foot: t('Pearson measures a straight line. Spearman and Kendall use ranks, so they suit any steady rise or fall and scores. Their intervals follow Bonett and Wright (2000). r² = {v}: the share of the variation that a straight line explains.', { v: N(all[0].r ** 2) }) }];
    const gap = Math.abs(all[0].r - all[1].r); if (pick === 'pearson' && gap >= 0.15) say('warn', t('Pearson and Spearman differ. A few extreme values or a curved relation may be the reason: look at the plot.')); else say('info', t('Look at the plot: one correlation can stand for very different patterns.'));
    out.article = t('{x} and {y}: {name} = {r} ({ci}; {p}; n = {n}).', { x, y, name: t(NAME[pick]), r: N(c.r), ci: ci(c.lo, c.hi, 2), p: P(c.p), n: r.n });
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
  out.read = out.read.filter(Boolean); return out;
}
