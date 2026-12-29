// Runs before anything is painted: the theme first, then the course. If a file is missing, say so and offer a way on.
(() => {
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try { dark = JSON.parse(localStorage.getItem('learn-ai'))?.dark ?? dark; } catch { /* private window */ }
  document.documentElement.classList.toggle('dark', dark);
  import('./app.js').catch((error) => {
    console.error(error);
    const main = document.querySelector('main');
    main.innerHTML = '<div class="plain"><h1>The course didn’t load</h1><p>Check your connection and try again.</p><p><button type="button" class="primary">Try again</button></p></div>';
    main.querySelector('button').addEventListener('click', () => location.reload());
  });
})();
