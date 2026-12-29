// Loads the page. When a file does not arrive, the visitor gets a sentence and a way on instead of an empty screen.
const main = document.getElementById('main');
const wait = setTimeout(() => { main.innerHTML = '<p class="wide loading">Getting the recorded example…</p>'; }, 250);

import('./app.js').then(() => clearTimeout(wait), (error) => {
  clearTimeout(wait);
  console.error(error);
  main.innerHTML = '<div class="wide loading"><h1>We couldn’t load this example</h1><p>Check your connection and try again.</p><p><button type="button" class="main">Try again</button></p></div>';
  main.querySelector('button').addEventListener('click', () => location.reload());
});
