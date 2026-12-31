// Pooled: the Learn page. Its contents stand in index.html; the notes, their pictures and their sources are fetched when
// Learn is opened. #learn is the contents with a search, #learn/funnel one note, #learn/all every note on one page.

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
// "Start here": notes to read one after the other.
export const PATHS = [
  ['Your first meta-analysis', 'meta', 'reading models het measures wording'],
  ['Diagnostic accuracy and networks', 'meta', 'accuracy nomogram nma net-ranking'],
  ['Everyday clinical statistics', 'stats', 'data-sheet which-test describing two-means percentages logistic'],
];
const TRACKS = [['', 'All notes'], ['meta', 'Meta-analysis'], ['stats', 'General statistics']];

// ---- search
// One spelling for every way to write a word: I² is i2, İstatistik and istatistik are one, and so are إحصاء and احصاء.
export const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0640\u2066-\u2069'’`]/g, '').toLowerCase().replace(/[\u0300-\u036f]/g, '')
  .replace(/ı/g, 'i').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/τ/g, 'tau').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const SMALL = new Set(fold('a an the of in on to and for is are do how what which with my i ve ile bir için nasıl في من على عن ما هل كيف').split(' '));
// A search word fits where a word begins with it. One or two letters (OR, HR, r) have to be the whole word. Arabic joins "the" and "and" to the front of a word, so there it may stand anywhere.
const fits = (text, w) => text.includes(w.length < 3 ? ` ${w} ` : /[\u0600-\u06ff]/.test(w) ? w : ` ${w}`);
export const wordsOf = q => { const all = fold(q).split(' ').filter(Boolean), told = all.filter(w => !SMALL.has(w)); return (told.length ? told : all).map(w => w.replace(/(?<=[a-z]{3}[^s])s$/, '')); };   // plots finds plot, and Cohen’s finds Cohen
// The notes that hold every word, best first: in the title, then as another name, then in the text.
export function search(q, notes) {
  const words = wordsOf(q), whole = ` ${fold(q)} `; if (!words.length) return [];
  return notes.map((n, i) => {
    let score = n.names.some(x => ` ${x} ` === whole) ? 30 : 0; if (words.length > 1 && n.title.includes(whole.trimEnd())) score += 20;
    for (const w of words) {
      const s = (fits(n.title, w) ? 10 : 0) + (n.names.some(x => fits(` ${x} `, w)) ? 6 : 0) + (fits(n.line, w) ? 3 : 0) + ((w.length > 2 || words.length > 1) && fits(n.body, w) ? 1 : 0);
      if (!s) return null; score += s;
    }
    return { ...n, i, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.i - b.i);
}

// The inside of a picture. tools/guides/build-learn.mjs draws it too, for the pages search engines find.
export const pictureOf = ({ svg, two, lines, foot }, t, esc) => `<div class="lf-d" dir="ltr">${two ? two.map(([x, d]) => `<div><p dir="auto">${esc(t(x))}</p>${d}</div>`).join('') : svg}</div><div class="lf-t"><ol>${lines.map(x => `<li>${esc(t(x).replace(/ ([=<]) (?=\d)/g, '\u00a0$1\u00a0'))}</li>`).join('')}</ol><p>${esc(t(foot))}</p></div>`;

export function initLearn({ $, t, esc, hero, translate }) {
  const toc = $('learn-toc'), rail = $('learn-rail'), pill = $('learn-pill'), box = $('learn-notes'), q = $('learn-q'), found = $('learn-found'), wait = $('learn-wait');
  const links = [...toc.querySelectorAll('a[data-to]')], ids = links.map(a => a.dataset.to), groups = [...toc.querySelectorAll('.tg')];
  const view = toc.closest('.view'), foot = document.querySelector('.foot');
  let arts = [], more = null, draw = null, track = '', index = [], now = '';   // now: the note, 'all', or '' for the contents

  const at = id => links[ids.indexOf(id)], has = id => ids.includes(id);
  const name = id => at(id)?.querySelector('.tt').textContent || '', num = id => at(id).querySelector('.tn').textContent;
  const linkText = id => t('Learn: {note}', { note: name(id) });
  const row = (id, inner) => `<a href="#learn/${id}" data-to="${id}"><span class="tn">${num(id)}</span>${inner}</a>`;

  let loading = null;
  const load = () => loading ||= Promise.all([
    fetch(new URL('./learn-articles.html', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
    import('./learn-more.js'), import('./learn-pictures.js'), import('./learn-stats.js'),
  ]).then(([html, m, a, b]) => {
    box.innerHTML = html; translate(box);
    more = m; draw = words => ({ ...a.drawPictures(hero, words), ...b.drawStatsPictures(words) }); arts = ids.map(id => $(id));
    relabel(); arrange();
  }).catch(e => { loading = null; throw e; });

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
    el.innerHTML = pictureOf({ svg, two, lines, foot }, t, esc);
  }
  function extras(art) {
    const id = art.id, src = more.SOURCES[id] || [];
    const [kind, to, page] = TRY[id] || [], link = (at, words) => `<a class="btn" href="#${at}">${esc(words)}</a>`;
    if (kind) part(art, 'p', 'try').innerHTML = `${kind === 'page' ? link(to, t('Open {page}', { page: t(page) })) : kind === 'stats' ? Object.entries(to).map(([k, test]) => link(`stats/${k}`, t('Try it: {test}', { test: t(test) }))).join(' ')
      : `<button class="btn" type="button" data-try="${id}">${esc(t(kind === 'convert' ? 'Try it in the calculator' : 'Try it with published data'))}</button>`}${more.TOUR[id] ? ` <button class="linkish" type="button" data-tour="${more.TOUR[id]}">${esc(t('Take the tour'))}</button>` : ''}`;
    if (src.length) part(art, 'p', 'src').innerHTML = `<b>${esc(t('Sources'))}</b> ${src.map(([a, b]) => b.startsWith('http') ? `<a href="${b}" target="_blank" rel="noopener"><bdi>${esc(a)}</bdi></a>` : `<a href="${more.HB}${a}" target="_blank" rel="noopener">${esc(t('Cochrane Handbook, {x}', { x: b }))}</a>`).join(' ')}`;
    part(art, 'p', 'rel').innerHTML = `<b>${esc(t('Related notes'))}</b> ${more.RELATED[id].split(' ').map(x => `<a href="#learn/${x}">${esc(name(x))}</a>`).join(' ')}`;
    const i = ids.indexOf(id), step = (to, cls, word) => to ? `<a class="next ${cls}" href="#learn/${to}"><span class="nx-k">${esc(t(word))}</span><span class="nx-t"><span class="tn">${num(to)}</span> ${esc(name(to))}</span></a>` : '';
    part(art, 'nav', 'turn').innerHTML = step(ids[i - 1], 'back', 'Previous') + step(ids[i + 1], '', 'Next');
    art.querySelector('.turn').setAttribute('aria-label', t('Previous and next note'));
  }

  // Text that depends on the language: run at the start, when the notes arrive, and after every language change.
  function relabel() {
    const n = ids.length;
    $('learn-back').textContent = t('All {n} notes', { n }); pill.querySelector('.pl-of').textContent = `/ ${n}`;
    rail.setAttribute('aria-label', t('Contents'));
    rail.innerHTML = `<p class="rail-h">${esc(t('Contents'))}</p>${groups.map(g => `<details><summary>${esc(g.querySelector('.tg-h').textContent)}</summary><ol>${[...g.querySelectorAll('a')].map(a => `<li>${row(a.dataset.to, `<span class="rt">${esc(name(a.dataset.to))}</span>`)}</li>`).join('')}</ol></details>`).join('')}`;
    $('learn-paths').innerHTML = `<h2 class="tg-h">${esc(t('Start here'))}</h2>${PATHS.map(([title, of, list]) => `<details data-track="${of}"${matchMedia('(min-width:721px)').matches ? ' open' : ''}><summary><b>${esc(t(title))}</b> <span>${esc(t('{n} notes', { n: list.split(' ').length }))}</span></summary><ol>${list.split(' ').map(id => `<li><a href="#learn/${id}">${esc(name(id))}</a></li>`).join('')}</ol></details>`).join('')}`;
    document.querySelectorAll('a[data-note]').forEach(a => { a.textContent = linkText(a.dataset.note); });
    arts.forEach(art => {
      const a = at(art.id); part(art, 'p', 'eyebrow', art.firstElementChild).innerHTML = `<span class="tn">${num(art.id)}</span><span>${esc(a.closest('.tg').querySelector('.tg-h').textContent)}</span>`;
      extras(art);
    });
    if (draw) for (const [id, p] of Object.entries(draw(x => esc(t(x))))) picture(id, p);
    index = ids.map((id, i) => ({
      id, track: at(id).closest('.tg').dataset.track, title: ` ${fold(name(id))} ${arts[i] ? fold(arts[i].querySelector('h2').textContent) : ''} `, line: ` ${fold(at(id).querySelector('.td').textContent)} `,
      names: (more?.ALIASES[id] || '').split('|').map(fold), text: arts[i] ? [...arts[i].querySelectorAll(':scope > p:not([data-no-i18n]), .lf-t li')].map(p => p.textContent) : [],
    })).map(n => ({ ...n, body: ` ${fold(n.text.join(' '))} ` }));
    find();
  }

  // ---- the contents: search and tracks
  const mark = (text, words) => esc(text).replace(/&\w+;|[\p{L}\p{N}\p{M}’]+/gu, w => words.some(x => fits(` ${fold(w)} `, x)) ? `<mark>${w}</mark>` : w);
  // The line under a found note: the part of its text around the first word that fits, else its own line in the contents.
  function snippet(n, words) {
    const line = at(n.id).querySelector('.td').textContent; if (words.every(w => fits(n.line, w))) return mark(line, words);
    const p = n.text.find(x => words.every(w => fits(` ${fold(x)} `, w))) || n.text.find(x => words.some(w => w.length > 2 && fits(` ${fold(x)} `, w))); if (!p) return mark(line, words);
    const all = p.split(/\s+/), i = Math.max(0, all.findIndex(x => words.some(w => fits(` ${fold(x)} `, w)))), a = Math.max(0, i - 6), b = a + 18;
    return `${a ? '… ' : ''}${mark(all.slice(a, b).join(' '), words)}${b < all.length ? ' …' : ''}`;
  }
  function find() {
    const text = q.value.trim(), hits = text ? search(text, index) : index, words = wordsOf(text), shown = hits.filter(n => !track || n.track === track);
    $('learn-tracks').setAttribute('aria-label', t('Which notes to show'));
    $('learn-tracks').innerHTML = TRACKS.map(([k, label]) => `<button type="button" data-k="${k}" aria-pressed="${k === track}">${esc(t(label))} <span class="tn">${hits.filter(n => !k || n.track === k).length}</span></button>`).join('');
    view.querySelectorAll('.tg, #learn-paths details').forEach(x => { x.hidden = !!track && x.dataset.track !== track; });
    toc.hidden = $('learn-paths').hidden = !!text; found.hidden = !text;
    $('learn-n').textContent = !text ? '' : shown.length ? t(shown.length === 1 ? '1 note found' : '{n} notes found', { n: shown.length }) : t('No note has “{q}”. Try fewer words, or an English name such as ANOVA.', { q: text });
    found.innerHTML = text ? shown.map(n => `<li>${row(n.id, `<span class="tx"><span class="tt">${mark(name(n.id), words)}</span><span class="td">${snippet(n, words)}</span></span><span class="lt-k">${esc(t(TRACKS.find(x => x[0] === n.track)[1]))}</span>`)}</li>`).join('') : '';
  }
  q.addEventListener('input', () => { const y = q.closest('.lq'), top = y.parentElement.offsetTop + y.previousElementSibling.offsetTop; find(); if (scrollY > top) scrollTo({ top }); });
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; find(); }
    if (e.key === 'Enter' && !e.isComposing) { const a = found.querySelector('a'); if (a) location.hash = a.hash; }
  });
  $('learn-tracks').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; track = b.dataset.k; find(); $('learn-tracks').querySelector('[aria-pressed=true]').focus(); });
  addEventListener('keydown', e => {   // on an Arabic keyboard the / key gives ظ
    if (!['/', 'ظ'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || view.hidden || now || e.target.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); q.focus(); q.select();
  });
  $('learn-print').addEventListener('click', () => print());

  // ---- one note, every note, or the contents
  function arrange() {
    view.dataset.at = now === 'all' ? 'all' : now ? 'note' : 'hub';
    arts.forEach(a => { a.hidden = now !== 'all' && a.id !== now; const h = a.querySelector('h2'); if (a.id === now) h.setAttribute('aria-level', 1); else h.removeAttribute('aria-level'); });
    spy();
  }
  // Called with the address by route() in app.js. Answers when the notes are there: at once, or after they were fetched.
  function show(id) {
    const from = now; now = id === 'all' || has(id) ? id : ''; arrange();
    if (arts.length) { if (has(now) && from && from !== now) { const h = $(now).querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); } return null; }   // a screen reader goes on at the new note
    wait.textContent = now ? t('Opening…') : '';
    return load().then(() => { wait.textContent = ''; }, () => {
      wait.innerHTML = now ? `${esc(t('The notes could not be loaded. Check your connection.'))} <button class="linkish" type="button">${esc(t('Try again'))}</button>` : '';
      wait.querySelector('button')?.addEventListener('click', () => dispatchEvent(new Event('hashchange')));
    });
  }
  // On the page with every note, a link to a note goes down to it instead of opening it alone.
  function go(id) {
    if (now !== 'all') return false;
    $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return true;
  }

  // Which note you are reading: the open one, or on the page with every note the last whose top has passed a line a third of the way down.
  let ticking = false, group = null;
  function spy() {
    ticking = false;
    if (view.hidden) return;
    let cur = ids.indexOf(now), on = cur >= 0;
    if (now === 'all') { arts.forEach((art, i) => { if (art.getBoundingClientRect().top <= innerHeight * 0.33) cur = i; }); on = toc.getBoundingClientRect().bottom < 0; }
    rail.classList.toggle('on', on); pill.classList.toggle('on', on && scrollY > 200);
    // The side index is fixed to the window, so it ends where the footer begins.
    if (foot) rail.style.setProperty('--end', `${Math.round(foot.getBoundingClientRect().top)}px`);
    if (cur < 0) return;
    rail.querySelectorAll('a').forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    $('learn-pill-n').textContent = num(ids[cur]);
    const here = rail.querySelector('[aria-current]'), of = here.closest('details');
    if (of !== group) { group = of; rail.querySelectorAll('details').forEach(d => { d.open = d === of; }); }   // only its own part is open, until you open another
    if (on && of.open) { const r = here.getBoundingClientRect(), R = rail.getBoundingClientRect(); if (r.top < R.top) rail.scrollTop += r.top - R.top - 8; else if (r.bottom > R.bottom) rail.scrollTop += r.bottom - R.bottom + 8; }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  relabel();
  return { relabel: () => { relabel(); spy(); }, name: linkText, title: id => $(id)?.querySelector?.('h2')?.textContent || name(id), has, show, go };
}
