// The tables of an article as its publisher made them, from Europe PMC, for articles that are open access there. For "Verify in articles" on the Compare page.
// Only after someone presses the button, and the article's DOI is all that is sent. Nothing of the sheets or of the file leaves the browser.
//
// doiOf(pages) → "10.1000/xyz" or ''. fetchTables(doi, text) → { id: "PMC123", index, n }. Throws { why }: 'none' (not open access there, or without tables), 'other' (that DOI is another article), 'net'.
import { read } from './pdf-text.js';
import { index } from './source-check.js';
import { tablesOf } from './table-check.js';

const API = 'https://www.ebi.ac.uk/europepmc/webservices/rest', stop = why => Object.assign(new Error(why), { why }), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();

// The first DOI on the first page is the article's own; those of its references stand on the last pages.
export function doiOf(pages) {
  for (const p of pages.slice(0, 2)) { const m = /\b10\.\d{4,9}\/[^\s"<>|]+/.exec(p.runs.map(r => r.str).join(' ').replace(/[‐‑–−]/g, '-')); if (m) return m[0].replace(/(?:[.,;:\])}]|\.?(?:Received|Published|Copyright|https?:).*)+$/i, ''); }
  return '';
}
// Whether the answer is the article people added: most words of its title stand on the first pages of the file.
export function sameArticle(title, text) { const plain = s => tidy(s).normalize('NFKD').replace(/<[^>]*>|\p{M}/gu, '').toLowerCase(), all = plain(text).replace(/[-‐]\s/g, ''), l = [...new Set(plain(title).match(/[\p{L}\d]{4,}/gu) || [])]; return !l.length || l.filter(w => all.includes(w)).length >= .6 * l.length; }

// Two minutes: on 2026-12-31 the full text took 28 to 64 seconds to begin.
async function ask(path) {
  let r; try { r = await fetch(`${API}/${path}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(120000) }); } catch { throw stop('net'); }
  if (r.status === 404) throw stop('none'); if (!r.ok) throw stop('net'); return r;
}
export async function fetchTables(doi, text) {
  const got = await (await ask(`search?query=${encodeURIComponent(`DOI:"${doi.replace(/"/g, '')}"`)}&format=json&resultType=lite&pageSize=5`)).json().catch(() => { throw stop('net'); });
  const a = (got?.resultList?.result || []).find(x => String(x.doi).toLowerCase() === doi.toLowerCase()); if (!a || !/^PMC\d+$/.test(a.pmcid || '') || a.isOpenAccess !== 'Y') throw stop('none');
  if (!sameArticle(a.title, text)) throw stop('other');
  const list = tablesIn(await (await ask(`${a.pmcid}/fullTextXML`)).text()); if (!list.length) throw stop('none'); return { id: a.pmcid, n: new Set(list.map(t => t.name)).size, index: exactIndex(list) };
}

// ---- from the publisher's XML (JATS) to tables as findTables() of pdf-table.js gives them, each on a made-up page of its own
const words = e => { let s = ''; const go = n => { for (const c of n.childNodes) if (c.nodeType === 3 || c.nodeType === 4) s += c.data; else if (c.nodeType === 1 && !(c.localName === 'sup' && !/^[−–-]?\d*$/.test(c.textContent.trim())) && !(c.localName === 'xref' && /fn/.test(c.getAttribute('ref-type') || ''))) { if (c.localName === 'sup') { if (/\p{L}\s*$/u.test(s)) s += ` ${c.textContent}`; continue; } if (/^(?:break|p|list-item)$/.test(c.localName)) s += ' '; go(c); } }; go(e); return tidy(s); };
const kids = (e, name) => [...e.getElementsByTagNameNS('*', name)];
// Rows of cells with every span written out.
function grid(rows) {
  const held = new Map();
  return rows.map((tr, i) => {
    const r = []; let j = 0; const waiting = () => { while (held.has(`${i}/${j}`)) r.push(held.get(`${i}/${j++}`)); };
    for (const c of tr.children) if (/^t[dh]$/.test(c.localName)) { waiting(); const wide = Math.min(60, Number(c.getAttribute('colspan')) || 1), tall = Math.min(500, Number(c.getAttribute('rowspan')) || 1), v = { text: words(c), wide }; for (let a = 0; a < wide; a++, j++) { r.push(v); for (let k = 1; k < tall; k++) held.set(`${i + k}/${j}`, v); } }
    waiting(); return r;
  });
}
export function tablesIn(source) {
  const doc = new DOMParser().parseFromString(source, 'application/xml'), out = []; if (doc.getElementsByTagName('parsererror').length) return out;
  for (const wrap of kids(doc, 'table-wrap')) {
    const label = [...wrap.children].find(c => c.localName === 'label'), title = [...wrap.children].find(c => c.localName === 'caption'), notes = kids(wrap, 'table-wrap-foot').map(words).join(' '), name = tidy(label ? words(label) : 'Table').replace(/[.:]$/, '');
    for (const table of kids(wrap, 'table')) {
      const top = kids(table, 'thead').flatMap(h => [...h.children]), all = [...kids(table, 'tr')].filter(r => !top.includes(r) && r.parentNode.localName !== 'tfoot'); let head = grid(top), body = grid(all); const digits = c => /\d/.test(c?.text || '');
      if (!head.length) { const k = body.findIndex(r => r.slice(1).some(digits)); if (k < 1) continue; head = body.slice(0, k); body = body.slice(k); }
      const width = Math.max(0, ...head.map(r => r.length), ...body.map(r => r.length)), said = body.filter(r => r.slice(1).some(digits)); if (width < 2 || !said.length) continue;
      // The names of a row may fill more than its first column: "Pain | Week 12".
      let names = 1; while (names < width - 1 && names < 3 && said.filter(r => !digits(r[names])).length > .7 * said.length && said.some(r => r[names]?.text.length > 2)) names++;
      const start = h => ({ name, title: title ? words(title) : '', notes, page: out.length, lost: [], cols: Array.from({ length: width - names }, (_, j) => ({ head: h.map(r => r[j + names]?.text || '').filter((x, i, l) => x && x !== l[i - 1]) })), rows: [] });
      let t = start(head), section = ''; const keep = () => { if (t.rows.length) out.push(t); };
      for (const r of body) {
        const own = r.slice(names), full = own.filter(c => c?.text), row = [...new Set(r.slice(0, names).map(c => c?.text).filter(Boolean))].join(' ');
        if (!full.length || (row && r.every(c => c === r[0]))) { if (row) section = row; continue; }
        // A line of new headings in the middle of a table starts another one.
        if (new Set(full).size > 1 && !full.some(digits) && full.every(c => /\p{L}{2}/u.test(c.text)) && new Set(full.map(c => c.text)).size > 1) { keep(); t = start([r]); section = ''; continue; }
        t.rows.push({ label: row, section, cells: own.map(c => (c?.text ? { text: c.text } : null)) });
      }
      keep();
    }
  }
  return out.map((t, page) => ({ ...t, page }));
}
export function exactIndex(tables) {
  const pages = tables.map(t => {
    const items = []; t.rows.forEach((r, i) => { r.y = 20 * (i + 1); r.cells.forEach((c, j) => { if (!c) return; const x = 400 * j, w = Math.min(360, 5 * c.text.length); c.box = { x, y: r.y - 10, w, h: 12 }; items.push({ str: c.text, transform: [10, 0, 0, 10, x, -r.y], width: w }); }); });
    return read({ items }, { transform: [1, 0, 0, -1, 0, 0], width: 400 * t.cols.length, height: 20 * (t.rows.length + 2) });
  }), art = { pages, given: tables, sections: new Map() };
  tablesOf(art); return Object.assign(art, index(pages));
}
