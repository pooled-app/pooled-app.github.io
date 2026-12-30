// The Statistics page: taking results elsewhere. A result with two groups becomes a study on the Analyze page, all results become one Word file,
// and all scripts one script (together, in stats.js).
import { pair } from './stats.js';
import { zip } from './export.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bare = s => String(s ?? '').replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' '), list = x => (x === null || x === undefined ? [] : [].concat(x)), short = x => String(+x.toPrecision(6));

// What a result holds that a meta-analysis can use, one entry for each outcome: { name, scn, groups: [treated, control], values: [[mean, sd, n] | [events, n], …] }.
export function studies({ id, r, b, names = {} }) {
  const means = (name, groups, skewed = id === 'mw') => { const l = list(groups); return l.length === 2 && l.every(x => x.n > 1 && x.sd > 0) ? [{ name, scn: 'continuous', skewed, groups: l.map(x => x.name), values: l.map(x => [short(x.mean), short(x.sd), String(x.n)]) }] : []; };
  const counts = (name, tab, groups) => { const n = tab.map(x => x.reduce((a, v) => a + v, 0)); return n.every(Boolean) ? [{ name, scn: 'binary', groups, values: tab.map((x, i) => [String(x[0]), String(n[i])]) }] : []; };
  if (id === 't2' || id === 'mw') return b.parts ? b.parts.flatMap(x => (x.stop ? [] : means(x.name, list(r.parts)[x.at].groups))) : means(names.y || '', r.groups);
  if (id === 'chi' || id === 'fisher') return r.tab.length === 2 && r.tab[0].length === 2 ? counts([names.y, b.facts.ys[0]].filter(Boolean).join(': '), r.tab, b.facts.levels) : [];
  if ((id !== 'table1' && id !== 'desc') || b.facts.levels?.length !== 2) return [];
  // Table 1 and the descriptives list the groups in the order of the column: the control group goes second.
  const l = b.facts.levels, at = pair(l).map(x => l.indexOf(x));
  return b.facts.vars.flatMap((v, i) => (v.kind !== 'count' ? means(v.name, at.map(j => ({ ...list(r.vars[i])[j], name: l[j] })), v.kind === 'median') : v.levels.flatMap((x, k) => counts(`${v.name}: ${x}`, at.map(j => [r.vars[i][k][j], r.vars[i].reduce((a, y) => a + y[j], 0) - r.vars[i][k][j]]), at.map(j => l[j])))));
}

// The window that asks for the study's name. send(scn, row, labels) puts the row on the Analyze page.
export function initSend({ host, t, send }) {
  const d = document.createElement('dialog'), T = (s, v) => esc(t(s, v)); d.className = 'ws-ask ws-make'; d.setAttribute('aria-labelledby', 'ws-send-h'); host.append(d);
  let l = [], at = 0, turned = false; const now = () => { const x = l[at]; return turned ? { ...x, groups: [...x.groups].reverse(), values: [...x.values].reverse() } : x; };
  function table() {
    const x = now(), heads = x.scn === 'binary' ? ['Events', 'Total'] : ['Mean', 'SD', 'N'];
    d.querySelector('.ws-sent').innerHTML = `<table class="data"><thead><tr><th scope="col">${T('Group')}</th>${heads.map(h => `<th scope="col">${T(h)}</th>`).join('')}</tr></thead><tbody>${x.groups.map((g, i) => `<tr><th scope="row"><bdi>${esc(g)}</bdi> <small>${T(i ? 'control' : 'experimental')}</small></th>${x.values[i].map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${x.skewed ? `<p class="hint">${T('You described or compared these values by medians or ranks. A mean and SD can mislead when values are skewed, so say in your review that they were.')}</p>` : ''}`;
  }
  d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d || e.target.closest('[data-shut]')) d.close(); else if (e.target.closest('[data-turn]')) { turned = !turned; table(); } });
  d.addEventListener('change', e => { e.stopPropagation(); if (e.target.name === 'what') { at = +e.target.value; table(); } }); d.addEventListener('input', e => e.stopPropagation());
  d.addEventListener('submit', e => {
    e.preventDefault(); e.stopPropagation(); const x = now(), keys = x.scn === 'binary' ? ['event', 'n'] : ['mean', 'sd', 'n'], row = { studlab: d.querySelector('[name=study]').value.trim() };
    x.values.forEach((v, i) => keys.forEach((k, j) => { row[`${k}.${i ? 'c' : 'e'}`] = v[j]; })); d.close(); send(x.scn, row, { e: x.groups[0], c: x.groups[1], xlab: x.name });
  });
  return found => {
    l = found; at = 0; turned = false;
    d.innerHTML = `<h2 id="ws-send-h">${T('Send to meta-analysis')}</h2><p class="hint">${T('This becomes a new study on the Analyze page, under the studies you already have there.')}</p><form method="dialog">${l.length > 1 ? `<label class="f"><span>${T('Outcome')}</span><select name="what">${l.map((x, i) => `<option value="${i}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      <label class="f"><span>${T('Name of the study')}</span><input type="text" name="study" placeholder="${T('Such as Smith 2024')}" dir="auto" autocomplete="off"></label><div class="ws-sent"></div><p><button class="linkish" type="button" data-turn>${T('Swap the two groups')}</button></p>
      <div class="tools"><button class="btn primary" type="submit">${T('Add to meta-analysis')}</button><button class="btn quiet" type="button" data-shut>${T('Cancel')}</button></div></form>`; table(); d.showModal(); d.querySelector('[name=study]').focus();
  };
}

// One Word file. l: [{ name, uses, words (what words() gave), png, w, h }].
export async function toWord(l, { t, lang, today }) {
  const { wordKit } = await import('./report.js'), { para, lines, picture, pack } = wordKit({ lang, t }), WIDTH = 9900, P = (s, ...x) => para(bare(s), ...x);
  // Each column as wide as its longest text asks for. If they do not fit on the page, the widest give way first, so that no number breaks over two lines.
  const table = x => {
    const cells = [x.head, ...x.rows].map(r => r.map(bare)), need = x.head.map((_, j) => 230 + (j ? 110 : 130) * Math.min(j ? 34 : 44, Math.max(j ? 4 : 6, ...cells.map(r => r[j].length)))); let cap = WIDTH; while (need.reduce((n, w) => n + Math.min(w, cap), 0) > WIDTH) cap -= 50;
    return [P(x.title, 'Heading2'), lines(cells[0].map((h, j) => [h, Math.min(need[j], cap)]), cells.slice(1)), x.foot ? P(x.foot, 'Note') : para('')];
  };
  const body = [P(t('Statistics'), 'Title'), P(t('Made with Pooled on {date}', { date: today }), 'Note')];
  l.forEach(({ name, uses, words: w, png, w: wide, h }, i) => {
    body.push(P(`${i + 1}. ${name}`, 'Heading1')); if (uses) body.push(P(uses, 'Note')); if (w.article) body.push(P(w.article)); body.push(...w.tables.flatMap(table));
    if (png) { const k = Math.min(1, 6.6 / wide); body.push(P(t('Plot'), 'Heading2'), picture(png, wide * k, h * k, bare(name))); }
    if (w.checks.length) body.push(P(t('Checks'), 'Heading2'), ...w.checks.map(x => P(`• ${x.text}`)));
  });
  return pack(body, true);
}

// The script of all results, and the tables it reads, in one ZIP file.
export const bundle = (script, files) => zip({ 'pooled-statistics.R': script, ...files });
