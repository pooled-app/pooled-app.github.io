// The live site, or a test copy? Everything that is not the live address is a copy: staging.pooled-app.pages.dev, the preview
// of a branch, localhost. A copy has a database of its own (the Supabase project pooled-staging), so nothing tried there
// touches real accounts, and it wears an amber STAGING label. When Pooled gets a web address of its own, add it here first.
export const LIVE = location.hostname === 'pooled-app.github.io';
if (!LIVE) {
  const s = document.createElement('style');   // not in the page's text, so nothing has to be translated. On Statistics it stands at the other side, off the table
  s.textContent = 'body::after{content:"STAGING";position:fixed;inset-block-end:12px;inset-inline-start:12px;z-index:99;padding:5px 10px;border-radius:999px;background:#ffb020;color:#241600;font:600 11px/1 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none}body:has(.view[data-view=stats]:not([hidden]))::after,body:has(.view[data-view=stats]:not([hidden])) #test-plan{inset-inline:auto 12px}@media print{body::after{display:none}}';
  document.head.append(s);
}

// Pooled accounts: your Supabase projects. Leave the URL empty to turn accounts off.
//
// Both values are meant to be public: they are in every visitor's browser. What protects each user's
// analyses is the row-level security in supabase/schema.sql, not secrecy of this key.
// Use the "Publishable" key (sb_publishable_…) or the legacy "anon" key, from
// Supabase › Project Settings › API Keys. NEVER put the "Secret" or "service_role" key here.
export const [SUPABASE_URL, SUPABASE_KEY] = LIVE
  ? ['https://oymkrqhxyznjfiyuolie.supabase.co', 'sb_publishable_2FttLdWjQfxNe2DguoeyWQ_90jlC00L']
  : ['https://shcejmiyvbmicbkrnukf.supabase.co', 'sb_publishable_2JYT6czPAVkDgmAyGn-_Ow_O11SCWxU'];

// Counting visitors (assets/count.js), on the live site only: the address of the counting service and Pooled's number there.
// Both are public. While either is empty nothing is counted. The address must also be in the rule at the top of index.html.
export const COUNT_URL = 'https://gateway.umami.is/api/send', COUNT_ID = 'b8c93f3a-d5c4-458b-a726-a7194602a45f';

// Show "Continue with Google" only after Google is set up under Supabase › Authentication › Sign In / Providers.
// It is not set up for pooled-staging: on a copy, use an email address and a password.
export const GOOGLE_SIGN_IN = LIVE;
// The same for "Continue with Microsoft", which Supabase calls Azure (README, "Accounts", step 7). Its secrets end about 2027-12-31;
// without new ones by then, signing in with Microsoft stops.
export const MICROSOFT_SIGN_IN = true;

// Can a new person open an account with an email address and a password? Supabase's own mail service writes only to the project's
// team, so on the live site a new person would wait for a mail that never comes. Until a mail service is connected (README, "Accounts"),
// new accounts there are made with Google or Microsoft. Then write true.
export const EMAIL_SIGN_UP = !LIVE;

// The tools need an account; Home, Convert, Learn, About and Privacy are open to everyone (OPEN in app.js). false opens every page
// again. It never locks a copy that has no accounts. It is a lock on the page only: the files of this site are public.
export const REQUIRE_SIGN_IN = true;

// Paid plans (assets/plan.js). On only for the copies on Cloudflare, and on localhost when the address has ?plans. The live
// site stays free for everyone until sales start; then this becomes true and supabase/plans.sql is run on the live database.
export const PLANS = !LIVE && (location.hostname.endsWith('.pooled-app.pages.dev') || new URLSearchParams(location.search).has('plans'));

// The button for an article's exact tables from Europe PMC (exact-tables.js): off on the live site until it has been seen working
// with the real service, whose full-text address was down on 2026-12-30. Then write true.
export const EXACT_TABLES = !LIVE;
