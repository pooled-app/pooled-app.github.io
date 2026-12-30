// The small window of one column on the Statistics page: its name, what it holds, what its codes mean, their order, and missing values.
import { SIGN, KINDS, setColumn, dropColumns } from './stats-sheet.js';
import { onlyOnce, isBlank } from './stats.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SAYS = {
  number: 'Something measured or counted, such as age or blood pressure.', ordinal: 'Answers with an order, such as mild, moderate, severe.',
  group: 'Groups or answers without an order, such as drug and placebo.', id: 'A name, number or date of one person. No test uses it.',
};
const MOST = 30;   // answers that are listed

export function initColumn({ host, t, sheet, make }) {
  const d = document.createElement('dialog'), T = (s, v) => esc(t(s, v)); d.className = 'sh-col'; d.setAttribute('aria-labelledby', 'sh-col-h'); host.append(d); let i = 0;
  const col = () => sheet().table.cols[i], seen = () => sheet().view.cols.find(c => c.at === i), change = what => sheet().commit(setColumn(sheet().table, i, what));
  const count = () => sheet().table.cols.findLastIndex(c => c.cells.some(Boolean)) + 1;

  function paint(focus) {
    const c = col(), v = seen(), n = count(), listed = v && ['group', 'ordinal'].includes(v.type), codes = listed ? v.codes.slice(0, MOST) : [], got = new Map(); if (v) for (const x of v.raw) got.set(x, (got.get(x) || 0) + 1);
    const empty = v ? v.cells.filter(isBlank).length : 0, private_ = v?.auto && (v.personal || v.type === 'id');
    d.innerHTML = `<div class="sh-col-top"><h2 id="sh-col-h">${T('Column')}</h2><button type="button" class="ic" data-step="-1"${i ? '' : ' disabled'} aria-label="${T('Previous column')}" title="${T('Previous column')}"><svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg></button><button type="button" class="ic" data-step="1"${i + 1 < n ? '' : ' disabled'} aria-label="${T('Next column')}" title="${T('Next column')}"><svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg></button><button type="button" class="ic" data-shut aria-label="${T('Close')}" title="${T('Close')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <div class="sh-col-in">${private_ ? `<p class="cv-note warn">${T('This may show who a person is, and no test needs it.')} <button type="button" class="linkish" data-drop-col>${T('Remove this column')}</button></p>` : ''}
      <label class="f"><span>${T('Name')}</span><input type="text" data-c="name" value="${esc(c.name)}" dir="auto"></label>${c.from && c.from !== c.name ? `<p class="hint">${T('Imported as: {name}', { name: c.from })}</p>` : ''}
      <label class="f"><span>${T('Description (optional)')}</span><input type="text" data-c="note" value="${esc(c.note || '')}" dir="auto"></label>
      ${v ? `<fieldset class="f"><legend>${T('What it holds')}</legend><div class="sh-kinds">${Object.keys(KINDS).map(k => `<label data-k="${k}"><input type="radio" name="sh-kind" value="${k}"${v.type === k ? ' checked' : ''}><i class="sh-k" data-k="${k}" aria-hidden="true">${SIGN[k]}</i>${T(KINDS[k])}</label>`).join('')}</div><p class="hint">${T(SAYS[v.type])}</p></fieldset>
      ${c.made ? `<p class="hint">${T('Worked out from other columns.')} <button type="button" class="linkish" data-make="edit">${T(c.made.calc !== undefined ? 'Change the formula' : 'Change the groups')}</button></p>` : ['number', 'group', 'ordinal'].includes(v.type) ? `<p class="hint"><button type="button" class="linkish" data-make="recode">${T('Group its values in a new column')}</button></p>` : ''}
      <p class="hint">${T('{n} values, {k} empty', { n: v.cells.length - empty, k: empty })}${v.bad.length ? `. ${T('Not numbers, so they count as missing: {list}', { list: v.bad.slice(0, 5).join(', ') + (v.bad.length > 5 ? '…' : '') })}` : ''}</p>` : `<p class="hint">${c.fault ? T(...c.fault) : T('This column is empty.')}</p>${c.made ? `<p class="hint"><button type="button" class="linkish" data-make="edit">${T(c.made.calc !== undefined ? 'Change the formula' : 'Change the groups')}</button></p>` : ''}`}
      ${listed ? `<fieldset class="f"><legend>${T('Answers: what each one means, and their order')}</legend><ol class="sh-codes">${codes.map((x, j) => `<li><span class="sh-code"><bdi>${esc(x)}</bdi><small>${got.get(x) || 0}</small></span><input type="text" data-label="${esc(x)}" value="${esc(c.labels?.[x] || '')}" placeholder="${esc(x)}" aria-label="${T('What “{code}” means', { code: x })}" dir="auto"><button type="button" class="ic" data-up="${j}"${j ? '' : ' disabled'} aria-label="${T('Move “{code}” up', { code: x })}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 10l5-5 5 5"/></svg></button><button type="button" class="ic" data-down="${j}"${j + 1 < codes.length ? '' : ' disabled'} aria-label="${T('Move “{code}” down', { code: x })}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg></button></li>`).join('')}</ol>
        ${v.codes.length > MOST ? `<p class="hint">${T('Here are the first {k} of {n} answers.', { k: MOST, n: v.codes.length })}</p>` : `<p class="hint">${T('Once you change the order, the first answer is the control group.')}</p>`}
        <label class="chk"><input type="checkbox" data-c="keep"${c.keep ? ' checked' : ''}> ${T('Keep answers that nobody gave')}</label>${c.keep ? `<label class="f"><span>${T('Add an answer that nobody gave, such as Grade 4')}</span><input type="text" data-c="extra" dir="auto"></label>` : ''}</fieldset>` : ''}
      ${v ? `<label class="f"><span>${T('Codes that mean “no value”, such as -99 or 999')}</span><input type="text" data-c="missing" value="${esc((c.missing || []).join(', '))}" dir="ltr"></label>` : ''}
      <div class="tools"><button type="button" class="btn sm danger" data-drop-col>${T('Remove this column')}</button><button type="button" class="btn sm primary" data-shut>${T('Done')}</button></div></div>`;
    if (focus) d.querySelector(focus)?.focus();
  }
  // Under the column's name on a computer, at the bottom of the screen on a phone (site.css).
  function place() {
    const b = sheet().headOf(i)?.getBoundingClientRect(); if (!b) return; const w = d.offsetWidth, x = document.documentElement.dir === 'rtl' ? b.right - w : b.left;
    d.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, x))}px`; const y = Math.min(b.bottom + 4, Math.max(12, innerHeight - 560)); d.style.top = `${y}px`; d.style.setProperty('--room', `${innerHeight - y - 12}px`);
  }
  const shut = () => { d.close(); };
  d.addEventListener('close', () => sheet().headOf(i)?.focus({ preventScroll: true }));
  d.addEventListener('click', e => {
    if (e.target === d) return shut(); const b = e.target.closest('button'); if (!b) return; const x = b.dataset, s = sheet();
    if ('shut' in x) return shut();
    if (x.make) { const name = col().name; d.close(); return x.make === 'edit' ? make().edit(i) : make().recode(-1, name); }
    if ('dropCol' in x) { d.close(); return s.commit(dropColumns(s.table, [i], s.nameOf)); }
    if (x.step) { i += +x.step; s.show(i); paint(`[data-step="${x.step}"]`); return place(); }
    const from = x.up ?? x.down; if (from !== undefined) { const l = [...seen().codes], j = +from, k = x.up !== undefined ? j - 1 : j + 1; [l[j], l[k]] = [l[k], l[j]]; change({ order: l }); paint(x.up !== undefined ? `[data-up="${k}"]` : `[data-down="${k}"]`); if (document.activeElement === document.body) d.querySelector(`[data-label="${CSS.escape(l[k])}"]`)?.focus(); }
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input[type=text]') && !e.isComposing) { e.preventDefault(); e.target.blur(); e.target.focus(); } });
  d.addEventListener('change', e => {
    const x = e.target, f = x.dataset.c, v = x.value.trim();
    if (x.name === 'sh-kind') { change({ type: x.value }); return paint(`[value="${x.value}"]`); }
    if (x.dataset.label !== undefined) { const labels = { ...col().labels }; if (v) labels[x.dataset.label] = v; else delete labels[x.dataset.label]; return change({ labels }); }
    if (f === 'name') { const others = new Set(sheet().table.cols.filter((_, j) => j !== i).map(c => c.name)); if (v && v !== col().name) change({ name: onlyOnce(v, others) }); x.value = col().name; }
    else if (f === 'note') change({ note: v });
    else if (f === 'keep') { change({ keep: x.checked }); paint('[data-c="keep"]'); }
    else if (f === 'extra' && v) { change({ extra: [...new Set([...(col().extra || []), v])] }); paint('[data-c="extra"]'); }
    else if (f === 'missing') { change({ missing: v.split(/[\s,;،]+/).filter(Boolean) }); paint('[data-c="missing"]'); }
  });
  return { open(at) { i = at; paint(); d.showModal(); place(); d.querySelector('[data-c="name"]').focus(); d.querySelector('[data-c="name"]').select(); }, get isOpen() { return d.open; } };
}
