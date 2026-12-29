// Only on the test site: a list above the STAGING label that changes your own plan, to try what each one opens. app.js loads
// this file only on a test copy, and the live database does not have the function it calls (supabase/test-site-only.sql).
import { t } from './i18n.js';
import { planName, onPlan } from './plan.js';

const NAMES = { free: 'Free plan', student: 'Student plan', researcher: 'Researcher plan' };

// kit: accountKit of account.js. onLang: takes a function to call when the language changes. forget: drops the free analyses kept here.
export function initTestPlan({ kit, onLang, forget }) {
  const el = document.createElement('div'); el.id = 'test-plan'; document.body.append(el);
  const draw = () => {
    el.innerHTML = kit.user() ? `<select aria-label="${t('Try a plan')}">${Object.entries(NAMES).map(([k, n]) => `<option value="${k}"${k === planName() ? ' selected' : ''}>${t(n)}</option>`).join('')}</select>`
      : `<button type="button">${t('Try a plan')}</button>`;
  };
  el.addEventListener('click', e => { if (e.target.closest('button')) kit.needUser(t('Sign in to try the Free, Student and Researcher plans.'), () => {}); });
  el.addEventListener('change', async e => {
    const which = e.target.value, id = kit.user().id; e.target.disabled = true;
    let error; try { ({ error } = await (await kit.client()).rpc('test_plan', { which })); } catch (x) { error = x; }
    if (error) { draw(); kit.tell(t('The plan could not be changed'), t('Check your connection and try again.')); return; }
    forget(id); location.reload();   // as after a real purchase: the page asks the database which plan it is
  });
  onPlan.push(draw); onLang(draw); draw();
  return draw;
}
