// The "Interpretation for your article" under each analysis: sentences to paste into a published review, made only from
// the numbers on the page. In this order (Ahmed, 2026-12-29): the finding, what it means, how certain it is, the method last.
// Never "significant" (Cochrane Handbook 15.3.2), and never "no difference" for an interval that only includes it.
// No page code here; app.js and more.js put them on the page, and tests/article.html has the cases.
//
// Each function returns the text. h: { t, fmt, pText, lang, show: a pooled value as the page writes it, measure: "risk ratio", single: one group only,
//   P: the pooled result, nullEffect: 1 or 0, I2, sm, e, c, out: the user's names, finding: "The risk of death was 20% lower with A than with B" or '' }
import { zeroOf } from './scenarios.js';
const ci = (P, h) => h.t('{est} (95% CI {lo} to {hi})', { est: h.show(P.est), lo: h.show(P.lower), hi: h.show(P.upper) });
const join = list => list.filter(Boolean).join(' ');
// Names are kept in their own direction inside Arabic, as t() does with what it fills in.
const names = (list, h) => new Intl.ListFormat(h.lang, { type: 'conjunction' }).format(h.lang === 'ar' ? list.map(x => `\u2068${x}\u2069`) : list);

// Which side of no effect the whole interval is on: 1, -1, or 0 when it includes no effect.
const side = (P, nullEffect) => (P.lower > nullEffect ? 1 : P.upper < nullEffect ? -1 : 0);

// ---- the main result. f: pooled_extract() in pooled.R
// Events per 1,000 people that the pooled ratio adds to (or takes from) the risk without it (Cochrane Handbook 15.4.4).
export const extraPer1000 = (x, risk, sm) => 1000 * (sm === 'RD' ? Math.min(1, Math.max(0, risk + x)) - risk : Math.min(1, sm === 'OR' ? x * risk / (1 - risk + x * risk) : x * risk) - risk);
export function resultText(f, h) {
  const { t, fmt, pText, P, single } = h, ratio = h.nullEffect === 1, het = f.het, clear = side(P, h.nullEffect);
  const v = { finding: h.finding, out: h.out, measure: h.measure, est: h.show(P.est), lo: h.show(P.lower), hi: h.show(P.upper), k: f.k, p: P.p != null && Number.isFinite(P.p) ? pText(P.p) : '' };
  const change = x => { const d = Math.round(100 * (x - 1)); return d ? t(d < 0 ? 'a {x}% reduction' : 'a {x}% increase', { x: Math.abs(d) }) : t('no change'); };
  const risk = h.acr ? h.acr / 100 : f.risk_c;   // the risk typed under the result, or the studies' own
  const events = x => { const d = extraPer1000(x, risk, h.sm); return t(d < 0 ? '{n} fewer' : '{n} more', { n: fmt(Math.abs(d), Math.abs(d) < 10 ? 1 : 0) }); };
  const i2 = (het.I2 ?? 0) * 100, spread = t(het.I2_lower != null ? 'I² = {i2}%, 95% CI {lo}% to {hi}%; τ² = {tau2}; Q = {q}, df = {df}, {p}' : 'I² = {i2}%; τ² = {tau2}; Q = {q}, df = {df}, {p}',
    { i2: fmt(i2, 1), lo: fmt((het.I2_lower ?? 0) * 100, 0), hi: fmt((het.I2_upper ?? 0) * 100, 0), tau2: fmt(het.tau2, 4), q: fmt(het.Q, 2), df: het.df_Q, p: pText(het.p_Q) });
  const zero = f.scn === 'binary' && f.m ? zeroOf(f.m) : null;
  const pi = f.random && f.prediction && Number.isFinite(f.predict?.lower) && f.predict, piSide = pi && side(pi, h.nullEffect);
  return join([
    h.finding ? t('{finding} ({measure} {est}, 95% CI {lo} to {hi}; {p}; {k} studies).', v)
      : t(h.out ? (v.p ? 'For {out}, the pooled {measure} was {est} (95% CI {lo} to {hi}; {p}; {k} studies).' : 'For {out}, the pooled {measure} was {est} (95% CI {lo} to {hi}; {k} studies).')
        : v.p ? 'The pooled {measure} was {est} (95% CI {lo} to {hi}; {p}; {k} studies).' : 'The pooled {measure} was {est} (95% CI {lo} to {hi}; {k} studies).', v),
    f.scn === 'proportion' && t('This corresponds to about {n} in every 100 people (95% CI {lo} to {hi}).', { n: fmt(100 * P.est, 0), lo: fmt(100 * P.lower, 0), hi: fmt(100 * P.upper, 0) }),
    ['COR', 'ZCOR'].includes(h.sm) ? t(clear ? 'The two measures shared about {r2}% of their variance.' : 'This does not show a clear correlation, because the 95% CI includes 0.', { r2: fmt(100 * P.est ** 2, 0) })
      : !single && (ratio ? t(clear ? 'The 95% CI is compatible with effects from {a} to {b}.' : 'This does not show a clear difference: the 95% CI is compatible with effects from {a} to {b}.', { a: change(P.lower), b: change(P.upper) })
        : !clear && t('This does not show a clear difference, because the 95% CI includes the null value.')),
    risk > 0 && risk < 1 && ['RR', 'OR'].includes(h.sm) && t(h.acr ? 'At an assumed event rate of {r} per 1,000 with {c}, this corresponds to {x} events per 1,000 people (95% CI {lo} to {hi}).' : 'At the median event rate with {c} ({r} per 1,000), this corresponds to {x} events per 1,000 people (95% CI {lo} to {hi}).', { c: h.c, r: fmt(1000 * risk, 1000 * risk < 10 ? 1 : 0), x: events(P.est), lo: events(P.lower), hi: events(P.upper) }),
    f.k > 1 && t(i2 >= 75 ? 'Results varied widely between the studies ({het}).' : i2 >= 30 ? 'Results varied between the studies ({het}).' : het.I2_upper == null || het.I2_upper >= 0.5 ? 'Little variation was seen between the studies, but this is uncertain ({het}).' : 'The studies gave similar results ({het}).', { het: spread }),
    pi && t(single ? 'In a new study, the true value would be expected to lie between {lo} and {hi} (95% prediction interval).' : piSide ? 'In a new study, the true effect would be expected to lie between {lo} and {hi} (95% prediction interval), on the same side of no effect.'
      : 'In a new study, the true effect could lie anywhere between {lo} and {hi} (95% prediction interval), so it may be absent or reversed in some settings.', { lo: h.show(pi.lower), hi: h.show(pi.upper) }),
    f.random && f.k > 1 && f.k < 5 && t('With only {k} studies, the variation between them is estimated poorly.', { k: f.k }),
    f.subgroup && t('The test for subgroup differences gave Q = {q} (df = {df}, {p}).', { q: fmt(f.subgroup.Q_b, 2), df: f.subgroup.df_b, p: pText(f.subgroup.p_b) }),
    h.sm === 'SMD' && f.m?.smd && t('Standardised mean differences were calculated as {name}.', { name: { Hedges: 'Hedges’ g', Cohen: 'Cohen’s d', Glass: 'Glass’s Δ' }[f.m.smd] }),
    zero === 'TACC' && t('Studies without events in one group were given the treatment-arm continuity correction.'), zero === 'exact' && f.common && t('The Mantel-Haenszel result used no continuity correction.'), zero && f.m.allstudies && t('Studies without events in either group were included.'),
    f.scn === 'binary' && f.method === 'GLMM' ? t(f.random ? 'The analysis used a random-effects logistic regression model.' : 'The analysis used a common-effect logistic regression model.')
    : t(!f.random ? 'The analysis used a common-effect model.' : f.method === 'GLMM' ? 'The analysis used a random-effects model.'
      : f.method_random_ci === 'HK' ? 'The analysis used a random-effects model ({m} estimator of τ², Hartung-Knapp confidence interval).' : 'The analysis used a random-effects model ({m} estimator of τ²).', { m: f.method_tau }),
  ]);
}

// ---- the other analyses of the same studies
// G: pooled_subgroup() in pooled.R
export function subgroupText(G, name, h) {
  const { t, fmt, pText, measure } = h;
  const list = G.levels.map((group, i) => Number.isFinite(G.est[i]) && t(G.k[i] === 1 ? '{group}: {est} (95% CI {lo} to {hi}; 1 study)' : '{group}: {est} (95% CI {lo} to {hi}; {k} studies)', { group, k: G.k[i], est: h.show(G.est[i]), lo: h.show(G.lower[i]), hi: h.show(G.upper[i]) })).filter(Boolean).join(t('; '));
  const v = { name, measure, list, q: fmt(G.Q_b, 2), df: G.df_b, p: G.p_b == null ? '' : pText(G.p_b) }, differ = G.p_b < 0.05;
  if (G.p_b == null) return t('The pooled {measure} in each subgroup was: {list}.', v);
  return join([
    t(differ ? (name ? 'The {measure} differed by {name} (test for subgroup differences: Q = {q}, df = {df}, {p}).' : 'The {measure} differed between the subgroups (test for subgroup differences: Q = {q}, df = {df}, {p}).')
      : name ? 'There was no clear evidence that the {measure} differed by {name} (test for subgroup differences: Q = {q}, df = {df}, {p}).' : 'There was no clear evidence that the {measure} differed between the subgroups (test for subgroup differences: Q = {q}, df = {df}, {p}).', v),
    t('The pooled {measure} in each subgroup was: {list}.', v),
    G.tau_common && t('One between-study variance (τ²) was assumed for all subgroups.'),
    differ ? t('The result for all studies together may therefore not apply equally to every subgroup. The subgroups contain different studies, so other differences between those studies may also explain this.')
      : t('This test has low power, so a real difference between the subgroups cannot be ruled out.'),
  ]);
}

// What each term of a meta-regression says. names: { cov, cov2, subgroup }.
export function metaregTerms(R, names) {
  return R.term.map((term, i) => ({ term, i, level: term.startsWith('subgroup') ? term.slice(8) : '', name: names[term] || names.subgroup, est: R.est[i], lower: R.lower[i], upper: R.upper[i], se: R.se?.[i], p: R.p[i] })).filter(x => x.term !== 'intrcpt');
}
// Several terms in one model: two covariates, or a covariate and subgroups, or more than two subgroups.
export function metaregManyText(R, N, scale, h) {
  const { t, fmt, pText, measure } = h, T = metaregTerms(R, N), cats = T.filter(x => x.level), out = x => fmt(R.log_scale ? Math.exp(x) : x, 3);
  // The subgroups are judged together, not one by one.
  const sure = [...T.filter(x => !x.level && x.p < 0.05).map(x => x.name), ...(cats.length && (R.p_sub ?? cats[0].p) < 0.05 ? [N.subgroup] : [])], all = [...new Set(T.map(x => x.name))], say = x => ({ cov: x.name, level: x.level, ref: R.ref, scale, x: out(x.est), lo: out(x.lower), hi: out(x.upper), p: pText(x.p) });
  return join([
    t(sure.length ? 'The {measure} was related to {cov} across {k} studies.' : 'There was no clear evidence that the {measure} was related to {cov} across {k} studies.', { measure, cov: names(sure.length ? sure : all, h), k: R.k }),
    all.length > 1 && t('One model included {covs}, so each result allows for the others.', { covs: names(all, h) }),
    ...T.map(x => t(x.level ? (R.log_scale ? 'Compared with {ref}, it was multiplied by {x} in {level} (95% CI {lo} to {hi}; {p}).' : scale ? 'Compared with {ref}, it differed by {x} on the {scale} scale in {level} (95% CI {lo} to {hi}; {p}).' : 'Compared with {ref}, it differed by {x} in {level} (95% CI {lo} to {hi}; {p}).')
      : R.log_scale ? 'For each 1-unit increase in {cov}, it was multiplied by {x} (95% CI {lo} to {hi}; {p}).' : scale ? 'For each 1-unit increase in {cov}, it changed by {x} on the {scale} scale (95% CI {lo} to {hi}; {p}).' : 'For each 1-unit increase in {cov}, it changed by {x} (95% CI {lo} to {hi}; {p}).', say(x))),
    cats.length > 1 && R.p_sub != null && t('The test of all levels of {cov} together gave {p}.', { cov: N.subgroup, p: pText(R.p_sub) }),
    R.R2 != null && t('Differences in {cov} accounted for about {r2}% of the variance between studies.', { cov: names(all, h), r2: fmt(R.R2, 0) }),
    sure.length && t('This relationship is between studies: it does not show that {cov} causes the difference, or that it holds for individual people.', { cov: names(sure, h) }),
    R.k < 10 * all.length && t(all.length > 1 ? 'With fewer than 10 studies for each covariate, the analysis had little power.' : 'With fewer than 10 studies, the analysis had little power.'),
  ]);
}
// R: pooled_metareg(). scale: the name of the scale the coefficient is on, when it has no plain meaning.
export function metaregText(R, cov, scale, h) {
  const { t, fmt, pText, measure } = h, i = R.term.findIndex(x => x !== 'intrcpt'), out = x => fmt(R.log_scale ? Math.exp(x) : x, 3), sure = R.p[i] < 0.05;
  const at = x => { const y = R.est[0] + R.est[i] * x; return h.show(R.log_scale ? Math.exp(y) : y); };   // the regression line itself
  return join([
    t(sure ? 'The {measure} was related to {cov} across {k} studies.' : 'There was no clear evidence that the {measure} was related to {cov} across {k} studies.', { measure, cov, k: R.k }),
    t(R.log_scale ? 'For each 1-unit increase, it was multiplied by {x} (95% CI {lo} to {hi}; {p}).' : scale ? 'For each 1-unit increase, it changed by {x} on the {scale} scale (95% CI {lo} to {hi}; {p}).' : 'For each 1-unit increase, it changed by {x} (95% CI {lo} to {hi}; {p}).',
      { scale, x: out(R.est[i]), lo: out(R.lower[i]), hi: out(R.upper[i]), p: pText(R.p[i]) }),
    sure && !scale && R.ends?.length === 2 && t('The meta-regression model predicts a {measure} of {a} at the lowest value studied ({lo}) and {b} at the highest ({hi}).', { measure, a: at(R.ends[0]), b: at(R.ends[1]), lo: +R.ends[0].toFixed(2), hi: +R.ends[1].toFixed(2) }),
    R.R2 != null && t('Differences in {cov} accounted for about {r2}% of the variance between studies.', { cov, r2: fmt(R.R2, 0) }),
    sure && t('This relationship is between studies: it does not show that {cov} causes the difference, or that it holds for individual people.', { cov }),
    R.k < 10 && t('With fewer than 10 studies, the analysis had little power.'),
  ]);
}

// T: pooled_trimfill(). k: the studies that were pooled.
export function trimfillText(T, k, h) {
  const { t, measure } = h, v = { k0: T.k0, k, measure, adj: ci(T.adjusted, h), orig: ci(T.original, h) }, was = side(T.original, h.nullEffect), now = side(T.adjusted, h.nullEffect);
  return join([
    !T.k0 ? t('Allowing for possible missing studies did not change the result: the trim-and-fill method added none, and the pooled {measure} stayed at {orig}.', v)
      : !h.single && t(was !== now ? (!now ? 'The finding did not hold after allowing for possible missing studies: the 95% CI then included the null value.' : 'The finding changed after allowing for possible missing studies: the 95% CI then excluded the null value.')
        : was ? 'The finding held after allowing for possible missing studies: the 95% CI still excluded the null value.' : 'Allowing for possible missing studies still gave no clear evidence of an effect.'),
    T.k0 > 0 && t(T.k0 === 1 ? 'With 1 hypothetical study added by the trim-and-fill method, the pooled {measure} was {adj}, compared with {orig} from the {k} studies included.' : 'With {k0} hypothetical studies added by the trim-and-fill method, the pooled {measure} was {adj}, compared with {orig} from the {k} studies included.', v),
    t('This is a sensitivity analysis: it assumes that any asymmetry comes from missing studies, which the method cannot confirm.'),
  ]);
}

// Study names such as "Hart 1977" in order of their years: the table is a timeline.
export function byYear(labels) {
  const y = labels.map(s => +(String(s).match(/(?:19|20)\d\d(?!\d)/g) || []).at(-1));
  return y.every(Boolean) && y[0] < y.at(-1) && y.every((x, i) => !i || x >= y[i - 1]);
}
// From which study on the interval has left out "no effect" and kept doing so; -1 if it does not at the end.
export function settledAt(C, nullEffect) {
  const out = C.est.map((x, i) => Number.isFinite(x) && (C.lower[i] > nullEffect || C.upper[i] < nullEffect)), last = out.lastIndexOf(false);
  return last === out.length - 1 ? -1 : last + 1;
}
// C: pooled_cum(). order: 'precision', 'cov' or '' (as in the table).
export function cumulativeText(C, order, cov, nullEffect, h) {
  const { t, measure } = h, k = C.studlab.length, at = settledAt(C, nullEffect), P = i => ci({ est: C.est[i], lower: C.lower[i], upper: C.upper[i] }, h), a = C.est.findIndex(Number.isFinite);
  return join([
    !h.single && (at === 0 ? t('In a cumulative meta-analysis, the 95% CI excluded the null value from the first study onwards.') : at > 0 ? t('In a cumulative meta-analysis, the 95% CI has excluded the null value since {study} was added (study {n} of {k}).', { study: C.studlab[at], n: at + 1, k })
      : t('In a cumulative meta-analysis, the evidence did not settle: with all {k} studies, the 95% CI still included the null value.', { k })),
    at > 0 && at < k - 1 && !h.single && t('The studies added after that did not change this conclusion.'),
    t('The pooled {measure} was {first} with the first study and {last} with all {k} studies.', { measure, k, first: P(Math.max(a, 0)), last: P(k - 1) }),
    t(order === 'precision' ? 'Studies were added one at a time, the most precise first.' : order === 'cov' ? 'Studies were added one at a time in order of {cov}, lowest first.'
      : byYear(C.studlab) ? 'Studies were added one at a time in order of publication year.' : 'Studies were added one at a time, starting with {study}.', { cov, study: C.studlab[0] }),
    !h.single && t('These intervals are not adjusted for repeated testing.'),
  ]);
}

// T: pooled_tsa(). set: { alpha, power, futility, pc, effect: "RR 0.8", adj: "D² (diversity)" or '' }
export function tsaText(T, set, h) {
  const { t, fmt, measure } = h, n = x => Math.round(x).toLocaleString(), v = { alpha: fmt(set.alpha * 100, 0), power: fmt(set.power * 100, 0), effect: set.effect, adj: set.adj };
  const size = { ris: n(T.ris), ais: n(T.ais), pct: Math.round(100 * T.ais / T.ris), more: n(T.ris - T.ais), effect: set.effect };
  return join([
    t(T.crossed ? 'The evidence for an effect held after allowing for repeated testing: in a trial sequential analysis, the cumulative Z-curve crossed the monitoring boundary.'
      : T.ais >= T.ris ? 'An effect as large as {effect} is unlikely: in a trial sequential analysis, the required information size was reached and the cumulative Z-curve did not cross the monitoring boundary.'
      : T.futile ? 'An effect as large as {effect} is unlikely: in a trial sequential analysis, the cumulative Z-curve was between the futility boundaries before the required information size was reached.'
      : 'The evidence is not yet conclusive: in a trial sequential analysis, the cumulative Z-curve did not cross the monitoring boundary and the required information size was not reached.', size),
    T.lower != null && t(T.unadjusted ? 'The pooled {measure} was {est} (95% CI {lo} to {hi}, not adjusted for repeated testing because there was more information than required).' : 'The pooled {measure} was {est} (TSA-adjusted 95% CI {lo} to {hi}).', { measure, est: fmt(T.est, 2), lo: fmt(T.lower, 2), hi: fmt(T.upper, 2) }),
    t('The studies included {ais} participants, {pct}% of the {ris} required.', size),
    !T.crossed && !T.futile && T.ais < T.ris && t('About {more} more participants would be needed to confirm or rule out an effect of {effect}.', size),
    t(set.adj ? 'The analysis used O’Brien-Fleming type monitoring boundaries, a two-sided alpha of {alpha}%, {power}% power, {effect} as the smallest effect worth detecting, and a heterogeneity correction by {adj}.'
      : 'The analysis used O’Brien-Fleming type monitoring boundaries, a two-sided alpha of {alpha}%, {power}% power and {effect} as the smallest effect worth detecting.', v),
    set.futility && set.futility !== 'none' && t(set.futility === 'binding' ? 'The futility boundaries were binding.' : 'The futility boundaries were non-binding.'),
    T.sd != null && t('The required size was worked out with a standard deviation of {sd}, pooled from the studies.', { sd: fmt(T.sd, 2) }),
    set.pc && t('The event rate of the control group was set to {pc}%.', { pc: set.pc }),
  ]);
}

// What stands out in pooled_baujat(): the study furthest right, the one highest up, and the first one's share of the heterogeneity.
export function baujatTop(B) {
  const top = v => v.reduce((best, x, i) => (x != null && (best < 0 || x > v[best]) ? i : best), -1), a = top(B.x), b = top(B.y), sum = B.x.reduce((s, x) => s + (x || 0), 0);
  return { right: B.studlab[a], high: B.studlab[b], same: a === b, pct: sum > 0 ? 100 * B.x[a] / sum : null };
}
// B.without: pooled_loo(), the pooled result without each study in turn
export function baujatText(B, h) {
  const { t, fmt, measure } = h, { right, high, same, pct } = baujatTop(B), at = x => B.studlab.indexOf(x), W = B.without, b = at(high), out = { est: W.est[b], lower: W.lower[b], upper: W.upper[b] };
  const v = { a: right, b: high, pct: pct == null ? '' : fmt(pct, 0), measure }, i2 = W.I2[at(right)], holds = side(out, h.nullEffect) === side(h.P, h.nullEffect);
  return join([
    t(pct == null ? '{b} had the most influence on the pooled {measure}.' : same ? '{a} contributed the most to the heterogeneity ({pct}% of the total) and also had the most influence on the pooled {measure}.'
      : '{a} contributed the most to the heterogeneity ({pct}% of the total), while {b} had the most influence on the pooled {measure}.', v),
    Number.isFinite(out.est) && t('Without {b}, the pooled {measure} was {est}, compared with {all} from all studies.', { b: high, measure, est: ci(out, h), all: ci(h.P, h) }),
    !h.single && Number.isFinite(out.est) && t(holds ? 'The conclusion therefore did not depend on this study.' : 'The conclusion therefore depended on this study.'),
    pct != null && i2 != null && h.I2 != null && t('Without {a}, I² was {x}%, compared with {y}% for all studies.', { a: right, x: fmt(100 * i2, 0), y: fmt(100 * h.I2, 0) }),
  ]);
}

// out: the names of the studies outside the lines, of k
// Chance alone puts 1 in 20 outside; "more than chance" needs a count that chance would give in under 1 of 20 reviews.
const byChance = (n, k) => { let p = 0, term = 0.95 ** k; for (let i = 0; i < n; i++) { p += term; term *= (k - i) / (i + 1) * (0.05 / 0.95); } return 1 - p; };
export function galbraithText(out, k, h) {
  const { t, fmt } = h, n = out.length, v = { n, k, names: names(out, h) };
  return join([
    t(!n ? 'The studies were compatible with one common effect: all {k} lay inside the 95% limits around it in a Galbraith plot.'
      : byChance(n, k) < 0.05 ? 'The studies differed more than chance alone would explain: {n} of {k} lay outside the 95% limits around the common effect in a Galbraith plot ({names}).'
      : 'Most studies were compatible with one common effect: {n} of {k} lay outside the 95% limits around it in a Galbraith plot ({names}).', v),
    n > 0 && t('By chance alone, about 1 in 20 would be expected to lie outside.'),
    h.I2 != null && t('Heterogeneity across all studies was I² = {i2}%.', { i2: fmt(100 * h.I2, 0) }),
  ]);
}

// V: pooled_labbe(). e, c: the names of the groups.
export function labbeText(V, e, c, h) {
  const { t, fmt } = h, same = V.k - V.lower - V.higher, wide = V.base?.[1] >= 1.5 * V.base?.[0], v = { k: V.k, e, c, a: V.lower, b: V.higher }, pct = x => fmt(100 * x, 100 * x < 10 ? 1 : 0), [lo, hi] = (V.base || []).map(pct);
  return join([
    t(V.lower === V.k ? 'The direction of the effect was the same in all {k} studies: the event rate was lower with {e} than with {c}.' : V.higher === V.k ? 'The direction of the effect was the same in all {k} studies: the event rate was higher with {e} than with {c}.'
      : 'The direction of the effect varied: of {k} studies, the event rate was lower with {e} than with {c} in {a} and higher in {b}.', v),
    same > 0 && t('It was the same in both groups in {n}.', { n: same }),
    wide && t('The event rate with {c} ranged from {lo}% to {hi}%, so the studies included people at different baseline risk.', { c, lo, hi }),
    wide && h.nullEffect === 1 && t('The same {measure} therefore means a different number of events prevented or caused in each setting.', { measure: h.measure }),
  ]);
}

// E: pooled_bias(). test: its name for the reader.
export function biasText(E, test, h) {
  const { t, fmt, pText } = h;
  if (!E.ran) return t('Small-study effects, including publication bias, could not be assessed: only {k} studies could be pooled, and tests for funnel plot asymmetry need at least 10.', { k: E.k });
  const v = { test, k: E.k, bias: fmt(E.bias), se: fmt(E.se_bias), stats: `t = ${fmt(E.stat)}, df = ${E.df}, ${pText(E.p)}` };
  return join([
    t(E.p < 0.1 ? 'Smaller studies tended to give different results from larger ones ({test}, {k} studies: bias coefficient {bias}, SE {se}; {stats}).' : 'There was no clear evidence of small-study effects ({test}, {k} studies: bias coefficient {bias}, SE {se}; {stats}).', v),
    t(E.p < 0.1 ? 'The pooled {measure} may therefore overstate or understate the true effect. Publication bias is one possible cause; real differences between small and large studies are another.' : 'The test has limited power, so publication bias cannot be ruled out.', { measure: h.measure }),
    t('A p value below 0.10 was taken as a sign of funnel plot asymmetry.'),
  ]);
}

// range: the lowest and highest pooled result; flips: the studies whose removal changes the answer; excludes: with all studies, the interval leaves out no effect
export function looText(range, flips, excludes, h) {
  const { t, measure } = h, studies = names(flips, h);
  return join([
    !h.single && (!flips.length ? t(excludes ? 'The finding did not depend on any single study: the 95% CI excluded the null value whichever study was left out.' : 'No single study explained the lack of a clear effect: the 95% CI included the null value whichever study was left out.')
      : t(flips.length === 1 ? (excludes ? 'The finding depended on one study ({studies}): without it, the 95% CI included the null value.' : 'The finding depended on one study ({studies}): without it, the 95% CI excluded the null value.')
        : (excludes ? 'The finding depended on single studies: without any one of these, the 95% CI included the null value ({studies}).' : 'The finding depended on single studies: without any one of these, the 95% CI excluded the null value ({studies}).'), { studies })),
    t('Leaving out one study at a time gave a pooled {measure} from {lo} to {hi}, compared with {all} from all studies.', { measure, lo: h.show(range[0]), hi: h.show(range[1]), all: ci(h.P, h) }),
  ]);
}

// ---- network meta-analysis. f: pooled_net() in pooled.R
const outside = (P, nullEffect) => P.est.map((_, i) => i).filter(i => P.lower[i] > nullEffect || P.upper[i] < nullEffect);   // whose interval leaves out no effect
const MANY = 6;   // more than this are counted, not listed

// The main result: each treatment against the reference, the ranking and the heterogeneity.
export function netText(f, h) {
  const { t, fmt, measure } = h, V = f.vs_ref, ref = f.reference, nv = f.null_effect, het = f.het, good = f.small_values === 'desirable' ? -1 : 1;
  const each = V.treat.map((group, i) => ({ to: side({ lower: V.lower[i], upper: V.upper[i] }, nv) * good, text: t('{group}: {est} (95% CI {lo} to {hi})', { group, est: h.show(V.est[i]), lo: h.show(V.lower[i]), hi: h.show(V.upper[i]) }) }));
  const those = to => each.filter(x => x.to === to).map(x => x.text).join(t('; ')), [better, worse, unclear] = [1, -1, 0].map(those);
  const ranks = Object.entries(f.pscore).sort((a, b) => b[1] - a[1]), [a, b] = ranks.map(x => x[0]), P = f.pairs, i = P.k.findIndex((_, j) => (P.a[j] === a && P.b[j] === b) || (P.a[j] === b && P.b[j] === a));
  const top = i >= 0 && ranks.length > 2 && { a: P.a[i], b: P.b[i], est: h.show(P.est[i]), lo: h.show(P.lower[i]), hi: h.show(P.upper[i]) };
  return join([
    better && t('These treatments gave better results than {ref} ({measure}): {list}.', { ref, measure, list: better }),
    worse && t('These treatments gave worse results than {ref} ({measure}): {list}.', { ref, measure, list: worse }),
    unclear && t(better || worse ? 'There was no clear evidence of a difference from {ref} for the others ({measure}): {list}.' : 'There was no clear evidence that any treatment differed from {ref} ({measure}): {list}.', { ref, measure, list: unclear }),
    t(f.small_values === 'desirable' ? 'By P-score, with smaller values treated as better, the treatments ranked: {list}.' : 'By P-score, with larger values treated as better, the treatments ranked: {list}.', { list: ranks.map(([name, p]) => t('{name} ({score})', { name, score: fmt(p, 2) })).join(t('; ')) }),
    top ? t(side({ lower: P.lower[i], upper: P.upper[i] }, nv) ? 'The first two in this ranking also differed from each other ({pair}).' : 'The first two did not clearly differ from each other ({pair}), so the ranking alone does not show which is better.', { pair: t('{a} versus {b}: {est}, 95% CI {lo} to {hi}', top) })
      : t('This ranking does not show how large the differences between treatments are.'),
    het.I2 != null && (f.random ? t('Heterogeneity in the network was I² = {i2}% and τ² = {tau2}.', { i2: fmt(het.I2 * 100, 0), tau2: fmt(het.tau2, 4) }) : t('Heterogeneity in the network was I² = {i2}%.', { i2: fmt(het.I2 * 100, 0) })),
    t(f.random ? 'A random-effects network meta-analysis included {k} studies of {n} treatments.' : 'A common-effect network meta-analysis included {k} studies of {n} treatments.', { k: f.k, n: f.n }),
  ]);
}

// The funnel plot of a network. E: pooled_net_bias() in pooled.R
export function netBiasText(E, h) {
  const { t, fmt, pText } = h;
  if (!E.ran) return t('Small-study effects, including publication bias, could not be assessed: the network had only {k} studies, and tests for funnel plot asymmetry need at least 10.', { k: E.k });
  return join([
    t(E.p < 0.1 ? 'Smaller studies in the network tended to give different results from larger ones (Egger’s test on the comparison-adjusted funnel plot, {k} studies: bias coefficient {bias}, SE {se}; {stats}).' : 'There was no clear evidence of small-study effects in the network (Egger’s test on the comparison-adjusted funnel plot, {k} studies: bias coefficient {bias}, SE {se}; {stats}).',
      { k: E.k, bias: fmt(E.bias), se: fmt(E.se_bias), stats: `t = ${fmt(E.stat)}, df = ${E.df}, ${pText(E.p)}` }),
    t(E.p < 0.1 ? 'Publication bias is one possible cause; real differences between small and large studies are another.' : 'The test has limited power, so publication bias cannot be ruled out.'),
    t('Each study was compared with the average of its own pair of treatments, with the treatments ordered from the oldest or least active to the newest.'),
    t('A p value below 0.10 was taken as a sign of funnel plot asymmetry.'),
  ]);
}

// The shape of the network: which pairs were studied, and which most often.
export function netgraphText(f, h) {
  const { t } = h, P = f.pairs, all = P.k.length, direct = P.k.filter(k => k > 0).length, max = Math.max(...P.k);
  const most = P.k.flatMap((k, i) => (k === max ? [h.t('{a} versus {b}', { a: P.a[i], b: P.b[i] })] : []));
  const once = P.k.filter(k => k === 1).length;
  return join([
    direct === all ? t('Every pair of treatments was compared directly in at least one study.')
      : all - direct === 1 ? t('Direct evidence was available for all but one of the {y} possible pairs of treatments; the result for that pair rests on indirect comparisons alone.', { y: all })
      : t('Direct evidence was available for {x} of the {y} possible pairs of treatments; the results for the other {z} rest on indirect comparisons alone.', { x: direct, y: all, z: all - direct }),
    max > 1 && most.length <= 3 && direct > 1 && t(most.length === 1 ? 'The most studied comparison was {list} ({k} studies).' : 'The most studied comparisons were {list} ({k} studies each).', { list: most.join(t('; ')), k: max }),
    once > 0 && direct > 1 && t('Of the direct comparisons, {n} rested on a single study.', { n: once }),
    direct < all && t('Indirect comparisons are valid only if the studies are alike in everything that could change the effect.'),
    t('The network included {k} studies and {n} treatments.', { k: f.k, n: f.n }),
  ]);
}

export function leagueText(f, h) {
  const { t, measure } = h, P = f.pairs, out = outside(P, f.null_effect), y = P.k.length;
  const list = out.map(i => t('{a} versus {b}: {est} (95% CI {lo} to {hi})', { a: P.a[i], b: P.b[i], est: h.show(P.est[i]), lo: h.show(P.lower[i]), hi: h.show(P.upper[i]) })).join(t('; '));
  return join([
    !out.length ? t('No two treatments in the network clearly differed: the 95% CI included the null value for all {y} pairs.', { y })
      : out.length > MANY ? t('Of the {y} pairs of treatments, {x} clearly differed, with a 95% CI that excluded the null value ({measure}); the league table gives all estimates.', { y, x: out.length, measure })
      : t('Of the {y} pairs of treatments, {x} clearly differed, with a 95% CI that excluded the null value ({measure}): {list}.', { y, x: out.length, measure, list }),
    out.length < y && t(out.length ? 'For the other pairs, this does not show that the treatments work equally well.' : 'This does not show that the treatments work equally well.'),
    out.length > 0 && y > 1 && t('The intervals are not adjusted for the number of comparisons, so some of these differences may be due to chance.'),
  ]);
}

// Do direct and indirect evidence agree?
export function splitText(f, h) {
  const { t, fmt, pText } = h, S = f.split, het = f.het, n = S?.comparison?.length || 0;
  if (!n) return t('The consistency of direct and indirect evidence could not be checked, because no comparison had both.');
  const bad = S.p.map((p, i) => i).filter(i => S.p[i] != null && S.p[i] < 0.05), pair = i => { const [a, b] = S.comparison[i].split(S.sep || ':'); return t('{a} versus {b}', { a, b }); };
  const list = bad.map(i => t('{pair}: {direct} direct, {indirect} indirect, {p}', { pair: pair(i), direct: h.show(S.direct[i]), indirect: h.show(S.indirect[i]), p: pText(S.p[i]) })).join(t('; '));
  return join([
    !bad.length ? (n === 1 ? t('There was no clear evidence that direct and indirect evidence disagreed for the one comparison that had both, {pair} (node-splitting, p ≥ 0.05).', { pair: pair(0) }) : t('There was no clear evidence that direct and indirect evidence disagreed for any of the {n} comparisons that had both (node-splitting, all p ≥ 0.05).', { n }))
      : bad.length > MANY ? t('Direct and indirect evidence disagreed for {x} of the {n} comparisons that had both (node-splitting, p < 0.05).', { x: bad.length, n }) : t('Direct and indirect evidence disagreed for {x} of the {n} comparisons that had both (node-splitting, p < 0.05): {list}.', { x: bad.length, n, list }),
    het.p_inc != null && het.df_inc > 0 && t(het.inc_random ? 'The test for inconsistency between designs, allowing for heterogeneity, gave Q = {q} (df = {df}, {p}).' : 'The test for inconsistency between designs gave Q = {q} (df = {df}, {p}).', { q: fmt(het.Q_inc, 2), df: het.df_inc, p: pText(het.p_inc) }),
    !bad.length && het.df_inc > 0 && het.p_inc != null && het.p_inc < 0.05 ? t('This suggests inconsistency somewhere in the network, so its estimates should be read with caution.') : t(bad.length ? 'Estimates from the network should be read with caution where direct and indirect evidence disagree.' : 'These tests have low power, so they do not prove that the evidence is consistent.'),
  ]);
}
