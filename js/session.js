// The start page and every lesson use the same history, even while the
// browser is reopening an earlier model or tidying unused checkpoints.
import { ModelHistory } from './model-history.js';
import { progress } from './progress.js';
import { home } from './home.js';

export const book = new ModelHistory();
export const memory = progress(() => localStorage);
memory.keep({});
export const startPage = () => home({ ...memory.refresh(), lost:memory.lost,
  rounds:book.restoring?.total ?? book.rounds.length, hasFile:Boolean(book.sheet) });

export function dark(on) {
  document.documentElement.classList.toggle('dark',on);
  document.querySelector('[data-go=theme]').setAttribute('aria-label',on ? 'Switch to the light theme' : 'Switch to the dark theme');
}
export function toggleTheme() {
  const on=!document.documentElement.classList.contains('dark');
  memory.keep({dark:on});
  dark(on);
}
addEventListener('storage',event=>{
  if(event.key!=='learn-ai') return;
  const current=memory.refresh();
  if (typeof current.dark==='boolean') dark(current.dark);
  // Two tabs may save in the same instant, before either can read the other.
  // Repair a missed completion once, without echoing ordinary storage events.
  try {
    const saved=JSON.parse(localStorage.getItem('learn-ai'));
    if (Array.isArray(saved?.done) && current.done.some(slug=>!saved.done.includes(slug))) memory.keep({});
  } catch { /* a private window keeps progress in memory */ }
});
