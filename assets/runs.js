// The free analyses of Analyze: how many a month, and what uses one. Nothing is counted for the examples, in a tour, with a
// paid plan, or while PLANS is off. An analysis uses one the first time it is run; the same studies again, corrected, with more of
// them, or with another outcome, use no more.
// An account's analyses are kept by the database (counted_analyses in supabase/plans.sql): short codes of the studies' names and the
// date, never the names or the table. So deleting the table or a saved analysis, another month or another device changes nothing: the
// same analysis is known again. This browser keeps a copy, and what could not be sent yet. A visitor's are only in the browser.
import { paid } from './plan.js';

export const FREE = { account: 10, visitor: 3 };
const month = () => new Date().toISOString().slice(0, 7);
// A study's name without capitals, accents, spaces and signs: “Çelik, 2020” is “celik 2020”. '' for a name that says nothing, as
// Convert and Statistics give (“Study 3”): two reviews can both have one, so such a study is known by its numbers instead.
const name = row => { const s = String(row.studlab ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); return /^(newstudy|study|trial|(yeni)?cal[ıi]sma|دراسة(جديدة)?)?\p{N}*$/u.test(s) ? '' : s; };
const code = row => { let h = 2166136261; for (const c of name(row) || JSON.stringify(Object.entries(row).filter(([k]) => !['studlab', 'subgroup', 'cov', 'cov2'].includes(k)))) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
export const codes = rows => [...new Set(rows.map(code))];   // a network has a study in several rows
// The same analysis: 30% or more of the studies are the same (the owner's rule). Of the shorter list, so that adding many studies
// to a small table, or an outcome that only a few of them report, is still the same analysis.
export const same = (a, b) => a.filter(x => b.includes(x)).length * 10 >= Math.max(1, Math.min(a.length, b.length)) * 3;

// user: () => the person signed in, or null. client: () => Supabase. changed: called when the number has changed.
export function initRuns({ user, client, changed }) {
  const key = (id = user()?.id) => `pooled.runs:${id || ''}`, max = () => (user() ? FREE.account : FREE.visitor);
  // used: this month. tables: the studies of every analysis counted so far. unsent: those the database has not heard of.
  const read = () => { let s = null; try { s = JSON.parse(localStorage.getItem(key())); } catch { /* none kept */ } return { month: month(), used: s?.month === month() ? s.used : 0, tables: s?.tables || [], unsent: s?.unsent || [] }; };
  const write = s => { try { localStorage.setItem(key(), JSON.stringify(s)); } catch { /* counted again next time */ } changed(); };
  const left = () => Math.max(0, max() - read().used);
  const place = (now, s) => s.tables.findIndex(t => same(now, t));   // of the same analysis, among those counted
  // Sends what is not sent yet, then takes over the account's own list: the database decides what is the same analysis.
  async function talk(id) {
    const here = () => user()?.id === id;
    try {
      const c = await client();
      while (here()) {
        const next = read().unsent[0];
        if (next) { const { error } = await c.rpc('use_analysis', { list: next }); if (error || !here()) return; const s = read(); write({ ...s, unsent: s.unsent.slice(1) }); continue; }
        const { data, error } = await c.from('counted_analyses').select('studies,first_run'); if (error || !here()) return;
        if (read().unsent.length) continue;   // one more was run meanwhile
        write({ month: month(), used: data.filter(r => r.first_run.startsWith(month())).length, tables: data.map(r => r.studies), unsent: [] }); return;
      }
    } catch { /* no connection: what is kept here stays, and is sent next time */ }
  }
  let last = Promise.resolve();
  const sync = () => { const id = user()?.id; changed(); return id && !paid() ? (last = last.then(() => talk(id))) : last; };   // one after the other, so nothing is sent twice
  return {
    left, max, sync,
    may: rows => paid() || left() > 0 || place(codes(rows), read()) >= 0,
    async count(rows) {
      if (paid()) return;
      const s = read(), now = codes(rows), at = place(now, s);
      if (at < 0) { s.used++; s.tables.push(now); } else if (now.every(x => s.tables[at].includes(x))) return; else s.tables[at] = [...new Set([...s.tables[at], ...now])];
      if (user()) s.unsent.push(now);
      write(s); await sync();
    },
    forget: id => { try { localStorage.removeItem(key(id)); } catch { /* nothing kept */ } },
  };
}
