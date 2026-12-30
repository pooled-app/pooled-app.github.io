// Pooled: the "More analyses" tab for two-group and one-group data. Each analysis runs in R
// on the model the page has just fitted (m, dat), and every number comes from meta,
// metafor (meta-regression) or RTSA (trial sequential analysis).
import { subgroupText, metaregText, metaregManyText, metaregTerms, trimfillText, cumulativeText, settledAt, tsaText, baujatTop, baujatText, galbraithText, labbeText } from './article.js';
import { paidMark } from './plan.js';
import { ONE_GROUP, moderators, influenceCode, metaregCode, bubbleCode, trimfillCode, trimfillFunnelCode, cumCode, cumForestCode, tsaCode, tsaPlotCode, tsaMC, tsaAvailable, cumSort, baujatCode, galbraithCode, labbeCode, pooledBy, tsaOf } from './scenarios.js';

export function initMore(h) {
  const { $, t, esc, fmt, fmtP, pText, ltr, smName } = h;
  const plots = {};
  let tsaOn = false;   // once you run a TSA, it reruns with the results
  // One analysis at a time: the cards at the top pick it, and only that one is shown and run in R.
  const KINDS = [
    ['sub', 'Subgroup analysis', 'Does the effect differ between groups of studies?'],
    ['reg', 'Meta-regression', 'Does a study-level number explain the differences?'],
    ['tf', 'Trim-and-fill', 'What if small studies are missing?'],
    ['cum', 'Cumulative meta-analysis', 'How did the evidence build up, study by study?'],
    ['tsa', 'Trial sequential analysis', 'Is there enough evidence to be conclusive?'],
    ['bau', 'Baujat plot', 'Which studies cause the differences?'],
    ['gal', 'Galbraith plot', 'Which studies lie outside what chance explains?'],
    ['lab', 'L’Abbé plot', 'Does the effect change with the event rate?'],
  ];
  const NOTE = { sub: 'subgroups', reg: 'metareg', tf: 'trimfill', cum: 'cumulative', tsa: 'tsa', bau: 'baujat', gal: 'galbraith', lab: 'labbe' };   // its note on the Learn page
  let pick = null;
  try { const p = localStorage.getItem('pooled.more'); if (KINDS.some(([k]) => k === p)) pick = p; } catch { /* storage unavailable */ }

  const dl = key => `<div class="tools dl" data-plot="${key}">${['PNG', 'SVG', 'PDF'].map(f => `<button class="btn sm" type="button" data-fmt="${f.toLowerCase()}"${f !== 'PNG' ? paidMark('files') : ''}>${f}</button>`).join('')}</div>`;
  const need = k => (k === 'tsa' ? 'tsa' : 'advanced'), closed = () => (pick ? h.locked(need(pick)) : '');   // why the chosen one cannot run on your own table without a plan, or ''
  const sec = (id, title, body) => `<section class="more-sec" id="more-${id}" aria-labelledby="more-${id}-h"><h3 id="more-${id}-h">${esc(t(title))}</h3>${body}<div id="more-text"></div>${NOTE[id] ? h.note(NOTE[id]) : ''}</section>`;
  // The plot, with its settings beside it. The panel belongs to app.js, which owns the plot settings.
  const plate = key => `<div class="plot-bench"><div class="plot-col"><div class="plot-bar"><span class="plot-meta"></span><button class="btn sm" type="button" id="b-more-custom" aria-controls="more-custom">${esc(t('Customise'))}</button></div>
      <figure class="plate result-plate"><div class="plot-host" id="more-${key}-host"><p class="ph">${esc(t('Drawing…'))}</p></div></figure>${dl(key)}</div>
      <aside class="custom" id="more-custom" aria-label="${esc(t('Plot settings'))}"></aside></div>`;
  const say = text => { const e = $('more-text'); if (e) e.innerHTML = h.article(text); };   // its interpretation, to copy; empty until there is a result
  function panel() {
    const box = $('more-custom'); if (!box) return;
    box.innerHTML = h.custom(pick);
    box.closest('.plot-bench').classList.toggle('closed', !h.customOpen());
    $('b-more-custom').setAttribute('aria-expanded', String(h.customOpen()));
  }

  function frame() {
    const f = h.fit(), m = h.ran(), scn = h.scn();
    const tsaOk = tsaAvailable(scn, m.sm);
    const T = tsaOf(m);
    const ratio = ['RR', 'OR'].includes(m.sm);
    const mcPh = ratio ? '0.8' : '5';
    const cards = KINDS.map(([k, title, d]) => `<button type="button" class="mp" data-pick="${k}" aria-pressed="${pick === k}"${paidMark(need(k))}>${h.glyphs[k] || ''}<span class="mp-t">${esc(t(title))}</span><span class="mp-d">${esc(t(d))}</span></button>`);
    // The test is part of the Funnel plot tab. People look for it here too, so this card opens it there.
    cards.splice(3, 0, `<button type="button" class="mp" data-act="funnel">${h.glyphs.egg}<span class="mp-t">${esc(t('Egger’s test'))}</span><span class="mp-d">${esc(t('Is the funnel plot lopsided? Opens the Funnel plot tab.'))}</span></button>`);
    const S = {
      sub: () => sec('sub', 'Subgroup analysis', m.use_sub ? `<div id="more-sub-body"></div>` :
        `<p>${t('Compares the pooled effect between groups of studies, such as trial design or region, and tests whether the difference is more than chance.')}</p><button class="btn" type="button" data-act="add-sub">${esc(t('Add a subgroup column'))}</button>`),
      reg: () => sec('reg', 'Meta-regression', `${moderators(m).length ? '' : `<p>${t('Tests whether a study-level number, such as publication year or mean age, explains differences between the studies’ effects.')}</p>`}
        <div class="fields">${m.use_sub ? `<label class="chk wide"><input type="checkbox" id="reg-sub"${m.reg_sub ? ' checked' : ''}> ${esc(t('Include the subgroups ({name})', { name: covNames(m).subgroup }))}</label>` : ''}</div>
        ${m.use_cov ? `<p><button class="btn sm" type="button" data-act="add-cov2">${esc(t(m.use_cov2 ? 'Remove the second covariate' : 'Add a second covariate'))}</button></p>` : `<button class="btn" type="button" data-act="add-cov">${esc(t('Add a covariate column'))}</button>`}
        ${moderators(m).length ? `<div id="more-reg-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${m.use_cov ? plate('bubble') : ''}` : ''}`),
      tf: () => sec('tf', 'Trim-and-fill', `<div id="more-tf-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${plate('tf')}`),
      cum: () => sec('cum', 'Cumulative meta-analysis', `<div id="more-cum-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${plate('cum')}`),
      tsa: () => sec('tsa', 'Trial sequential analysis', tsaOk ? `
        <p>${t('Asks whether the meta-analysis has enough participants to be conclusive, allowing for repeated testing as trials accumulate. It needs the smallest effect worth detecting.')}</p>
        <div class="fields tsa-f">
          <label class="f"><span>${esc(t('Smallest effect worth detecting ({sm})', { sm: m.sm }))}</span><input id="tsa-mc" type="text" inputmode="decimal" autocomplete="off" value="${esc(T.mc)}" placeholder="${mcPh}"></label>
          <label class="f"><span>${esc(t('Type I error (alpha)'))}</span><select id="tsa-alpha">${[[0.05, '5%'], [0.01, '1%']].map(([v, l]) => `<option value="${v}"${+T.alpha === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f"><span>${esc(t('Power'))}</span><select id="tsa-power">${[[0.8, '80%'], [0.9, '90%']].map(([v, l]) => `<option value="${v}"${+T.power === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f"><span>${esc(t('Heterogeneity correction'))}</span><select id="tsa-adj">${[['D2', 'D² (diversity)'], ['I2', 'I²'], ['tau2', 'τ²']].map(([v, l]) => `<option value="${v}"${T.adj === v ? ' selected' : ''}>${esc(t(l))}</option>`).join('')}</select></label>
          <label class="f"><span>${esc(t('Futility boundaries'))}</span><select id="tsa-fut">${[['non-binding', 'Non-binding'], ['binding', 'Binding'], ['none', 'None']].map(([v, l]) => `<option value="${v}"${T.futility === v ? ' selected' : ''}>${esc(t(l))}</option>`).join('')}</select></label>
          ${ratio ? `<label class="f"><span>${esc(t('Control group event rate (%)'))}</span><input id="tsa-pc" type="text" inputmode="decimal" autocomplete="off" value="${esc(T.pc)}" placeholder="${esc(t('from the studies'))}"></label>` : ''}
        </div>
        <p class="hint">${esc(ratio ? t('For example 0.8 for a 20% relative reduction. Leave empty to use {d}.', { d: mcPh }) : t('Required: the smallest difference that matters to patients, in the units of the outcome.'))} ${esc(t('Futility boundaries show when an effect that large has become unlikely. Non-binding ones only inform; binding ones assume the trials would have stopped there.'))}</p>
        <button class="btn primary" type="button" data-act="tsa">${esc(t(tsaOn ? 'Run again' : 'Run trial sequential analysis'))}</button>
        <div id="more-tsa-body"></div><div id="more-tsa-plot" hidden>${plate('tsa')}</div>` :
        `<p>${t('Trial sequential analysis needs two-group data with a risk ratio, odds ratio or mean difference.')}${m.sm === 'RD' ? ` ${t('For a risk difference, choose the risk ratio as the effect measure and run it with that.')}` : ''}</p>`),
      bau: () => sec('bau', 'Baujat plot', `<div id="more-bau-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${plate('bau')}<div id="more-bau-inf"></div>`),
      gal: () => sec('gal', 'Galbraith plot', `<div id="more-gal-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${plate('gal')}`),
      lab: () => sec('lab', 'L’Abbé plot', scn === 'binary' ? `<div id="more-lab-body"><p class="ph">${esc(t('Running in R…'))}</p></div>${plate('lab')}` :
        `<p>${t('The L’Abbé plot compares the event rates of two groups, so it needs two-group data with events.')}</p>`),
    };
    $('more').innerHTML = `
      <p class="readout">${t('Choose an analysis. It runs in R on the same studies and model.')}</p>
      <div class="more-pick" role="group" aria-label="${esc(t('More analyses'))}">${cards.join('')}</div>
      ${closed() ? sec(pick, KINDS.find(([k]) => k === pick)[1], `<p>${esc(closed())}</p>`) : pick ? S[pick]() : `<p class="ph more-none">${esc(t('Pick one of the analyses above to see it here.'))}</p>`}`;
    panel();
    void f;
  }

  async function draw(key, call, w, hgt, label, forest = false) {
    const host = $(`more-${key}-host`); if (!host) return;
    const r = forest ? await h.forestSVG(call) : await h.plotSVG(call, w, hgt);
    if (!r.ok) { host.innerHTML = `<p class="ph">${esc(t('R could not draw the plot: {error}', { error: r.error }))}</p>`; plots[key] = null; return; }
    plots[key] = { svg: h.mountSVG(host, r.value, r.size, label), size: r.size, call };
  }

  const drawBubble = () => draw('bubble', bubbleCode(h.cfg()), 7, 5.6, t('Bubble plot'));
  const drawFilled = () => draw('tf', trimfillFunnelCode(h.cfg()), 7, 5.6, t('Funnel plot with filled studies'));
  const drawTsa = () => draw('tsa', tsaPlotCode(h.cfg()), 9, 5.5, t('Trial sequential analysis plot'));
  const drawBaujat = () => draw('bau', baujatCode(h.cfg()), 6.4, 6.4, t('Baujat plot'));
  const drawGalbraith = () => draw('gal', galbraithCode(h.cfg()), 7, 5.6, t('Galbraith plot'));
  const drawLabbe = () => draw('lab', labbeCode(h.cfg()), 6.4, 6.4, t('L’Abbé plot'));
  // A setting of the plot has changed: draw it again and leave the rest of the tab, and the slider in your hand, alone.
  async function restyle() {
    if (!h.fit() || h.fit().net || h.fit().preview) return;
    if (pick === 'cum') await cumulative();   // the order of the studies is one of its settings
    else if (pick === 'reg' && plots.bubble) await drawBubble();
    else if (pick === 'tf' && plots.tf) await drawFilled();
    else if (pick === 'tsa' && plots.tsa) await drawTsa();
    else if (pick === 'bau' && plots.bau) await drawBaujat();
    else if (pick === 'gal' && plots.gal) await drawGalbraith();
    else if (pick === 'lab' && plots.lab) await drawLabbe();
  }

  // ---- each analysis
  function subgroup() {
    const f = h.fit(), box = $('more-sub-body'); if (!box) return;
    if (!f.subgroup) { box.innerHTML = `<p>${esc(t('Run the analysis to see the subgroups.'))}</p>`; return; }
    const G = f.subgroup;
    box.innerHTML = `<p class="readout">${t('<b>Test for subgroup differences:</b> Q = {q}, df = {df}, {p}.', { q: fmt(G.Q_b, 2), df: G.df_b, p: pText(G.p_b) })} ${t(G.p_b < 0.05 ? 'The pooled effect differs between subgroups more than chance would explain.' : 'No clear evidence that the effect differs between subgroups.')}</p>
      <p>${t('Each subgroup’s pooled estimate is in Summary, and the forest plot shows the studies grouped by subgroup. You can customise it there.')} <button class="linkish" type="button" data-act="forest">${esc(t('Open the forest plot'))}</button></p>`;
    say(subgroupText(G, h.ran().labels.sub || '', h.words()));
  }

  // The covariates by name, as the table heads them.
  const covNames = m => ({ cov: m.labels.cov || t('the covariate'), cov2: m.labels.cov2 || t('the second covariate'), subgroup: m.labels.sub || t('the subgroup') });
  async function metareg() {
    const m = h.ran(), box = $('more-reg-body'); if (!box) return; say('');
    const r = await h.runR(`${metaregCode(m)}\nmr <<- mr\npooled_metareg(mr, m)`);
    if (!box.isConnected) return;
    if (!r.ok) { box.innerHTML = `<p class="err-box">${esc(t('R could not run the meta-regression: {error}', { error: r.error }))}</p>`; return; }
    const R = r.value, N = covNames(m), T = metaregTerms(R, N), one = T.length === 1 && !T[0].level;
    const rel = R.log_scale, scale = { ZCOR: 'Fisher’s z', IRS: 'square root', PLOGIT: 'logit', PAS: 'arcsine', PFT: 'Freeman-Tukey' }[m.sm];   // pooled on a scale of its own, that has no units to speak of
    const out = x => fmt(rel ? Math.exp(x) : x, 3), measure = esc(smName(m.sm).toLocaleLowerCase());
    const eff = T.map(x => t(x.level ? (scale ? 'Compared with {ref}, {level} changes the {measure} by <b>{x}</b> (95% CI {lo} to {hi}) on the {scale} scale, {p}.' : rel ? 'Compared with {ref}, {level} multiplies the {measure} by <b>{x}</b> (95% CI {lo} to {hi}), {p}.' : 'Compared with {ref}, {level} changes the {measure} by <b>{x}</b> (95% CI {lo} to {hi}), {p}.')
      : scale ? 'Each 1-unit increase in {cov} changes the {measure} by <b>{x}</b> (95% CI {lo} to {hi}) on the {scale} scale, {p}.' : rel ? 'Each 1-unit increase in {cov} multiplies the {measure} by <b>{x}</b> (95% CI {lo} to {hi}), {p}.' : 'Each 1-unit increase in {cov} changes the {measure} by <b>{x}</b> (95% CI {lo} to {hi}), {p}.',
    { cov: esc(x.name), level: esc(x.level), ref: esc(R.ref || ''), measure, scale: scale && t(scale), x: out(x.est), lo: out(x.lower), hi: out(x.upper), p: pText(x.p) }));
    const H = [t('Term'), t('Estimate'), t('SE'), t('95% CI'), 'p'].map(esc), label = Object.fromEntries(T.map(x => [x.term, x.level ? t('{level} (compared with {ref})', { level: x.level, ref: R.ref }) : x.name]));
    const rows = R.term.map((term, j) => `<tr><td data-l="${H[0]}">${ltr(esc(term === 'intrcpt' ? t('Intercept') : label[term]))}</td><td data-l="${H[1]}">${ltr(fmt(R.est[j], 4))}</td><td data-l="${H[2]}">${ltr(fmt(R.se[j], 4))}</td><td data-l="${H[3]}">${ltr(`[${fmt(R.lower[j], 4)}; ${fmt(R.upper[j], 4)}]`)}</td><td data-l="${H[4]}">${ltr(fmtP(R.p[j]))}</td></tr>`).join('');
    const n = new Set(T.map(x => x.name)).size, several = n > 1, F = R.test === 't';
    box.innerHTML = `${T.length > 1 ? `${several ? `<p>${esc(t('All of these are in one model, so each result allows for the others.'))}</p>` : ''}<ul class="readout">${eff.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<p class="readout">${T.length > 1 ? '' : eff[0]} ${R.R2 != null ? t(T.length > 1 ? 'Together they explain about {r2}% of the between-study variance (R²); τ² left over is {tau2}.' : 'The covariate explains about {r2}% of the between-study variance (R²); τ² left over is {tau2}.', { r2: fmt(R.R2, 0), tau2: fmt(R.tau2, 4) }) : ''} ${R.k < 10 * n ? t(!several ? 'With {k} studies, meta-regression has little power; the Cochrane Handbook suggests at least 10 per covariate.' : 'With {k} studies for {n} covariates, meta-regression has little power; the Cochrane Handbook suggests at least 10 studies for each.', { k: R.k, n }) : ''}</p>
      ${R.dropped?.length ? `<p class="err-box">${esc(t('R left out a term because the other terms already say the same: {terms}. Remove one of the covariates.', { terms: R.dropped.map(x => N[x] || x.replace(/^subgroup/, '')).join(', ') }))}</p>` : ''}
      <div class="scroll"><table class="data stack"><thead><tr>${H.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="plot-meta">${esc(t(rel ? 'Coefficients are on the log scale.' : scale ? 'Coefficients are on the scale the studies are pooled on, not in the units of the effect measure.' : 'Coefficients are in the units of the effect measure.'))} ${esc(t(one ? 'Test of the covariate: {test} = {v}, {p}.' : 'Test of all terms together: {test} = {v}, {p}.', { test: `${F ? 'F' : 'QM'}${one ? '' : ` (${[R.QMdf, ...(F ? [R.QMdf2] : [])].join('; ')})`}`, v: fmt(R.QM, 2), p: pText(R.QMp) }))}${m.use_cov && !one ? ` ${esc(t('The plot shows {cov} alone. It has no line, because the model has other terms too.', { cov: N.cov }))}` : ''}</p>`;
    say(one ? metaregText(R, N.cov, scale && t(scale), h.words()) : metaregManyText(R, N, scale && t(scale), h.words()));
    if (m.use_cov) await drawBubble();
  }

  async function trimfill() {
    const m = h.ran(), f = h.fit(), box = $('more-tf-body'); if (!box) return; say('');
    const cannot = text => { box.innerHTML = `<p class="readout">${text}</p>`; $('more-tf').querySelectorAll('.plot-bench').forEach(x => { x.hidden = true; }); plots.tf = null; };
    if (f.k < 3) return cannot(t('Trim-and-fill needs at least 3 studies that can be pooled, and there are {k}.', { k: f.k }));
    const r = await h.runR(`${trimfillCode()}\ntf <<- tf\npooled_trimfill(tf, m)`);
    if (!box.isConnected) return;
    if (!r.ok) { box.innerHTML = `<p class="err-box">${esc(t('R could not run trim-and-fill: {error}', { error: r.error }))}</p>`; $('more-tf-host').innerHTML = ''; return; }
    const T = r.value, A = T.adjusted, O = T.original, W = h.words();
    if (T.k0 == null || A.est == null) return cannot(t('Trim-and-fill gave no answer for these studies, so it says nothing about asymmetry.'));
    const ci = P => `${W.show(P.est)} [${W.show(P.lower)}; ${W.show(P.upper)}]`;
    box.innerHTML = `<p class="readout">${T.k0 > 0
      ? t('Trim-and-fill added <b>{k0}</b> hypothetical studies on the {side} of the funnel plot (open circles). The adjusted estimate is {adj}, against {orig} from the studies you entered.', { k0: T.k0, side: t(T.side === 'left' ? 'left' : 'right'), adj: ltr(ci(A)), orig: ltr(ci(O)) })
      : t('Trim-and-fill found no asymmetry to fill, so the estimate is unchanged: {orig}.', { orig: ltr(ci(O)) })} ${t('It is a sensitivity analysis: it shows what the result might be if small-study effects come from missing studies, not a corrected answer.')}</p>`;
    say(trimfillText(T, f.k, W));
    await drawFilled();
  }

  async function cumulative() {
    const m = h.ran(), f = h.fit(), box = $('more-cum-body'); if (!box) return; say('');
    const r = await h.runR(`${cumCode(h.cfg())}\nm.cum <<- m.cum\npooled_cum(m.cum, m)`);
    if (!box.isConnected) return;
    if (!r.ok) { box.innerHTML = `<p class="err-box">${esc(t('R could not run the cumulative meta-analysis: {error}', { error: r.error }))}</p>`; return; }
    const C = r.value, first = settledAt(C, f.null_effect), sort = cumSort(h.cfg());
    box.innerHTML = `<p class="readout">${t({ seTE: 'Studies are added one at a time, the most precise first.', 'dat$cov': 'Studies are added one at a time in the order of {covariate}, lowest first.' }[sort] || 'Studies are added one at a time in the order of your table, so sort the table by year first for a timeline.', { covariate: esc(m.labels.cov || t('the covariate')) })} ${ONE_GROUP.includes(h.scn()) ? '' : first >= 0
      ? t('The pooled result has excluded no effect since <b>{study}</b> was added ({n} of {k} studies).', { study: esc(C.studlab[first]), n: first + 1, k: C.studlab.length })
      : t('The pooled result does not yet clearly exclude no effect.')}</p>`;
    say(cumulativeText(C, { seTE: 'precision', 'dat$cov': 'cov' }[sort] || '', m.labels.cov || t('the covariate'), f.null_effect, h.words()));
    await draw('cum', cumForestCode(h.cfg()), 0, 0, t('Cumulative forest plot'), true);
  }

  async function tsa(run = false) {
    const box = $('more-tsa-body'); if (!box) return;
    if (!run && !tsaOn) return;
    tsaOn = true; say('');
    const m = h.ran(), scn = h.scn();
    if (tsaMC(scn, h.cfg()) == null) { box.innerHTML = `<p class="err-box">${esc(t('Enter the smallest difference worth detecting first. Trial sequential analysis needs it, and only you can judge it for this outcome.'))}</p>`; $('tsa-mc').focus(); return; }
    box.innerHTML = `<p class="ph">${esc(t('Loading the RTSA package (first time only) and running…'))}</p>`;
    try { await h.ensurePackages(['RTSA']); } catch (e) { box.innerHTML = `<p class="err-box">${esc(t('The RTSA package could not be loaded: {error}', { error: String(e?.message || e) }))}</p>`; return; }
    const go = () => h.runR(`${tsaCode(scn, h.cfg())}\ntsa <<- tsa\npooled_tsa(tsa, random = ${m.random ? 'TRUE' : 'FALSE'})`);
    let r = await go(), left = '';
    // RTSA cannot place futility boundaries for every set of studies. The rest of the analysis does not need them.
    if (!r.ok && tsaOf(m).futility !== 'none') {
      const c = h.cur(), was = c.tsa; m.tsa = c.tsa = { ...tsaOf(m), futility: 'none' }; r = await go();
      if (r.ok) { left = t('RTSA could not work out these futility boundaries for your studies, so this result is without them.'); if ($('tsa-fut')) $('tsa-fut').value = 'none'; h.persist(); } else m.tsa = c.tsa = was;
    }
    if (!box.isConnected) return;
    if (!r.ok) {
      const why = /opposite sign/.test(r.error) ? t('RTSA could not work out a required information size for this effect. The smallest effect worth detecting is probably too small for these data; try a larger one.')
        : /reached already at the first study/.test(r.error) ? t('The required information size is already reached by the first study, so there is nothing to monitor. The smallest effect worth detecting may be too large; try a smaller one.')
        : t('R could not run the trial sequential analysis: {error}', { error: r.error });
      box.innerHTML = `<p class="err-box">${esc(why)}</p>`; $('more-tsa-plot').hidden = true; return;
    }
    if (!m.tsa.ran) { m.tsa.ran = true; h.persist(); h.renderCode(); }
    const T = r.value, pct = T.ris > 0 ? Math.round(100 * T.ais / T.ris) : null;
    const verdict = T.crossed ? t('The cumulative Z-curve <b>crossed the monitoring boundary</b>: the evidence supports an effect, even allowing for repeated testing. That does not settle risk of bias or differences between the studies.')
      : T.ais >= T.ris ? t('The required information size is reached without crossing the boundary: an effect as large as the one you set is unlikely.')
      : t('The Z-curve has not crossed the boundary and only <b>{pct}%</b> of the required information is in, so the evidence is <b>not yet conclusive</b>; more trials are needed.', { pct });
    const out = T.futile && T.ais < T.ris && !T.crossed ? t('The Z-curve is <b>between the futility boundaries</b>: an effect as large as the one you set is unlikely, although only <b>{pct}%</b> of the required information is in. A smaller effect is not ruled out.', { pct }) : verdict;
    const ci = T.lower == null ? '' : t(T.unadjusted
      ? '95% CI: {est} [{lo}; {hi}], not adjusted for repeated testing, because there is already more information than required. RTSA estimates this with its own model, so it can differ slightly from the main result.'
      : 'TSA-adjusted 95% CI: {est} [{lo}; {hi}]. RTSA estimates this with its own model, so it can differ slightly from the main result.', { est: fmt(T.est, 2), lo: fmt(T.lower, 2), hi: fmt(T.upper, 2) });
    box.innerHTML = `<div class="stats tsa-stats">
        <div class="stat"><div class="t">${esc(t('Required information size'))}</div><div class="n">${ltr(Math.round(T.ris).toLocaleString())}</div><p>${esc(t('Participants needed, adjusted for heterogeneity and repeated testing.'))}</p></div>
        <div class="stat"><div class="t">${esc(t('Accrued information'))}</div><div class="n">${ltr(Math.round(T.ais).toLocaleString())}</div><p>${esc(t('{pct}% of the required size.', { pct: pct ?? '—' }))}</p></div>
      </div>
      <p class="readout">${out} ${ci}</p>
      ${left ? `<p class="hint">${esc(left)}</p>` : ''}      ${T.warnings?.length ? `<div class="notes"><p><b>${esc(t('Notes from RTSA'))}</b></p>${T.warnings.map(w => `<p dir="ltr">${esc(w)}</p>`).join('')}</div>` : ''}`;
    const set = tsaOf(m);
    say(tsaText(T, { ...set, effect: `${m.sm} ${tsaMC(scn, h.cfg())}`, adj: m.random ? t({ D2: 'D² (diversity)', I2: 'I²', tau2: 'τ²' }[set.adj]) : '' }, h.words()));
    $('more-tsa-plot').hidden = false;
    await drawTsa();
    const again = $('more').querySelector('[data-act="tsa"]'); if (again) again.textContent = t('Run again');   // gone if another analysis was picked meanwhile
  }

  // The three plots of single studies: what R read from them in words, then the plot.
  async function studies(key, code, words, text, paint) {
    const box = $(`more-${key}-body`); if (!box) return; say('');
    if (h.fit().k < 3 && key !== 'lab') {
      box.innerHTML = `<p class="readout">${t('This plot needs at least 3 studies that can be pooled, and there are {k}.', { k: h.fit().k })}</p>`;
      box.parentElement.querySelector('.plot-bench').hidden = true; plots[key] = null; return;
    }
    const r = await h.runR(code);
    if (!box.isConnected) return;
    box.innerHTML = r.ok ? `<p class="readout">${words(r.value)}</p>` : `<p class="err-box">${esc(t('R could not draw the plot: {error}', { error: r.error }))}</p>`;
    if (r.ok) say(text(r.value, h.words()));
    await paint();
  }
  const list = x => (Array.isArray(x) ? x : [x]), bold = x => `<b>${ltr(esc(x))}</b>`;
  let without = null;   // the results without each study, from the same run
  const baujat = () => studies('bau', `pooled_baujat(m, "${pooledBy(h.cfg())}")`, B => {
    const { right, high, same, pct } = baujatTop(B); without = B.without;
    return `${pct != null ? t('{study} adds the most to the heterogeneity: {pct}% of the total.', { study: bold(right), pct: fmt(pct, 0) }) : ''} ${same
      ? t('Leaving it out also changes the pooled result the most.') : t('Leaving out {study} changes the pooled result the most.', { study: bold(high) })} ${t('Studies further right differ more from the pooled result, and studies higher up move it more. Look first at the methods and the data of a study at the top right, before you think of leaving it out.')}`;
  }, baujatText, async () => { await drawBaujat(); await influence(); });
  // Under the plot: the usual measures of how much one study pulls on the result.
  async function influence() {
    const box = $('more-bau-inf'); if (!box || h.fit().k < 3) return;
    const r = await h.runR(`${influenceCode(h.cfg())}\npooled_influence(inf)`);
    if (!box.isConnected) return;
    if (!r.ok) { box.innerHTML = ''; return; }
    const V = r.value, I2 = without.I2, H = [t('Study'), t('Studentised residual'), t('Cook’s distance'), t('Hat value'), t('I² without it'), ''].map(esc), out = V.studlab.filter((_, i) => V.marked[i]);
    box.innerHTML = `<h4 class="h3">${esc(t('Influence of each study'))}</h4><p class="readout">${out.length ? t('Worth a second look: {names}. The mark means check its data and methods, not leave it out.', { names: out.map(bold).join(t(', ')) }) : t('No study stands out by these measures.')}</p>
      <div class="scroll"><table class="data stack"><thead><tr>${H.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${V.studlab.map((s, i) => `<tr><td data-l="${H[0]}">${ltr(esc(s))}</td>${[fmt(V.rstudent[i], 2), fmt(V.cook[i], 3), fmt(V.hat[i], 3), Number.isFinite(I2[i]) ? `${fmt(100 * I2[i], 1)}%` : '–'].map((x, j) => `<td data-l="${H[j + 1]}">${ltr(x)}</td>`).join('')}<td>${V.marked[i] ? `<b>${esc(t('Look again'))}</b>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="plot-meta">${esc(t('A residual beyond ±2 is a result far from what the other studies predict. Cook’s distance is how much the pooled result moves without the study, and the hat value is its weight in the result. The marks follow the rules of the metafor package.'))}</p>`;
  }
  const outside = G => list(G.studlab).filter((_, i) => list(G.outside)[i]);
  const galbraith = () => studies('gal', 'pooled_galbraith(m)', G => {
    const out = outside(G), some = out.slice(0, 8).map(bold).join(t(', ')) + (out.length > 8 ? '…' : '');
    return `${out.length ? t('Outside the 95% lines: {n} of {k} studies ({names}).', { n: out.length, k: G.k, names: some }) : t('All {k} studies lie inside the 95% lines.', { k: G.k })} ${t('If the studies differed only by chance, about 1 in 20 would lie outside. The middle line is the common effect, and larger studies are further right.')}`;
  }, (G, W) => galbraithText(outside(G), G.k, W), drawGalbraith);
  const labbe = () => studies('lab', 'pooled_labbe(m)', V => {
    const m = h.ran(), e = esc(m.labels.e || t('the experimental group')), both = m.common && m.random;
    return `${t('The event rate was lower with {e} in {a} of {k} studies, and higher in {b}.', { e, a: V.lower, b: V.higher, k: V.k })} ${t(m.method === 'GLMM' ? 'Studies below the diagonal had fewer events with {e}, and larger circles are studies with more people.' : 'Studies below the diagonal had fewer events with {e}, and larger circles weigh more.', { e })} ${both
      ? t('The solid line is the random effects result and the dashed line the common effect result.') : t('The line is the pooled result.')} ${t('If the studies follow it from left to right, the effect is much the same at low and high event rates.')}`;
  }, (V, W) => labbeText(V, h.ran().labels.e || t('the experimental group'), h.ran().labels.c || t('the control group'), W), drawLabbe);

  async function render() {
    if (!h.fit() || h.fit().net) return;
    frame();
    await run();
  }
  async function run() {
    if (closed()) return;
    if (pick === 'sub') subgroup();
    else if (pick === 'reg' && moderators(h.ran()).length) await metareg();
    else if (pick === 'tf') await trimfill();
    else if (pick === 'cum') await cumulative();
    else if (pick === 'tsa') await tsa(false);
    else if (pick === 'bau') await baujat();
    else if (pick === 'gal') await galbraith();
    else if (pick === 'lab' && h.scn() === 'binary') await labbe();
  }

  // ---- events
  const saveTsa = () => {
    const m = h.cur(); m.tsa = tsaOf(m);
    const mc = $('tsa-mc').value.trim().replace(',', '.');
    m.tsa.mc = mc === '' || !Number.isFinite(+mc) ? '' : +mc;
    m.tsa.alpha = +$('tsa-alpha').value; m.tsa.power = +$('tsa-power').value; m.tsa.adj = $('tsa-adj').value; m.tsa.futility = $('tsa-fut').value;
    const pc = +($('tsa-pc')?.value.trim().replace(',', '.') || 0); m.tsa.pc = pc > 0 && pc < 100 ? pc : ''; if ($('tsa-pc')) $('tsa-pc').value = m.tsa.pc;   // one that cannot be used does not stay in the box
    h.persist(); h.renderCode();
  };
  $('more').addEventListener('change', async e => {
    if (e.target.closest('.tsa-f')) saveTsa();
    if (e.target.id === 'reg-sub') { h.cur().reg_sub = e.target.checked; h.persist(); h.renderCode(); frame(); $('reg-sub').focus(); await run(); }
  });
  $('more').addEventListener('click', async e => {
    const c = e.target.closest('[data-pick]');
    if (c) {
      if (pick === c.dataset.pick) return;
      pick = c.dataset.pick;
      try { localStorage.setItem('pooled.more', pick); } catch { /* fine */ }
      h.picked(); frame();
      $('more').querySelector(`[data-pick="${pick}"]`)?.focus();
      await run();
      return;
    }
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (act === 'add-sub') h.toggleExtra('sub');
      else if (act === 'add-cov' || act === 'add-cov2') h.toggleExtra(act.slice(4));
      else if (act === 'forest' || act === 'funnel') h.selectTab(act);
      else if (act === 'tsa') { saveTsa(); a.disabled = true; try { await tsa(true); } finally { a.disabled = false; } }
      return;
    }
    const b = e.target.closest('[data-fmt]'); if (!b) return;
    const key = b.closest('[data-plot]').dataset.plot, P = plots[key];
    if (!P) { h.toast(t('That plot is not available.')); return; }
    b.disabled = true;
    try { await h.downloadPlot(P, `pooled-${{ bubble: 'meta-regression', tf: 'trim-and-fill', cum: 'cumulative', tsa: 'trial-sequential-analysis', bau: 'baujat', gal: 'galbraith', lab: 'labbe' }[key]}`, b.dataset.fmt); }
    finally { b.disabled = false; }
  });

  const choose = k => { pick = k; try { if (k) localStorage.setItem('pooled.more', k); else localStorage.removeItem('pooled.more'); } catch { /* fine */ } };   // the next render shows it
  return { render, restyle, panel, choose, picked: () => pick, reset: () => { tsaOn = false; } };
}
