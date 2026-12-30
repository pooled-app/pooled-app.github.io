// The choices of the Statistics page's models, as HTML: the outcome, the predictors in blocks with their reference groups, and what fewer people need.
// stats-page.js puts it on the page and listens to it. h: its own small builders, so that both look the same.
import { pair, wideNames } from './stats.js';
import { BLOCKS } from './stats-models.js';
import { isAgree } from './stats-agree.js';
import { agreeForm } from './stats-agree-form.js';

const WORDS = {
  lin: { y: 'Outcome (numbers)' }, logit: { y: 'Outcome (two answers)' }, cox: { time: 'Time until the event, or until the last visit', event: 'What happened by then' }, km: { time: 'Time until the event, or until the last visit', event: 'What happened by then', g: 'Compare the groups of' },
  roc: { x: 'Measurement or score', y: 'What is really true (two answers)' }, pcor: { x: 'First measurement', y: 'Second measurement' }, rm: { g: 'Compare the groups of' },
};
export function modelForm(id, h) {
  if (isAgree(id)) return agreeForm(id, h);
  const { t, T, esc, sign, choose, boxed, tick, col, own, cols: c, p, o, fits, names, SIGN } = h, off = own ? '' : ' disabled', row = (...l) => `<div class="cv-row">${l.join('')}</div>`, W = WORDS[id], more = []; let form = '';
  // Chosen columns one under the other, each with its reference group and a × to take it out, and a list to add another.
  const taken = new Set([...['x', 'y', 'time', 'event'].map(k => p[k]), ...['zs', ...BLOCKS].flatMap(k => p[k] || [])]);
  const list = (key, legend, add, hint) => {
    const free = c.map((x, i) => i).filter(i => fits('terms', c[i]) && !taken.has(i)), chosen = names(key);
    const term = n => { const x = c.find(z => z.name === n), levels = x && x.type !== 'number' ? x.levels : null; return `<li>${x ? sign([x.type]) : ''} <bdi>${esc(n)}</bdi>${levels && id !== 'pcor' ? `<label><span>${T('compared with')}</span><select data-ref="${esc(n)}"${off} aria-label="${T('Reference group of “{name}”', { name: n })}">${levels.map(l => `<option${l === (o.ref?.[n] ?? pair(levels)[1]) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>` : ''}${own ? `<button type="button" data-xless="${key}" data-name="${esc(n)}" aria-label="${T('Remove “{name}”', { name: n })}">×</button>` : ''}</li>`; };
    return `<fieldset class="cv-set"><legend>${T(legend)}</legend>${chosen.length ? `<ul class="sta-terms">${chosen.map(term).join('')}</ul>` : ''}${own && free.length ? `<select class="sta-add" data-xadd="${key}" aria-label="${T(add)}"><option value="">+ ${T(add)}</option>${free.map(i => `<option value="${i}">${SIGN[c[i].type]} ${esc(c[i].name)}</option>`).join('')}</select>` : ''}${hint ? `<p class="hint">${T(hint)}</p>` : ''}</fieldset>`;
  };
  const levels = k => (p[k] === undefined ? [] : c[p[k]].levels.map(l => [l, l]));
  if (id === 'rm') {
    const l = c.map((x, i) => i).filter(i => fits('num', c[i])), on = p.ms || [];
    form = `<fieldset class="cv-set"><legend>${T('The same measurement, one column for each time')}</legend><div class="sta-vars">${l.map(i => `<div class="sta-var"><label class="chk"><input type="checkbox" data-rep="${i}"${on.includes(i) ? ' checked' : ''}${off}> ${sign(['number'])} <bdi>${esc(c[i].name)}</bdi></label></div>`).join('')}</div><p class="hint">${T('The times run in the order of the columns in your table.')}</p></fieldset>${row(col('g', W.g), boxed('What was measured (for the text and the plot)', 'data-opt="measure"', o.measure ?? (on.length > 1 ? wideNames(on.map(i => c[i].name)).y : '')))}`;
    more.push(row(choose('Correction for unequal spread of the changes', 'data-opt="fix"', [['', 'Greenhouse-Geisser'], ['hf', 'Huynh-Feldt'], ['none', t('No correction')]], o.fix || ''), choose('Comparing every two times', 'data-opt="adjust"', [['', t('Holm’s method')], ['bonferroni', t('Bonferroni’s method')]], o.adjust || '')));
    return { form, more };
  }
  form = row(...['time', 'event', 'x', 'y', 'g'].filter(k => W[k]).map(k => col(k, W[k])));
  const event = id === 'cox' || id === 'km' ? 'event' : ['logit', 'roc'].includes(id) ? 'y' : '', said = event ? levels(event) : [], g = id === 'km' ? levels('g') : [];
  if (said.length > 1) form += row(choose(event === 'event' ? 'Answer that means the event happened' : id === 'roc' ? 'Answer the test should find' : 'Answer to predict', 'data-opt="event"', said, o.event), ...(g.length === 2 ? [choose('Control group', 'data-opt="second"', g, o.second)] : []));
  if (id === 'pcor') form += list('zs', 'Adjust for', 'Add a column') + row(choose('Show first', 'data-opt="how"', [['pearson', t('Pearson (a straight line)')], ['spearman', t('Spearman (ranks)')]], o.how || 'pearson'));
  if ('x1' in h.needs) {
    const second = names('x1').length > 0 && (own || names('x2').length > 0), third = second && names('x2').length > 0 && (own || names('x3').length > 0);
    form += list('x1', second ? 'Model 1: predictors' : 'Predictors', 'Add a predictor', second || own ? '' : null) + (second ? list('x2', 'Model 2: the same, and also', 'Add a predictor', names('x2').length ? '' : 'Optional. A second model shows what changes when more columns are added, such as age and sex first and then the rest.') : '') + (third ? list('x3', 'Model 3: the same, and also', 'Add a predictor') : '');
    more.push(tick('data-opt="alone"', o.alone !== false, 'Show each predictor alone too (unadjusted)'));
  }
  if (id === 'logit') form += `<div class="f cv-f sta-cut"><label><span>${T('Cut-off for the predictions')} <output>${esc(t('{n}%', { n: o.cut ?? 50 }))}</output></span><input type="range" min="1" max="99" step="1" value="${esc(o.cut ?? 50)}" data-opt="cut" dir="ltr"></label></div>`;
  if (id === 'roc') { form += row(boxed('Cut-off (empty: the best one here)', 'data-opt="cut"', o.cut ?? '', 'inputmode="decimal" dir="ltr"')); more.push(row(choose('Which values point to that answer?', 'data-opt="dir"', [['', t('Let the data say')], ['high', t('High values')], ['low', t('Low values')]], o.dir || ''))); }
  if (id === 'km') { more.push(row(boxed('Times to give the percentages for, such as 12, 24', 'data-opt="times"', o.times ?? '', 'dir="ltr" inputmode="decimal"'))); if (g.length > 2) more.push(row(choose('Comparing every two groups', 'data-opt="adjust"', [['', t('Holm’s method')], ['bonferroni', t('Bonferroni’s method')]], o.adjust || ''))); }
  return { form, more };
}
