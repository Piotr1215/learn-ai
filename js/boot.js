// Runs before anything is painted: the theme first, then the course. If a file is missing, say so and offer a way on.
(() => {
  // If this file fails to load at all, the HTML already offers recovery.
  document.documentElement.classList.add('booted');
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try { dark = JSON.parse(localStorage.getItem('learn-ai'))?.dark ?? dark; } catch { /* private window */ }
  document.documentElement.classList.toggle('dark', dark);
  // The full address, because in a sandboxed frame a script like this one has no place to start a relative one from.
  const src=document.currentScript.src;
  const opening=['','#home','#content'].includes(location.hash)
    ? import(new URL('entrance.js',src).href).then(m=>m.entrance())
    : import(new URL('app.js',src).href);
  opening.catch(async (error) => {
    console.error(error);
    if (document.readyState === 'loading') await new Promise((done) => { document.addEventListener('DOMContentLoaded', done); });
    const main = document.querySelector('main');
    main.innerHTML = '<div class="plain"><h1>The course didn’t load</h1><p>Check your connection and try again.</p><p><button type="button" class="primary">Try again</button></p></div>';
    main.querySelector('button').addEventListener('click', () => location.reload());
  });
})();
