import { drawPictures } from './learn-pictures.js';
import { drawStatsPictures } from './learn-stats.js';

// Pooled: the Learn page's contents. A numbered eyebrow and a "Next" link on each note, its pictures,
// sources and Try it button, and a side index (a pill on narrow screens) that follows your reading.

// "Try it": the example each note opens. [data type, results tab, analysis under More], ['convert', calculator], ['page', address, name of the page] or ['stats', { test: its name on the Statistics page }].
export const TRY = {
  reading: ['binary', 'forest'], models: ['binary', 'summary'], het: ['binary', 'summary'], pi: ['binary', 'forest'], tau: ['binary', 'summary'],
  measures: ['continuous', 'summary'], funnel: ['mean', 'funnel'], loo: ['binary', 'loo'],
  correlations: ['cor', 'forest'], rates: ['inc', 'forest'], baujat: ['continuous', 'more', 'bau'], galbraith: ['continuous', 'more', 'gal'], labbe: ['binary', 'more', 'lab'],
  subgroups: ['binary', 'more', 'sub'], metareg: ['mean', 'more', 'reg'], trimfill: ['mean', 'more', 'tf'], cumulative: ['binary', 'more', 'cum'], tsa: ['binary', 'more', 'tsa'],
  nma: ['netbin', 'netgraph'], accuracy: ['dta', 'roc'],
  medians: ['convert', 'iqr'], baseline: ['convert', 'change'], hazard: ['convert', 'hr'], several: ['convert', 'combine'],
  'from-paper': ['page', 'data', 'My Data'], 'from-graph': ['page', 'graph', 'Graph Reader'], 'many-studies': ['convert', 'iqr'], 'survival-at': ['page', 'graph', 'Graph Reader'], 'two-people': ['page', 'compare', 'Extraction Comparison'], 'figure-data': ['binary', 'forest'],
  'risk-numbers': ['page', 'graph', 'Graph Reader'], 'in-articles': ['page', 'compare', 'Extraction Comparison'], wording: ['binary', 'summary'],
  'per-1000': ['binary', 'summary'], influence: ['continuous', 'more', 'bau'], 'net-ratios': ['netgen', 'netgraph'], 'net-ranking': ['netbin', 'league'], 'net-funnel': ['netbin', 'netfunnel'], nomogram: ['dta', 'fagan'], 'test-groups': ['dta', 'summary'], deeks: ['dta', 'deeks'],
  clusters: ['convert', 'cluster'], crossovers: ['convert', 'crossover'], reliability: ['page', 'compare', 'Extraction Comparison'], 'data-sheet': ['page', 'stats', 'Statistics'], 'which-test': ['page', 'stats', 'Statistics'],
  describing: ['stats', { desc: 'Descriptive statistics', table1: 'Table 1' }], 'sample-size': ['stats', { size: 'Sample size and power' }], 'one-group': ['stats', { t1: 'One-sample t test', binom: 'Binomial test', gof: 'Chi-square goodness of fit' }],
  'two-means': ['stats', { t2: 't test' }], 'two-ranks': ['stats', { mw: 'Mann-Whitney U test' }], 'three-groups': ['stats', { anova: 'One-way ANOVA', kw: 'Kruskal-Wallis test' }], percentages: ['stats', { chi: 'Chi-square test', fisher: 'Fisher’s exact test' }],
  'before-after': ['stats', { tpair: 'Paired t test', wilcox: 'Wilcoxon signed-rank test' }], 'yes-no-twice': ['stats', { mcnemar: 'McNemar’s test' }], repeated: ['stats', { rm: 'Repeated-measures ANOVA' }],
  relation: ['stats', { corr: 'Correlation', cmat: 'Correlation matrix', pcor: 'Partial correlation' }], 'roc-curve': ['stats', { roc: 'ROC curve' }], linear: ['stats', { lin: 'Linear regression' }], logistic: ['stats', { logit: 'Logistic regression' }],
  'survival-curves': ['stats', { km: 'Survival curves' }], 'cox-model': ['stats', { cox: 'Cox regression' }], 'raters-answers': ['stats', { kappa: 'Kappa' }], 'raters-numbers': ['stats', { icc: 'Intraclass correlation (ICC)' }], 'two-devices': ['stats', { ba: 'Bland-Altman' }], scale: ['stats', { alpha: 'Cronbach’s alpha and omega' }],
};
// The tour (tours.js) that shows the tool a note is about.
const TOUR = { reading: 'forest', models: 'model', funnel: 'funnel', loo: 'loo', correlations: 'cor', rates: 'inc', baujat: 'bau', galbraith: 'gal', labbe: 'lab', subgroups: 'sub', metareg: 'reg', trimfill: 'tf', cumulative: 'cum', tsa: 'tsa', nma: 'network', accuracy: 'accuracy', medians: 'calculator', hazard: 'curves',
  'from-paper': 'extract', 'from-graph': 'graph', 'many-studies': 'calculator', 'survival-at': 'curves', 'two-people': 'compare', 'figure-data': 'figure', 'risk-numbers': 'curves' };
// Sources: a chapter and section of the Cochrane Handbook, or a paper or package with its address.
const HB = 'https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-';
const SOURCES = {
  reading: [['10', '10.2.1']], models: [['10', '10.10.4']], het: [['10', '10.10.2']], pi: [['10', '10.10.4.3']], tau: [['10', '10.10.4.4']],
  measures: [['10', '10.4.3'], ['10', '10.5.1'], ['Schwarzer 2019', 'https://doi.org/10.1002/jrsm.1348']],
  zero: [['10', '10.4.4']], funnel: [['13', '13.3.4']], loo: [['10', '10.14']], subgroups: [['10', '10.11.3']], metareg: [['10', '10.11.4']],
  correlations: [['Quintana 2015', 'https://doi.org/10.3389/fpsyg.2015.01549']], rates: [['06', '6.7.1'], ['10', '10.8'], ['Rose 2025', 'https://doi.org/10.1002/cesm.70022']],
  baujat: [['Baujat 2002', 'https://doi.org/10.1002/sim.1221'], ['10', '10.10.3']], galbraith: [['Galbraith 1988', 'https://doi.org/10.1002/sim.4780070807']],
  labbe: [['L’Abbé 1987', 'https://doi.org/10.7326/0003-4819-107-2-224'], ['Sharp 1996', 'https://doi.org/10.1136/bmj.313.7059.735']],
  trimfill: [['Duval, Tweedie 2000', 'https://doi.org/10.1111/j.0006-341X.2000.00455.x']],
  cumulative: [['Lau 1992', 'https://doi.org/10.1056/NEJM199207233270406'], ['10', '10.15.1']],
  tsa: [['10', '10.15.3'], ['Wetterslev 2017', 'https://doi.org/10.1186/s12874-017-0315-7']],
  nma: [['11', '11.2.2'], ['11', '11.4.4']],
  accuracy: [['Cochrane DTA Handbook 2023', 'https://doi.org/10.1002/9781119756194'], ['Reitsma 2005', 'https://doi.org/10.1016/j.jclinepi.2005.02.022'], ['Chu, Cole 2006', 'https://doi.org/10.1016/j.jclinepi.2006.06.011'], ['Deeks, Altman 2004', 'https://doi.org/10.1136/bmj.329.7458.168']],
  medians: [['06', '6.5.2']], baseline: [['06', '6.5.2.8'], ['10', '10.5.2']], hazard: [['06', '6.8.2'], ['Tierney 2025', 'https://doi.org/10.1186/s13643-025-02752-z']], several: [['06', '6.2.4'], ['23', '23.3.4']],
  'from-paper': [['05', '5.5.4']], 'from-graph': [['05', '5.5.8'], ['06', '6.5.2.2']], 'many-studies': [['06', '6.5.2'], ['10', '10.14']],
  'survival-at': [['06', '6.8.1'], ['Morris 2019', 'https://doi.org/10.1136/bmjopen-2019-030215']], 'two-people': [['05', '5.5.2'], ['05', '5.5.5'], ['PRISMA 2020', 'https://doi.org/10.1136/bmj.n71']],
  'figure-data': [['PRISMA 2020', 'https://doi.org/10.1136/bmj.n71']], wording: [['15', '15.3.2'], ['15', '15.6.4']],
  'risk-numbers': [['Guyot 2012', 'https://doi.org/10.1186/1471-2288-12-9']], 'in-articles': [['05', '5.4.3'], ['Mathes 2017', 'https://doi.org/10.1186/s12874-017-0431-4']],
  'per-1000': [['15', '15.4.4']], influence: [['Viechtbauer, Cheung 2010', 'https://doi.org/10.1002/jrsm.11']], 'net-ratios': [['11', '11.4.4'], ['Woods 2010', 'https://doi.org/10.1186/1471-2288-10-54']], 'net-ranking': [['Rücker, Schwarzer 2015', 'https://doi.org/10.1186/s12874-015-0060-8']],
  'net-funnel': [['Chaimani 2013', 'https://doi.org/10.1371/journal.pone.0076654']], nomogram: [['Fagan 1975', 'https://doi.org/10.1056/NEJM197507312930513'], ['Deeks, Altman 2004', 'https://doi.org/10.1136/bmj.329.7458.168']],
  'test-groups': [['Cochrane DTA Handbook 2023', 'https://doi.org/10.1002/9781119756194'], ['Schuetz 2010', 'https://doi.org/10.7326/0003-4819-152-3-201002020-00008']], deeks: [['Deeks 2005', 'https://doi.org/10.1016/j.jclinepi.2005.01.016'], ['Schlattmann 2023', 'https://doi.org/10.1515/cclm-2022-1256']],
  clusters: [['23', '23.1.4']], crossovers: [['23', '23.2.7']], reliability: [['05', '5.5.2'], ['AMSTAR 2', 'https://doi.org/10.1136/bmj.j4008'], ['McHugh 2012', 'https://doi.org/10.11613/BM.2012.031']],
  'data-sheet': [['Broman, Woo 2018', 'https://doi.org/10.1080/00031305.2017.1375989']], 'which-test': [['Nayak, Hazra 2011', 'https://doi.org/10.4103/0301-4738.77005']], describing: [['CONSORT 2025', 'https://doi.org/10.1136/bmj-2024-081123'], ['Altman, Bland 1995', 'https://doi.org/10.1136/bmj.310.6975.298']],
  'sample-size': [['Noordzij 2010', 'https://doi.org/10.1093/ndt/gfp732']], 'one-group': [['Gardner, Altman 1986', 'https://doi.org/10.1136/bmj.292.6522.746']], 'two-means': [['Gardner, Altman 1986', 'https://doi.org/10.1136/bmj.292.6522.746'], ['Delacre 2017', 'https://doi.org/10.5334/irsp.82']],
  'two-ranks': [['Hart 2001', 'https://doi.org/10.1136/bmj.323.7309.391']], 'three-groups': [['Bland, Altman 1995', 'https://doi.org/10.1136/bmj.310.6973.170']], percentages: [['Cochran 1954', 'https://doi.org/10.2307/3001616'], ['Campbell 2007', 'https://doi.org/10.1002/sim.2832']], 'before-after': [['Vickers, Altman 2001', 'https://doi.org/10.1136/bmj.323.7321.1123']],
  'yes-no-twice': [['McNemar 1947', 'https://doi.org/10.1007/BF02295996']], repeated: [['Greenhouse, Geisser 1959', 'https://doi.org/10.1007/BF02289823']], relation: [['Schober 2018', 'https://doi.org/10.1213/ANE.0000000000002864']], 'roc-curve': [['Altman, Bland 1994', 'https://doi.org/10.1136/bmj.309.6948.188']],
  linear: [['Schneider 2010', 'https://doi.org/10.3238/arztebl.2010.0776']], logistic: [['Peduzzi 1996', 'https://doi.org/10.1016/S0895-4356(96)00236-3'], ['Riley 2020', 'https://doi.org/10.1136/bmj.m441']], 'survival-curves': [['Bland, Altman 1998', 'https://doi.org/10.1136/bmj.317.7172.1572'], ['Bland, Altman 2004', 'https://doi.org/10.1136/bmj.328.7447.1073']],
  'cox-model': [['Bradburn 2003', 'https://doi.org/10.1038/sj.bjc.6601119'], ['Riley 2020', 'https://doi.org/10.1136/bmj.m441']], 'raters-answers': [['McHugh 2012', 'https://doi.org/10.11613/BM.2012.031']], 'raters-numbers': [['Koo, Li 2016', 'https://doi.org/10.1016/j.jcm.2016.02.012']], 'two-devices': [['Bland, Altman 1986', 'https://doi.org/10.1016/S0140-6736(86)90837-8'], ['Bland, Altman 1999', 'https://doi.org/10.1177/096228029900800204'], ['Bland, sample size', 'https://www-users.york.ac.uk/~mb55/meas/sizemeth.htm']],
  scale: [['Tavakol, Dennick 2011', 'https://doi.org/10.5116/ijme.4dfb.8dfd'], ['Dunn 2014', 'https://doi.org/10.1111/bjop.12046']],
};

export function initLearn({ $, t, esc, hero }) {
  const toc = $('learn-toc'), rail = $('learn-rail'), pill = $('learn-pill');
  if (!toc || !rail) return { relabel() {}, name: () => '' };
  const links = [...toc.querySelectorAll('a[data-to]')];
  const ids = links.map(a => a.dataset.to);
  const arts = ids.map(id => $(id)).filter(Boolean);
  const view = toc.closest('.view'), foot = document.querySelector('.foot');

  const name = id => links[ids.indexOf(id)]?.querySelector('.tt').textContent || '';
  const linkText = id => t('Learn: {note}', { note: name(id) });
  // The part of a note drawn here rather than written in the page: made once, filled in again for each language.
  function part(art, tag, cls, before) {
    let el = art.querySelector(`:scope > .${cls}`);
    if (!el) { el = document.createElement(tag); el.className = cls; el.setAttribute('data-no-i18n', ''); before ? before.before(el) : art.append(el); }
    return el;
  }
  // One picture, or two side by side with a title each. Its numbered lines and the small print are ordinary text.
  function picture(id, { title, svg, two, lines, foot }) {
    const art = $(id); if (!art) return;
    const el = part(art, 'figure', 'lf', art.querySelector(':scope > p:not(.eyebrow)'));
    el.setAttribute('aria-label', title ? t(title) : name(id));
    el.innerHTML = `<div class="lf-d" dir="ltr">${two ? two.map(([x, d]) => `<div><p dir="auto">${esc(t(x))}</p>${d}</div>`).join('') : svg}</div><div class="lf-t"><ol>${lines.map(x => `<li>${esc(t(x).replace(/ ([=<]) (?=\d)/g, '\u00a0$1\u00a0'))}</li>`).join('')}</ol><p>${esc(t(foot))}</p></div>`;
  }
  function extras(art) {
    const id = art.id, src = SOURCES[id] || [];
    const [kind, to, page] = TRY[id] || [], link = (at, words) => `<a class="btn" href="#${at}">${esc(words)}</a>`;
    if (kind) part(art, 'p', 'try').innerHTML = `${kind === 'page' ? link(to, t('Open {page}', { page: t(page) })) : kind === 'stats' ? Object.entries(to).map(([k, test]) => link(`stats/${k}`, t('Try it: {test}', { test: t(test) }))).join(' ')
      : `<button class="btn" type="button" data-try="${id}">${esc(t(kind === 'convert' ? 'Try it in the calculator' : 'Try it with published data'))}</button>`}${TOUR[id] ? ` <button class="linkish" type="button" data-tour="${TOUR[id]}">${esc(t('Take the tour'))}</button>` : ''}`;
    if (src.length) part(art, 'p', 'src').innerHTML = `<b>${esc(t('Sources'))}</b> ${src.map(([a, b]) => b.startsWith('http') ? `<a href="${b}" target="_blank" rel="noopener"><bdi>${esc(a)}</bdi></a>` : `<a href="${HB}${a}" target="_blank" rel="noopener">${esc(t('Cochrane Handbook, {x}', { x: b }))}</a>`).join(' ')}`;
  }

  // Text that depends on the language: run once now and again after every language change.
  function relabel() {
    links.forEach((a, i) => {
      const art = arts[i]; if (!art) return;
      const group = a.closest('.tg').querySelector('.tg-h').textContent;
      let eb = art.querySelector(':scope > .eyebrow');
      if (!eb) { eb = document.createElement('p'); eb.className = 'eyebrow'; eb.setAttribute('data-no-i18n', ''); art.prepend(eb); }
      eb.innerHTML = `<span class="tn">${a.querySelector('.tn').textContent}</span><span>${esc(group)}</span>`;
      extras(art);
      let nx = art.querySelector(':scope > .next');
      if (!nx) { nx = document.createElement('a'); nx.className = 'next'; nx.setAttribute('data-no-i18n', ''); art.append(nx); }
      const next = links[i + 1];
      nx.dataset.to = next ? next.dataset.to : 'learn-toc'; nx.href = next ? `#learn/${next.dataset.to}` : '#learn';
      nx.innerHTML = next
        ? `<span class="nx-k">${esc(t('Next'))}</span><span class="nx-t"><span class="tn">${next.querySelector('.tn').textContent}</span> ${esc(next.querySelector('.tt').textContent)}</span>`
        : `<span class="nx-t">${esc(t('Back to the contents'))}</span>`;
    });
    const words = x => esc(t(x));
    for (const [id, p] of Object.entries({ ...drawPictures(hero, words), ...drawStatsPictures(words) })) picture(id, p);
    document.querySelectorAll('a[data-note]').forEach(a => { a.textContent = linkText(a.dataset.note); });
  }

  // Which note you are reading: the last one whose top has passed a line a third of the way down.
  let ticking = false;
  function spy() {
    ticking = false;
    if (!view || view.hidden) return;
    const line = innerHeight * 0.33;
    let cur = -1;
    arts.forEach((art, i) => { if (art.getBoundingClientRect().top <= line) cur = i; });
    const tocBottom = toc.getBoundingClientRect().bottom;
    const past = tocBottom < 0;
    rail.classList.toggle('on', past);
    // The side index is fixed to the window, so it ends where the footer begins.
    if (foot) rail.style.setProperty('--end', `${Math.round(foot.getBoundingClientRect().top)}px`);
    pill?.classList.toggle('on', past);
    rail.querySelectorAll('a').forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (pill && cur >= 0) $('learn-pill-n').textContent = links[cur].querySelector('.tn').textContent;
    // Progress through the notes, for the line beside the side index.
    const first = arts[0].getBoundingClientRect().top + scrollY, last = arts[arts.length - 1];
    const end = last.getBoundingClientRect().bottom + scrollY - innerHeight;
    const p = Math.min(1, Math.max(0, (scrollY - first + line) / Math.max(1, end - first + line)));
    rail.style.setProperty('--p', p.toFixed(4));
    // Keep the current entry visible when the side index scrolls.
    const on = rail.querySelector('[aria-current]');
    if (on && past) { const r = on.getBoundingClientRect(), R = rail.getBoundingClientRect(); if (r.top < R.top) rail.scrollTop += r.top - R.top - 8; else if (r.bottom > R.bottom) rail.scrollTop += r.bottom - R.bottom + 8; }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('hashchange', () => setTimeout(spy, 50));

  relabel(); spy();
  return { relabel: () => { relabel(); spy(); }, name: linkText };
}
