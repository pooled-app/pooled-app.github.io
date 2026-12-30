// The free analyses of Analyze: how many a month, and what uses one. Nothing is counted for the examples, in a tour, with a
// paid plan, or while PLANS is off. An analysis uses one the first time it is run; the same studies again, corrected, with more of
// them, or with another outcome, use no more.
// An account's number is kept by the database (use_analysis in supabase/plans.sql), so it is the same on every device. Only
// the number is sent. Which studies were counted stays in this browser, as short codes of their names.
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
  const read = () => { try { const s = JSON.parse(localStorage.getItem(key())); if (s?.month === month()) return s; } catch { /* none kept */ } return { month: month(), used: 0, tables: [] }; };
  const write = s => { try { localStorage.setItem(key(), JSON.stringify(s)); } catch { /* counted again next time */ } changed(); };
  const left = () => Math.max(0, max() - read().used);
  const place = (now, s) => s.tables.findIndex(t => same(now, t));   // of the same analysis, among those counted
  // shortcut: a use counted without a connection is kept in this browser only; keep and resend it if people get around the limit that way
  const heard = (id, used) => { if (user()?.id !== id || !Number.isInteger(used)) return; const s = read(); if (used > s.used) write({ ...s, used }); };
  return {
    left, max,
    may: rows => paid() || left() > 0 || place(codes(rows), read()) >= 0,
    async count(rows) {
      if (paid()) return;
      const s = read(), now = codes(rows), at = place(now, s), id = user()?.id;
      if (at >= 0) { s.tables[at] = [...new Set([...s.tables[at], ...now])]; write(s); return; }
      s.used++; s.tables.push(now); write(s);
      if (id) try { const { data, error } = await (await client()).rpc('use_analysis'); if (!error) heard(id, data); } catch { /* counted here */ }
    },
    // The number from the database, after signing in.
    async sync() {
      const id = user()?.id; changed(); if (!id || paid()) return;
      try { const { data, error } = await (await client()).from('free_runs').select('month,used').maybeSingle(); if (!error && data?.month?.startsWith(month())) heard(id, data.used); } catch { /* the number kept here stays */ }
    },
    forget: id => { try { localStorage.removeItem(key(id)); } catch { /* nothing kept */ } },
  };
}
