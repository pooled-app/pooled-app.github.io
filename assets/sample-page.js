// "Check a sample against the articles" on the Extraction Comparison page: one person (or an AI tool) extracted, another checks a random part of it.
// Also for values two people agree on, because both can be wrong in the same way. How many are wrong, and what that says about the rest.
//
// S, kept with the comparison: { of: which sheet, share, pick: [keys of the values drawn], n: [studies drawn, studies there are], marks: { key: { is: 'ok' | 'bad' | 'none', v } } }.
// sources: [{ id: 'a' | 'b' | 'same', name, values: [{ key, study, row, col, v }] }]. say(x): where the articles have the value.
import { gapOf } from './sheets.js';
import { wilson } from './irr.js';

const MARKS = { ok: 'Correct', bad: 'Wrong', none: 'I can’t tell' }, SHARES = [0.2, 0.3, 1], pct = x => `${Number((100 * x).toFixed(1))}%`;
export const rate = (S, values) => { const l = values.map(x => S.marks[x.key]?.is), n = l.filter(m => m === 'ok' || m === 'bad').length, bad = l.filter(m => m === 'bad').length; return { n, bad, unsure: l.filter(m => m === 'none').length, left: l.filter(m => !m).length, ...(n ? { p: bad / n, lo: wilson(bad, n)[0], hi: wilson(bad, n)[1] } : {}) }; };
// For a sheet, whole studies are drawn; of the values both agree on, single values.
export function drawn(source, share, random = Math.random) {
  const deck = [...new Set(source.values.map(x => (source.id === 'same' ? x.key : x.study)))], all = deck.length, k = Math.max(1, Math.ceil(share * all - 1e-9)); for (let i = all - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const on = new Set(deck.slice(0, k)), pick = source.values.filter(x => on.has(source.id === 'same' ? x.key : x.study)); return { pick: pick.map(x => x.key), n: [new Set(pick.map(x => x.study)).size, new Set(source.values.map(x => x.study)).size] };
}
export function initSample({ t, T, B, esc }) {
  let at = 0; const values = (S, l) => { const s = l.find(x => x.id === S?.of), on = new Set(S?.pick); return s ? s.values.filter(x => on.has(x.key)) : []; }, studies = v => [...new Set(v.map(x => x.study))];
  function text(S, l, ai) {
    const v = values(S, l), r = rate(S, v); if (!r.n) return ''; const o = { k: S.n[0], n: S.n[1], p: Math.round(100 * S.share), w: r.bad, m: r.n, x: pct(r.p), a: pct(r.lo), b: pct(r.hi) };
    return [t(S.of === 'same' ? 'A random {p}% of the values that both people agreed on were checked against the articles.' : ai ? 'An AI tool extracted the data, and one person checked them against the articles for a random sample of {k} of {n} studies.' : 'One person extracted the data, and another checked them against the articles for a random sample of {k} of {n} studies.', o), t('{w} of {m} values were wrong ({x}, 95% CI {a} to {b}).', o), r.unsure ? t('{n} values could not be checked.', { n: r.unsure }) : ''].filter(Boolean).join(' ');
  }
  function html(S, l, { say, bare, ai, one }) {
    if (!l.length) return ''; const v = values(S, l), r = v.length ? rate(S, v) : null, s = studies(v), who = l.find(x => x.id === (S?.of ?? l[0].id)) || l[0], share = S?.share ?? 0.2; at = Math.min(at, Math.max(0, s.length - 1));
    const setup = `<div class="cv-row cp-draw"><div class="f"><label for="cp-of">${T('What to check')}</label><select id="cp-of">${l.map(x => `<option value="${x.id}"${x === who ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div><div class="f"><label for="cp-share">${T('How much')}</label><select id="cp-share">${SHARES.map(x => `<option value="${x}"${x === share ? ' selected' : ''}>${x === 1 ? T('All of it') : `${100 * x}%`}</option>`).join('')}</select></div><div class="f"><span aria-hidden="true">&nbsp;</span><button class="btn" type="button" data-sample="draw">${T(v.length ? 'Draw a new sample' : 'Draw a sample')}</button></div></div>`;
    const item = (x, i) => { const m = S.marks[x.key] || {}; return `<li class="cp-find"><div><b>${B(x.v)}</b><small>${[x.row, x.col].filter(Boolean).map(B).join(' · ')}</small></div><div>${say(x)}</div><div class="cp-marks" role="radiogroup" aria-label="${esc([x.col, x.v].join(', '))}">${Object.entries(MARKS).map(([k, w]) => `<label class="cp-pick"><input type="radio" name="cp-s${i}" value="${k}" data-mark="${esc(x.key)}"${m.is === k ? ' checked' : ''}><span>${T(w)}</span></label>`).join('')}<div class="f"${m.is === 'bad' ? '' : ' hidden'}><label for="cp-s${i}v">${T('Correct value (optional)')}</label><input id="cp-s${i}v" type="text" autocomplete="off" data-right="${esc(x.key)}" value="${esc(m.v)}"></div></div></li>`; };
    const now = s[at], pills = s.length > 1 ? `<div class="cp-strip" role="group" aria-label="${T('Studies')}">${s.map((n, i) => { const k = v.filter(x => x.study === n && !S.marks[x.key]).length; return `<button type="button" data-sample="${i}" aria-pressed="${i === at}">${B(n || t('No study name'))}<small>${k || '✓'}</small></button>`; }).join('')}</div>` : '';
    return `<details class="cp-sample"${S?.shown || v.length ? ' open' : ''} data-sampling><summary><h2>${T('Check a sample against the articles')}</h2></summary><p class="hint">${T('For one person who checks another, or an AI tool: Pooled draws studies at random, and you say for each value whether the article has it. For values both people agree on too, because both can make the same mistake.')}</p>${setup}${
      v.length ? `<p class="cp-sum" id="cp-rate" role="status">${rateHTML(S, v)}</p>${pills}${bare ? `<p class="hint">${T('Add the articles below, and Pooled shows where each value is printed.')}</p>` : ''}<h3>${B(now || t('No study name'))}</h3><ul class="cp-finds">${v.filter(x => x.study === now).map(item).join('')}</ul><div class="tools">${at < s.length - 1 ? `<button class="btn sm" type="button" data-sample="${at + 1}">${T('Next study')}</button>` : ''}<button class="btn sm" type="button" data-sample="save">${T(one && S.of !== 'same' ? 'Download the corrected file' : 'Download the check')}</button></div>${r.n ? `<div class="rtext"><div class="rtext-h"><b>${T('For your article')}</b><button class="btn sm" type="button" data-copy-results>${T('Copy paragraph')}</button></div><p id="cp-rate-text">${esc(text(S, l, ai))}</p></div>` : ''}` : ''}</details>`;
  }
  function rateHTML(S, v) {
    const r = rate(S, v), k = v.length - r.left; if (!r.n) return T('{k} of {n} values checked.', { k, n: v.length }); const o = { k, n: v.length, w: r.bad, m: r.n, x: pct(r.p), a: pct(r.lo), b: pct(r.hi) };
    return `<b>${r.bad ? T('Wrong: {w} of {m} ({x}).', o) : T('Nothing wrong in {m} values.', o)}</b> ${T(r.bad ? 'In all the values, between {a} and {b} may be wrong.' : 'In all the values, up to {b} may still be wrong.', o)} ${r.left ? T('{k} of {n} values checked.', o) : ''}`;
  }
  const tab = (S, l) => [t('Sample check'), [[t('Study'), t('Row'), t('Column'), t('Value'), t('Check'), t('Correct value')], ...values(S, l).map(x => { const m = S.marks[x.key]; return [x.study, x.row, x.col, x.v, m ? t(MARKS[m.is]) : '', (m?.is === 'bad' && m.v) || '']; })]];
  return { html, tab, text, rateHTML, values, go(n) { at = n; }, usable: x => !gapOf(x) };
}
