// The free analyses of Analyze: how many a month, and what uses one. Nothing is counted for the examples, in a tour, with a
// paid plan, or while PLANS is off. A table uses one the first time it is run; correcting it or adding studies uses no more.
// An account's number is kept by the database (use_analysis in supabase/plans.sql), so it is the same on every device. Only
// the number is sent. Which tables were counted stays in this browser, as short codes of their rows.
import { paid } from './plan.js';

export const FREE = { account: 10, visitor: 3 };
const month = () => new Date().toISOString().slice(0, 7);
// Its numbers only, so a corrected study name changes nothing.
const code = row => { let h = 2166136261; for (const c of JSON.stringify(Object.entries(row).filter(([k]) => !['studlab', 'subgroup', 'cov', 'cov2'].includes(k)))) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

// user: () => the person signed in, or null. client: () => Supabase. changed: called when the number has changed.
export function initRuns({ user, client, changed }) {
  const key = (id = user()?.id) => `pooled.runs:${id || ''}`, max = () => (user() ? FREE.account : FREE.visitor);
  const read = () => { try { const s = JSON.parse(localStorage.getItem(key())); if (s?.month === month()) return s; } catch { /* none kept */ } return { month: month(), used: 0, tables: [] }; };
  const write = s => { try { localStorage.setItem(key(), JSON.stringify(s)); } catch { /* counted again next time */ } changed(); };
  const left = () => Math.max(0, max() - read().used);
  // The place of a table already counted: at least half of its rows are still there.
  const place = (rows, s) => { const now = new Set(rows.map(code)); return s.tables.findIndex(t => t.filter(x => now.has(x)).length * 2 >= t.length); };
  // shortcut: a use counted without a connection is kept in this browser only; keep and resend it if people get around the limit that way
  const heard = (id, used) => { if (user()?.id !== id || !Number.isInteger(used)) return; const s = read(); if (used > s.used) write({ ...s, used }); };
  return {
    left, max,
    may: rows => paid() || left() > 0 || place(rows, read()) >= 0,
    async count(rows) {
      if (paid()) return;
      const s = read(), at = place(rows, s), now = rows.map(code), id = user()?.id;
      if (at >= 0) { s.tables[at] = now; write(s); return; }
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
