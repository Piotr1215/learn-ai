// Runs before anything is painted: the theme first, then the course. If a file is missing, say so and offer a way on.
(() => {
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try { dark = JSON.parse(localStorage.getItem('learn-ai'))?.dark ?? dark; } catch { /* private window */ }
  document.documentElement.classList.toggle('dark', dark);
  // GitHub Pages lets a browser keep each file for ten minutes, so right after an update it can mix old and new ones.
  // Once the course is there, ask for every file again. If one has changed, the browser now has the new one, and a single reload puts them together.
  const refresh = async () => {
    const mark = async (url, cache) => { const { headers } = await fetch(url, { cache }); return headers.get('etag') ?? headers.get('last-modified'); };
    try {
      const files = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((x) => x.name).filter((x) => x.startsWith(location.origin) && /\.(js|css)$/.test(x))];
      const changed = await Promise.all(files.map(async (url) => (await mark(url, 'force-cache')) !== (await mark(url, 'no-cache'))));
      if (changed.includes(true) && Date.now() - Number(sessionStorage.getItem('learn-ai-fresh')) > 60000) { sessionStorage.setItem('learn-ai-fresh', Date.now()); location.reload(); }
    } catch { /* offline, or a frame that allows no storage */ }
  };
  // The full address, because in a sandboxed frame a script like this one has no place to start a relative one from.
  import(new URL('app.js', document.currentScript.src).href).then(refresh, async (error) => {
    console.error(error);
    if (document.readyState === 'loading') await new Promise((done) => { document.addEventListener('DOMContentLoaded', done); });
    const main = document.querySelector('main');
    main.innerHTML = '<div class="plain"><h1>The course didn’t load</h1><p>Check your connection and try again.</p><p><button type="button" class="primary">Try again</button></p></div>';
    main.querySelector('button').addEventListener('click', () => location.reload());
  });
})();
