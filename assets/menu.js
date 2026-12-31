// Signed out, the pages that need an account stand together in the menu, in a frame that says "Sign in" (#nav-in). Signed in, the
// menu has the order of index.html. This file runs before the page is drawn, so the menu does not jump; app.js calls it again
// when somebody signs in or out, and decides (locked). The names in the home page's list get the same words (.needs-in).
function frameMenu(on) {
  const nav = document.querySelector('.mast nav'), box = nav.querySelector('#nav-in'), links = frameMenu.links ||= [...nav.querySelectorAll('[data-nav]')];
  document.documentElement.classList.toggle('locked', on);
  if (on !== box.hidden) return;   // already so
  for (const a of links) (on && ['analyze', 'graph', 'compare', 'stats'].includes(a.dataset.nav) ? box : nav).append(a);
  nav.append(box); box.hidden = !on;
}
{ let out = true; try { out = !JSON.parse(localStorage.getItem('pooled.auth'))?.user; } catch { /* storage unavailable */ } frameMenu(out); }
