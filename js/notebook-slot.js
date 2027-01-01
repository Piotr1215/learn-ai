// The edit and download tools are optional. Keep the summary in place so
// opening the notebook never moves keyboard focus to a replacement element.
export let notebook;
export const notebookBar = (open, content='<p role="status">Opening the Python example…</p>') =>
  `<details class="notebook"${open ? ' open' : ''}>
    <summary><b>Run Python in your browser</b></summary>${content}</details>`;

export function watchNotebook(root, lesson, pages, step) {
  const box=root.querySelector('.notebook'), slot=box.querySelector('[role=status]');
  let opening=false;
  async function load() {
    if (!box.open || opening || !box.isConnected) return;
    opening=true;
    try {
      notebook=await import('./notebook.js');
      if (!slot.isConnected) return;
      slot.outerHTML=notebook.cellBody(lesson);
      box.removeEventListener('toggle',load);
      notebook.connectCell(root,[lesson],pages,step);
      notebook.fileNote(root,pages());
      notebook.stepNote(root,lesson,step());
    } catch (error) {
      console.error(error);
      slot.textContent='The Python example didn’t load. Check your connection and reopen this section.';
      opening=false;
    }
  }
  box.addEventListener('toggle',load);
  load();
}

export async function pythonCatalogue(root, lessons, parts, pages) {
  root.innerHTML='<article class="plain catalogue"><h1 tabindex="-1">Python experiments</h1><p role="status">Opening the examples…</p></article>';
  const slot=root.firstElementChild;
  try {
    notebook=await import('./notebook.js');
    if (!slot.isConnected) return;
    const focused=slot.contains(document.activeElement);
    root.innerHTML=notebook.catalogue(lessons,parts);
    notebook.connectCell(root,lessons,pages);
    if (focused) root.querySelector('h1').focus({preventScroll:true});
  } catch (error) {
    console.error(error);
    slot.querySelector('p').textContent='The examples didn’t load. Check your connection and reload the page.';
  }
}
