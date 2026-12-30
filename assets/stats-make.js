// The Statistics page: the windows that work out a new column from a formula, group the values of a column, and filter the rows.
import { setColumn, addColumn, SIGN } from './stats-sheet.js';
import { typed, height, cellsFor, written, cutNames, filtered, filterText, FUNCTIONS, OPS } from './stats-calc.js';
import { readNumber } from './convert-page.js';
import { isTimes } from './stats-choose.js';
import { onlyOnce } from './stats.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const WEIGHT = /weight|\bwt\b|kilo|ağırlık|وزن/i, TALL = /height|\bht\b|stature|boy|طول/i, n_ = x => { const r = readNumber(x); return typeof r === 'number' && Number.isFinite(r) ? r : null; };

export function initMake({ host, t, sheet, say }) {
  const d = document.createElement('dialog'), T = (s, v) => esc(t(s, v)), $ = q => d.querySelector(q); d.className = 'ws-ask ws-make'; d.setAttribute('aria-labelledby', 'ws-make-h'); host.append(d);
  let kind = '', at = -1, f = {};
  const table = () => sheet().table, used = () => sheet().view.cols, numbers = () => used().filter(c => c.type === 'number' && c.at !== at), others = () => new Set(table().cols.filter((_, i) => i !== at).map(c => c.name)), field = (label, inner) => `<label class="f"><span>${T(label)}</span>${inner}</label>`;
  const frame = (title, hint, inner, ok) => { d.innerHTML = `<h2 id="ws-make-h">${T(title)}</h2><p class="hint">${T(hint)}</p><form method="dialog">${inner}<p class="cv-err" role="alert"></p><div class="tools"><button class="btn primary" type="submit" value="ok">${T(ok)}</button><button class="btn quiet" type="button" data-shut>${T('Cancel')}</button></div></form>`; };

  // ---- a formula
  function guess(what) {
    const l = numbers(), of = re => l.find(c => re.test(c.name)), b = c => `[${c.name}]`, some = l.slice(0, 2);
    if (what === 'bmi') { const w = of(WEIGHT), h = of(TALL), m = h && h.nums.filter(x => x !== null).sort((a, b) => a - b), cm = !m || m[m.length >> 1] > 3; return ['BMI', `${w ? b(w) : `[${t('weight')}]`} / (${h ? b(h) : `[${t('height')}]`}${cm ? ' / 100' : ''}) ^ 2`]; }
    if (what === 'change') { const [x, y] = l.map((c, i) => [c, l.slice(i + 1).find(z => isTimes([c.name, z.name]))]).find(p => p[1]) || some; return [x && y ? t('Change from {a} to {b}', { a: x.name, b: y.name }) : '', y ? `${b(y)} - ${b(x)}` : '']; }
    if (what === 'mean') return [t('Mean score'), `MEAN(${(l.length > 6 ? some : l).map(b).join(', ')})`];
    if (what === 'z') return [l[0] ? t('{name}, Z score', { name: l[0].name }) : 'Z', `Z(${l[0] ? b(l[0]) : ''})`]; return [l[0] ? t('{name}, log10', { name: l[0].name }) : 'log10', `LOG10(${l[0] ? b(l[0]) : ''})`];
  }
  function calc(i = -1) {
    kind = 'calc'; at = i; const c = table().cols[i]; frame(c ? 'Change the formula' : 'Compute a column', 'It is worked out again whenever its columns change. A row without one of the values stays empty.', `
      <div class="ws-ready"><span class="lbl">${T('Ready formulas')}</span>${[['bmi', 'BMI'], ['change', 'Change (after minus before)'], ['mean', 'Mean of columns'], ['z', 'Z score'], ['log', 'Log 10']].map(([k, l]) => `<button class="btn sm" type="button" data-ready="${k}">${T(l)}</button>`).join('')}</div>
      ${field('Name', `<input type="text" name="name" value="${esc(c?.name ?? '')}" dir="auto" autocomplete="off">`)}${field('Formula', `<textarea name="calc" rows="3" dir="ltr" spellcheck="false">${esc(c?.made.calc ?? '')}</textarea>`)}
      <div class="ws-put"><span class="lbl">${T('Press to add')}</span>${numbers().map(x => `<button class="ws-pill" type="button" data-put="[${esc(x.name)}]"><bdi>${esc(x.name)}</bdi></button>`).join('')}</div><div class="ws-put" dir="ltr">${['+', '-', '*', '/', '^', '(', ')'].map(x => `<button class="ws-pill" type="button" data-put="${x}">${x}</button>`).join('')}${FUNCTIONS.map(x => `<button class="ws-pill" type="button" data-put="${x}(">${x}</button>`).join('')}</div>
      <p class="ws-first" role="status"></p>`, c ? 'Save' : 'Add the column'); open('[name=calc]'); preview();
  }
  const attempt = made => { try { return { cells: cellsFor(made, table()) }; } catch (e) { if (!('v' in e)) throw e; return { why: t(e.message, e.v) }; } };
  function preview() {
    const s = $('[name=calc]').value, r = s.trim() ? attempt({ calc: s }) : { cells: [] }, l = (r.cells || []).filter(Boolean); $('.ws-first').textContent = r.why ?? (l.length ? t('First values: {list}', { list: l.slice(0, 5).map(x => +(+x).toPrecision(6)).join('; ') }) : s.trim() ? t('No row has all the values this formula needs.') : ''); $('.ws-first').classList.toggle('bad', !!r.why); $('.cv-err').textContent = ''; return r;
  }

  // ---- grouping
  function recode(i = -1, from) {
    kind = 'recode'; at = i; const c = table().cols[i], l = used().filter(x => x.at !== i && x.type !== 'id'); f = { of: c?.made.of ?? from ?? l[0]?.name, cuts: c?.made.cuts, names: c?.made.names, map: c?.made.map };
    frame(c ? 'Change the groups' : 'Group the values of a column', 'The new column stands beside the old one, which stays as it is.', `${field('Column', `<select name="of">${l.map(x => `<option${x.name === f.of ? ' selected' : ''} value="${esc(x.name)}">${SIGN[x.type]} ${esc(x.name)}</option>`).join('')}</select>`)}<div class="ws-groups"></div>${field('Name of the new column', `<input type="text" name="name" value="${esc(c?.name ?? '')}" dir="auto" autocomplete="off">`)}`, c ? 'Save' : 'Add the column'); groups(!c); open('[name=of]');
  }
  function groups(name) {
    const x = used().find(c => c.name === f.of), box = $('.ws-groups'); if (!x) { box.innerHTML = `<p class="hint">${T('This column is empty.')}</p>`; return; } if (name) $('[name=name]').value = t('{name}, groups', { name: x.name });
    if (x.type === 'number') box.innerHTML = `${field('A new group begins at', `<input type="text" name="cuts" value="${esc((f.cuts || []).join('; '))}" placeholder="18; 65" dir="ltr" inputmode="decimal" autocomplete="off">`)}<div class="ws-names"></div>`, names();
    else box.innerHTML = `<p class="hint">${T('Give two answers the same new name to join them. Leave a box empty to drop that answer.')}</p><ol class="sh-codes">${x.codes.slice(0, 60).map(k => `<li><span class="sh-code"><bdi>${esc(k)}</bdi></span><input type="text" data-map="${esc(k)}" value="${esc(f.map ? f.map[k] ?? k : x.cells[x.raw.indexOf(k)] ?? k)}" aria-label="${T('New name of “{code}”', { code: k })}" dir="auto"></li>`).join('')}</ol>`;
  }
  const cutsNow = () => { const l = $('[name=cuts]').value.split(/[\s;؛،]+|,(?!\d)/).filter(Boolean).map(n_); return l.includes(null) ? null : [...new Set(l)].sort((a, b) => a - b); };
  function names() {
    const cuts = cutsNow() || [], was = cutNames(cuts, t), x = used().find(c => c.name === f.of), of = v => x.nums.filter(n => n !== null && cuts.filter(k => n >= k).length === v).length;
    $('.ws-names').innerHTML = cuts.length ? `<ol class="sh-codes">${was.map((w, i) => `<li><span class="sh-code"><bdi>${esc(w)}</bdi><small>${of(i)}</small></span><input type="text" data-name="${i}" value="${esc(f.cuts?.length === cuts.length && f.names?.[i] && f.cuts.every((k, j) => k === cuts[j]) ? f.names[i] : w)}" aria-label="${T('Name of the group {name}', { name: w })}" dir="auto"></li>`).join('')}</ol>` : `<p class="hint">${T('With 18; 65 there are three groups: below 18, from 18 to below 65, and 65 or more.')}</p>`;
  }

  // ---- filters
  const line = (x, i) => { const cols = used().filter(c => c.type !== 'id' || c.name === x.col), c = used().find(y => y.name === x.col), num = c?.type === 'number'; return `<li class="ws-line-f"><input type="checkbox" data-on${x.on ? ' checked' : ''} aria-label="${T('Use this filter')}"><select data-f="col" aria-label="${T('Column')}">${c ? '' : `<option selected>${esc(x.col)}</option>`}${cols.map(y => `<option value="${esc(y.name)}"${y.name === x.col ? ' selected' : ''}>${SIGN[y.type]} ${esc(y.name)}</option>`).join('')}</select><select data-f="op" aria-label="${T('Condition')}" dir="ltr">${(num ? OPS : OPS.slice(0, 2)).map(o => `<option${o === x.op ? ' selected' : ''}>${o}</option>`).join('')}</select>${num || !c ? `<input type="text" data-f="v" value="${esc(x.v)}" inputmode="decimal" dir="ltr" aria-label="${T('Value')}">` : `<select data-f="v" aria-label="${T('Value')}">${all(c).map(v => `<option${v === x.v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`}<button class="ic" type="button" data-less="${i}" aria-label="${T('Remove this filter')}" title="${T('Remove this filter')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></li>`; };
  // The answers of a column, also those whose rows a filter leaves out now.
  const all = c => typed(table().cols[c.at], height(table())).levels, first = c => ({ col: c.name, op: c.type === 'number' ? '≥' : '=', v: c.type === 'number' ? '' : all(c)[0], on: true });
  function filter() {
    kind = 'filter'; at = -1; f = { list: (table().filters || []).map(x => ({ ...x })) }; if (!f.list.length) { const c = used().find(x => x.type !== 'id'); if (c) f.list.push(first(c)); }
    frame('Filter rows', 'Only rows that pass every filter are used. The others stay on the sheet, and a row without a value in that column is left out.', `<ul class="ws-filters"></ul><button class="btn sm" type="button" data-more>${T('Add a filter')}</button><p class="ws-first" role="status"></p>`, 'Use these filters'); lines(); open('.ws-filters select');
  }
  const ready = () => f.list.map(x => { const c = used().find(y => y.name === x.col); if (c?.type !== 'number') return x; const v = n_(x.v); return { ...x, v: v === null ? null : String(v) }; });
  function count() { const l = ready(), h = height(table()), off = filtered(table(), l.filter(x => x.v !== null)); let n = 0, m = 0; for (let r = 0; r < h; r++) if (!table().out.has(r) && table().cols.some(c => c.cells[r])) { m++; if (!off.has(r)) n++; } $('.ws-first').textContent = t('{n} of {m} rows are used', { n, m }); }
  function lines(to) { $('.ws-filters').innerHTML = f.list.map(line).join(''); count(); if (to) $(to)?.focus(); }

  // ---- all three
  const open = to => { if (!d.open) d.showModal(); $(to)?.focus(); }, no = why => { $('.cv-err').textContent = why; return false; };
  function save() {
    const s = sheet(), put = what => { const name = onlyOnce($('[name=name]').value.trim() || t('New column'), others()); s.commit(at < 0 ? addColumn(table(), { ...what, name }, s.nameOf) : setColumn(table(), at, { ...what, name })); if (at < 0) { s.show(table().cols.findIndex(c => c.name === name)); say(t('“{name}” is the last column of your table.', { name })); } return true; };
    if (kind === 'filter') { const l = ready(), bad = l.findIndex(x => x.v === null); if (bad >= 0) return no(f.list[bad].v.trim() ? t('“{x}” is not a number.', { x: f.list[bad].v }) : t('A filter needs a number.')); s.commit({ ...table(), filters: l.length ? l : undefined }); return true; }
    if (kind === 'calc') { const v = $('[name=calc]').value; if (!v.trim()) return no(t('Write a formula first.')); const r = attempt({ calc: v }); if (r.why) return no(r.why); return put({ type: 'number', made: { calc: written(v, table().cols.map(c => c.name)) } }); }
    if ($('[name=cuts]')) { const cuts = cutsNow(); if (!cuts?.length) return no(t('Write the numbers where a new group begins, such as 18; 65.')); const l = [...d.querySelectorAll('[data-name]')].map((x, i) => x.value.trim() || cutNames(cuts, t)[i]); return put({ type: 'ordinal', order: [...new Set(l)], made: { of: f.of, cuts, names: l } }); }
    const map = Object.fromEntries([...d.querySelectorAll('[data-map]')].map(x => [x.dataset.map, x.value.trim()])); if (!Object.keys(map).length) return no(t('This column is empty.')); const from = used().find(c => c.name === f.of); return put({ type: from.type, order: from.type === 'ordinal' || from.ordered ? [...new Set(Object.values(map).filter(Boolean))] : undefined, made: { of: f.of, map } });
  }
  for (const x of ['input', 'change', 'click', 'keydown', 'paste']) d.addEventListener(x, e => e.stopPropagation());   // the page listens for these too
  d.addEventListener('submit', e => { e.preventDefault(); if (save()) d.close(); });
  d.addEventListener('input', e => { const x = e.target; if (x.name === 'calc') preview(); else if (x.name === 'cuts') names(); else if (x.dataset.f === 'v') { f.list[[...$('.ws-filters').children].indexOf(x.closest('li'))].v = x.value; count(); } });
  d.addEventListener('change', e => {
    const x = e.target, li = x.closest('.ws-line-f'), i = li && [...li.parentNode.children].indexOf(li); if (x.name === 'of') { f = { of: x.value }; return groups(true); } if (!li) return;
    if ('on' in x.dataset) f.list[i].on = x.checked; else if (x.dataset.f === 'col') { f.list[i] = first(used().find(c => c.name === x.value)); return lines(`.ws-line-f:nth-child(${i + 1}) [data-f="col"]`); } else f.list[i][x.dataset.f] = x.value; count();
  });
  d.addEventListener('click', e => {
    if (e.target === d) return d.close(); const b = e.target.closest('button'), x = b?.dataset; if (!x) return; if ('shut' in x) return d.close();
    if (x.ready) { const [name, s] = guess(x.ready), box = $('[name=name]'); $('[name=calc]').value = s; if (!box.value || box.dataset.own) { box.value = name; box.dataset.own = 1; } $('[name=calc]').focus(); return preview(); }
    if (x.put !== undefined) { const a = $('[name=calc]'); a.focus(); a.setRangeText(x.put, a.selectionStart, a.selectionEnd, 'end'); return preview(); }
    if ('more' in x) { const c = used().find(y => y.type !== 'id'); if (c) f.list.push(first(c)); return lines('.ws-line-f:last-child select'); } if (x.less) { f.list.splice(+x.less, 1); return lines('[data-more]'); }
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'calc') { e.preventDefault(); $('form').requestSubmit(); } });
  return { calc, recode, filter, edit(i) { return table().cols[i].made.calc !== undefined ? calc(i) : recode(i); } };
}
