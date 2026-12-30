// "Agreement for each column" on the Extraction Comparison page: the table of columns, what is behind each number, the sentences for an article and
// the sheet for the Excel file. agree.js chooses and irr.js calculates.
//
// html(l, o), tab(l), text(l, o). l: [{ name: of the sheet, cols: from columnsOf(), said: { column: what a person chose for it } }].
// o: { rules, counts, studies, left, total, ai, many: the letters of the people when there are more than two, show(share) }.
import { TYPES, articleText, fixed, iccStrength, statsOf, strength } from './agree.js';

const RELATIVE = /(?:^| )(?:rob|risk of bias|bias|robins|quadas)(?: |$)|yanlılık|التحيز/i;
export function initAgree({ t, T, B, esc }) {
  const open = new Set(), memo = new WeakMap(), ltr = s => (document.documentElement.dir === 'rtl' ? `\u2066${s}\u2069` : s);
  const stats = (col, said, rules) => { const key = JSON.stringify([said, rules]), old = memo.get(col); if (old?.key === key) return old.is; const is = statsOf(col, said, { rules }); memo.set(col, { key, is }); return is; };
  const all = (l, rules) => l.flatMap(j => j.cols.map(c => ({ sheet: j.name, key: JSON.stringify([j.key ?? null, c.id]), x: stats(c, j.said[c.id], rules) }))).filter(({ x }) => x.n || x.missed);
  const pc = (o, x) => o.show({ same: x.same, both: x.n }), ci = k => ltr(`${fixed(k.k)} (${fixed(k.lo)}, ${fixed(k.hi)})`), words = l => (l.length > 1 ? t('{a} to {b}', { a: t(l[0]), b: t(l[1]) }) : t(l[0])), beyond = x => x.kappa || x.alpha;
  const named = x => (x.alpha ? t('Krippendorff’s alpha') : t({ none: 'Cohen’s kappa', linear: 'Kappa, linear weights', quadratic: 'Kappa, quadratic weights' }[x.weights])), who = (o, i) => o.many?.[i] || 'AB'[i];

  function main(x, o) {   // the last column: the number that fits the kind of column
    if (!x.n) return ''; const k = beyond(x);
    if (k) return k.k === null ? `<small>${T('Everyone gave the same one answer, so chance cannot be taken out.')}</small>` : `<b>${ci(k)}</b><small>${esc(named(x))}${x.kappa ? ` · ${esc(words(strength(k)))}` : ''}</small>`;
    const n = x.numbers; return n ? (n.most ? `${T('Largest difference')}: <b><bdi dir="ltr">${n.most.d}</bdi></b><small>${B(n.most.study)}</small>` : x.same === x.n ? `<small>${T('No difference')}</small>` : '') : '';
  }
  const matrix = (k, x, o) => { const name = l => x.names.get(l); return `<div class="scroll"><table class="cp-mx"><caption>${T('Rows: what A wrote. Columns: what B wrote.')}</caption><thead><tr><td></td>${k.levels.map(l => `<th scope="col">${B(name(l))}</th>`).join('')}</tr></thead><tbody>${k.table.map((r, i) => `<tr><th scope="row">${B(name(k.levels[i]))}</th>${r.map((n, j) => `<td${i === j ? ' class="cp-eq"' : n ? ' class="cp-ne"' : ''}>${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
  const pairsHTML = (x, o) => `<div class="scroll"><table class="cp-mx"><caption>${T('Every two people')}</caption><thead><tr><td></td><th scope="col">${T('Both filled in')}</th><th scope="col">${T('The same')}</th>${x.pairs.some(p => p.k !== null) ? `<th scope="col">${esc(t({ none: 'Cohen’s kappa', linear: 'Kappa, linear weights', quadratic: 'Kappa, quadratic weights' }[x.weights || 'none']))}</th>` : ''}</tr></thead><tbody>${x.pairs.filter(p => p.n).map(p => `<tr><th scope="row"><bdi dir="ltr">${esc(`${who(o, p.i)} – ${who(o, p.j)}`)}</bdi></th><td>${p.n}</td><td>${p.same} (${pc(o, p)})</td>${p.k !== null ? `<td>${ci(p)}</td>` : x.pairs.some(q => q.k !== null) ? '<td>–</td>' : ''}</tr>`).join('')}</tbody></table></div>`;
  function notes(x) {
    const k = beyond(x), n = k?.n ?? x.n, l = []; if (x.alias) l.push(t('Words for the same level, such as “{a}” and “{b}”, count as the same here.', { a: x.alias[0], b: x.alias[1] }));
    if (k?.k != null) {
      if (n < 30) l.push(t('Only {n} values: a wide interval is normal, so read the whole interval and not only the number.', { n }));
      if (x.kappa?.top >= 0.8) l.push(t('Nearly all answers are “{x}”. Then kappa can be low although people agree almost always, so report the percentage beside it.', { x: x.names.get(x.kappa.levels.find((_, i) => (x.kappa.table[i].reduce((a, b) => a + b, 0) + x.kappa.table.reduce((a, r) => a + r[i], 0)) / (2 * x.kappa.n) >= 0.8)) }));
      if (x.studies < x.items) l.push(t('Some studies have several rows here. Rows of one study are alike, so the true interval is somewhat wider.'));
      if (RELATIVE.test(x.name)) l.push(t('Low values are common for risk of bias. In one study, the kappa for the overall RoB 2 judgement was only 0.16 (Minozzi 2020).'));
      if (x.outOf) l.push(t('Not counted, because one answer is not one of the levels: {n}.', { n: x.outOf }));
    }
    return l;
  }
  function details(key, x, o) {
    const id = `cp-k${[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)}`, k = x.kappa, n = x.numbers, out = [];
    if (k?.n) out.push(matrix(k, x, o)); if (x.near != null && k.k !== null) out.push(`<p>${T('The same or one step apart: {k} of {n}.', { k: x.near, n: k.n })}</p>`);
    if (x.pairs) out.push(pairsHTML(x, o)); if (k?.ac1 != null) out.push(`<p>${T('Gwet’s AC1, another way to take chance out, which one frequent answer lowers less: {x}.', { x: ltr(fixed(k.ac1)) })}</p>`);
    if (n) {
      if (n.most) out.push(`<p>${T('The largest difference is in {study}: {l}.', { study: n.most.study, l: n.most.says.map((v, i) => (v ? `${who(o, i)} ${v}` : '')).filter(Boolean).join(', ') })}</p>`);
      if (n.bias !== null) out.push(`<p>${T('A minus B, on average: {x}.', { x: ltr(String(Number(n.bias.toPrecision(3))).replace('-', '−')) })}</p>`); if (n.round) out.push(`<p>${T('Differ only by rounding: {n}.', { n: n.round })}</p>`);
      if (n.icc.k !== null) out.push(`<p>${T('Intraclass correlation, ICC(2,1): {x}, {w}.', { x: ci(n.icc), w: words(iccStrength(n.icc)) })} ${T('It is high whenever the studies differ much from each other, also when several numbers are wrong. So lead with the percentage and the largest difference.')}</p>`);
    }
    if (x.type === 'ordered') {
      if (x.levels.length > 2) out.push(`<div class="f"><label for="${id}-w">${T('A disagreement of two steps counts')}</label><select id="${id}-w" data-weights="${esc(key)}"><option value="linear">${T('twice as much as one step (linear)')}</option><option value="quadratic"${x.weights === 'quadratic' ? ' selected' : ''}>${T('four times as much (quadratic, gives higher values)')}</option></select></div>`);
      out.push(`<fieldset class="cp-levels"><legend>${T('Order of the levels')}</legend><ol>${[...x.levels, ...x.off].map((l, i) => { const off = x.off.includes(l), name = x.names.get(l), b = (d, sign, word, stop) => `<button class="btn sm" type="button" data-level="${esc(JSON.stringify([key, l, d]))}" aria-label="${T(word, { x: name })}"${stop ? ' disabled' : ''}>${sign}</button>`; return `<li><span>${B(name)}</span>${off ? '' : b(-1, '↑', 'Move {x} up', !i) + b(1, '↓', 'Move {x} down', i === x.levels.length - 1)}<label class="cp-pick"><input type="checkbox" data-off="${esc(JSON.stringify([key, l]))}"${off ? ' checked' : ''}><span>${T('Not a level')}</span></label></li>`; }).join('')}</ol></fieldset>`);
    }
    return out.join('') + notes(x).map(n => `<p class="cv-note">${esc(n)}</p>`).join('');
  }
  function rowHTML({ sheet, key, x }, o, i, sheets) {
    const on = open.has(key), more = x.n > 0 && !(x.type === 'text' && !x.pairs);
    return `<tr><th scope="row" class="cp-first">${sheets ? `<small>${B(sheet)}</small>` : ''}${B(x.name)}</th><td><select data-type="${esc(key)}" id="cp-t${i}" aria-label="${T('Kind of column: {x}', { x: x.name })}">${Object.entries(TYPES).map(([k, w]) => `<option value="${k}"${k === x.type ? ' selected' : ''}>${T(w)}</option>`).join('')}</select></td><td data-l="${T(o.many ? 'Filled in by two or more' : 'Both filled in')}">${x.n}</td><td data-l="${T('The same')}">${x.n ? `${x.same} <small>${pc(o, x)}</small>` : '–'}</td><td data-l="${T(o.many ? 'Filled in by one only' : 'One left it empty')}">${x.missed || '–'}</td><td class="cp-beyond">${main(x, o)}</td><td>${more ? `<button class="btn sm quiet" type="button" id="cp-o${i}" data-open="${esc(key)}" aria-expanded="${on}">${T('Details')}<span class="sr"> ${B(x.name)}</span></button>` : ''}</td></tr>${on && more ? `<tr class="cp-more"><td colspan="7"><div>${details(key, x, o)}</div></td></tr>` : ''}`;
  }
  const text = (l, o) => { const c = all(l, o.rules), many = l.length > 1; return articleText({ ...o, cols: c.map(({ sheet, x }) => (many ? { ...x, name: `${sheet}, ${x.name}` } : x)), people: o.many?.length || 2, t, rtl: document.documentElement.dir === 'rtl' }); };
  function html(l, o) {
    const c = all(l, o.rules); if (!c.length) return ''; let i = 0; const group = (k, h) => { const g = c.filter(({ x }) => x.group === k), n = g.reduce((s, { x }) => [s[0] + x.same, s[1] + x.n], [0, 0]); return g.length ? `<tbody><tr class="cp-gh"><th scope="rowgroup" colspan="7">${T(h)}${n[1] ? ` <small>${T('{k} of {n} the same', { k: n[0], n: n[1] })} (${o.show({ same: n[0], both: n[1] })})</small>` : ''}</th></tr>${g.map(r => rowHTML(r, o, i++, l.length > 1)).join('')}</tbody>` : ''; };
    const share = o.counts.both && o.counts.same / o.counts.both, pilot = o.studies >= 3 && o.studies <= 5 && o.counts.both ? `<p class="cv-note${share < 0.8 ? ' warn' : ''}">${T(share < 0.8 ? 'These look like your first {n} studies. You agree in fewer than 80% of the values, so talk about the differences and make the instructions clearer before you extract the rest.' : 'These look like your first {n} studies. You agree in at least 80% of the values. Settle what differs, write down how, and extract the rest the same way.', { n: o.studies })}</p>` : '';
    return `<section class="cp-rel" aria-labelledby="cp-r"><h2 id="cp-r">${T('Agreement for each column')}</h2><p class="hint">${T('Counted from the files as you opened them, so settling a difference does not change it. The 95% confidence interval is in brackets.')}</p>${pilot}<div class="cp-see cp-cards" tabindex="0" role="region" aria-label="${T('Agreement for each column')}"><table class="cp-grid"><thead><tr><th scope="col" class="cp-first">${T('Column')}</th><th scope="col">${T('Kind')}</th><th scope="col">${T(o.many ? 'Filled in by two or more' : 'Both filled in')}</th><th scope="col">${T('The same')}</th><th scope="col">${T(o.many ? 'Filled in by one only' : 'One left it empty')}</th><th scope="col">${T('Beyond chance, or largest difference')}</th><th scope="col"><span class="sr">${T('Details')}</span></th></tr></thead>${group('numbers', 'Numbers')}${group('words', 'Categories and text')}</table></div>
      <details class="cv-why"><summary>${T('What these numbers mean')}</summary><p>${T('Kappa is the agreement that is left after taking out what chance alone would give: 0 is no better than chance, 1 is full agreement. For ordered levels, a near miss counts as partly right.')}</p><p>${T('The words (slight, fair, moderate, substantial, almost perfect) are those of Landis and Koch 1977, and they are given for both ends of the interval. Numbers get no kappa, because 18.0 and 18.1 are not two categories.')}</p><p>${T('AMSTAR 2 accepts one person extracting the rest when two people first agreed in at least 80% on a sample of the studies. Neither PRISMA 2020 nor the Cochrane Handbook asks for a kappa.')}</p></details>
      <div class="rtext"><div class="rtext-h"><b>${T('For your article')}</b><button class="btn sm" type="button" data-copy-results>${T('Copy paragraph')}</button></div><p>${esc(text(l, o))}</p></div></section>`;
  }
  function tab(l, o) {
    const many = l.length > 1, r = x => (x == null ? '' : Number(x.toFixed(4)));
    return [t('Reliability'), [[...(many ? [t('Sheet')] : []), t('Column'), t('Kind'), t(o.many ? 'Filled in by two or more' : 'Both filled in'), t('The same'), t('Agreement (%)'), t(o.many ? 'Filled in by one only' : 'One left it empty'), t('Measure'), t('Value'), t('Lower 95% CI'), t('Upper 95% CI'), t('In words'), 'AC1', t('Largest difference'), t('A minus B, on average'), t('Notes')],
      ...all(l, o.rules).map(({ sheet, x }) => { const k = beyond(x)?.k != null ? beyond(x) : x.numbers?.icc.k != null ? x.numbers.icc : null, icc = k && k === x.numbers?.icc; return [...(many ? [sheet] : []), x.name, t(TYPES[x.type]), x.n, x.same, x.n ? Number(pc(o, x).replace(/[^\d.]/g, '')) : '', x.missed, k ? (icc ? 'ICC(2,1)' : named(x)) : '', r(k?.k), r(k?.lo), r(k?.hi), k && !x.alpha ? words((icc ? iccStrength : strength)(k)) : '', r(x.kappa?.ac1), x.numbers?.most?.d ?? '', x.numbers?.bias == null ? '' : Number(x.numbers.bias.toPrecision(6)), notes(x).join(' ')]; })]];
  }
  // What a person changes here. said(key) → the object that keeps what was chosen for that column; its columns are read again by the page.
  const find = (l, o, key) => all(l, o.rules).find(c => c.key === key)?.x;
  function change(el, l, o, said) {
    if (el.dataset.type) { const s = said(el.dataset.type), x = find(l, o, el.dataset.type); for (const k of Object.keys(s)) delete s[k]; if (el.value !== x.guess) s.type = el.value; return true; }
    if (el.dataset.weights) { said(el.dataset.weights).weights = el.value; return true; }
    if (el.dataset.off) { const [key, level] = JSON.parse(el.dataset.off), x = find(l, o, key); said(key).out = el.checked ? [...x.off, level] : x.off.filter(k => k !== level); said(key).order ??= [...x.levels, ...x.off]; return true; } return false;
  }
  function click(e, l, o, said) {
    const b = e.target.closest('[data-open]'), v = e.target.closest('[data-level]'); if (b) { if (!open.delete(b.dataset.open)) open.add(b.dataset.open); return `#${b.id}`; }
    if (v) { const [key, level, d] = JSON.parse(v.dataset.level), x = find(l, o, key), order = [...x.levels], i = order.indexOf(level); [order[i], order[i + d]] = [order[i + d], order[i]]; said(key).order = [...order, ...x.off]; said(key).type = 'ordered'; return `[data-level="${CSS.escape(JSON.stringify([key, level, d]))}"]`; } return null;
  }
  return { html, tab, text, change, click };
}
