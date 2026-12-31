// Pooled, the Statistics page: what a choice added to a result, or changed in it. No arithmetic: the result on the page is compared with what stood there before (snap).
// stats-page.js says which choice it was and when (hint), and shows the line above the result (paintMarks).

// What some choices do, said in the line above the result. The other choices say it in their own names.
export const SAYS = {
  'show=col': 'Each count as a share of its column: of all people with that answer, how many are in each group. Every column adds up to 100%.',
  'show=all': 'Each count as a share of everyone in the table. All cells together add up to 100%.',
  'show=expected': 'What each count would be if the groups did not differ.',
  'show=stars': 'One to three stars mark small p values. The line under the table says which.',
  'show=ci': 'The 95% confidence interval stands beside each correlation in the table.',
  'opt=tests': 'A p value for each row that compares the groups.',
  'opt=shape': 'Skewness says whether the values lean to one side, kurtosis whether many lie far out. Both are 0 for a normal distribution.',
  'opt=equal': 'Without it, each group keeps its own spread (Welch’s version), which is safer when the groups differ in size or spread.',
  'opt=mw': 'The same two groups compared by ranks, which a few extreme values hardly disturb.',
  'opt=alone': 'Each predictor in a model of its own, beside the model with all of them.',
  'pick=s': 'The same comparison inside each group of this column, and one result that allows for it.',
  'pick=w': 'Each row now counts as many people as this column says.',
};

const numbered = l => { const n = {}; return l.map(x => `${x}#${(n[x] = (n[x] ?? -1) + 1)}`); };   // two rows or columns with one name stay apart
// A row by its first cell, without the sign that marks a chosen or turned one. An empty one belongs to the row above, an indented one (Table 1) to the last one that is not.
const rowKeys = rows => { let last = '', head = ''; return numbered(rows.map(r => { const s = r.cells[0].textContent.replace(/ ?[✓ᵃ]$/, ''); if (s[0] === '\u2003') return `${head}/${s}`; if (s) last = head = s; return last; })); };
const text = el => el.textContent, line = li => li.querySelector('span').firstChild.data.trim();
const tablesOf = body => {
  const l = [...body.querySelectorAll('.sta-t')], keys = numbered(l.map(el => el.querySelector('h3').firstChild.data));
  return l.map((el, i) => { const heads = [...el.querySelectorAll('thead th')], rows = [...el.querySelectorAll('tbody tr')]; return { el, key: keys[i], title: el.querySelector('h3').firstChild.data, heads, rows, cols: numbered(heads.map(text)), names: rowKeys(rows), foot: el.querySelector('.hint') }; });
};
const sentences = (s, lang) => (globalThis.Intl?.Segmenter ? [...new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(s)].map(x => x.segment) : [s]);
const BAR = ['.big', '.ci', '.p', '.read'];

// The result as it stands now, as plain text.
export function snap(body, lang) {
  return {
    tables: new Map(tablesOf(body).map(x => [x.key, { cols: x.cols, foot: x.foot ? text(x.foot) : '', rows: new Map(x.rows.map((r, i) => [x.names[i], new Map([...r.cells].map((c, j) => [x.cols[j], text(c)]))])) }])),
    checks: [...body.querySelectorAll('.checks li')].map(line), article: sentences(body.querySelector('.sta-article')?.textContent || '', lang).map(x => x.trim()), bar: BAR.map(q => body.querySelector(`.key ${q}`)?.textContent ?? ''),
  };
}
export function wipe(body) {
  for (const x of body.querySelectorAll('.is-new, .is-changed')) x.classList.remove('is-new', 'is-changed');
  for (const x of body.querySelectorAll('.sta-tag')) x.remove(); const a = body.querySelector('.sta-article'); if (a?.querySelector('mark')) a.textContent = a.textContent;
}
// Marks what differs from `was`. → [{ el, name, is: 'new' | 'changed' }], in the order of the page.
export function mark(body, was, { t, lang }) {
  wipe(body); const out = [], put = (el, name, is, ...more) => { for (const x of [el, ...more]) x.classList.add(`is-${is}`); if (!out.some(x => x.name === name && x.is === is)) out.push({ el, name, is }); };
  BAR.forEach((q, i) => { const el = body.querySelector(`.key ${q}`); if (el && was.bar[i] !== text(el)) put(el, t('Main result'), 'changed'); });
  // Sentences and checks: new when all the old ones are still there, otherwise some were written anew.
  const lines = (now, old, name, el) => { const is = old.every(x => now.includes(x)) ? 'new' : 'changed'; now.forEach((x, i) => { if (x && !old.includes(x)) put(el(i), name, is); }); };
  const a = body.querySelector('.sta-article'); if (a) { const l = sentences(a.textContent, lang), now = l.map(x => x.trim()); if (now.some(x => x && !was.article.includes(x))) { a.replaceChildren(...l.map(x => { if (was.article.includes(x.trim())) return x; const m = document.createElement('mark'); m.textContent = x; return m; })); const marks = [...a.children]; let k = 0; lines(now, was.article, t('For your article'), () => marks[k++]); } }
  const li = [...body.querySelectorAll('.checks li')]; lines(li.map(line), was.checks, t('Checks'), i => li[i]);
  for (const x of tablesOf(body)) {
    const old = was.tables.get(x.key);
    if (!old) { put(x.el, x.title, 'new'); const tag = document.createElement('span'); tag.className = 'sta-tag'; tag.textContent = t('New'); x.el.querySelector('h3').append(tag); continue; }
    const fresh = x.cols.map(c => !old.cols.includes(c)); x.heads.forEach((h, j) => { if (fresh[j] && text(h)) put(h, text(h), 'new'); });
    x.rows.forEach((r, i) => {
      const before = old.rows.get(x.names[i]), cells = [...r.cells]; if (!before) { const s = text(cells[0]); if (s.trim() && s[0] !== '\u2003') put(cells[0], s.trim(), 'new', ...cells); else for (const c of cells) c.classList.add('is-new'); return; }
      cells.forEach((c, j) => { if (fresh[j]) c.classList.add('is-new'); else if (before.get(x.cols[j]) !== text(c)) put(c, x.title, 'changed'); });
    });
    if (x.foot && text(x.foot) !== old.foot) put(x.foot, x.title, old.foot ? 'changed' : 'new');
  }
  return out;
}
