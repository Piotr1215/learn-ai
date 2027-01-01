// The homepage only needs the stage list and this tab’s progress. A direct
// lesson link goes straight to app.js without waiting for this module.
import { startPage, dark, toggleTheme } from './session.js';

export async function entrance() {
  if (document.readyState==='loading') await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
  const main=document.querySelector('main');
  const atHome=()=>['','#home','#content'].includes(location.hash);
  if (!atHome()) return import('./app.js');
  main.innerHTML=startPage();
  dark(document.documentElement.classList.contains('dark'));
  if(location.hash==='#home') main.querySelector('h1').focus({preventScroll:true});
  const handover=new AbortController(), options={signal:handover.signal};
  document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();},options);
  // Follow intent. A keyboard focus or pointer over a lesson is enough to
  // fetch its code in parallel with the reader, without running a lesson.
  function prepare(link) {
    const slug=link?.hash?.slice(1);
    if (!slug || slug==='home') return;
    import('./outline.js').then(({allActivities,activate})=>{
      const lesson=allActivities.find(item=>item.slug===slug);
      if (lesson) return activate(lesson);
    }).catch(()=>{}); // The regular route shows an error on an unsuccessful load.
  }
  for (const event of ['pointerover','focusin']) {
    main.addEventListener(event,e=>prepare(e.target.closest('a')),options);
  }
  let pending;
  async function enter(panel) {
    const destination=location.hash;
    if (pending) return;
    const note=document.createElement('p');
    note.className='navigation-note';
    note.setAttribute('role','status');
    note.textContent=panel?'Opening the course menu…':'Opening the next page…';
    const link=[...main.querySelectorAll('a')].find(a=>a.hash===destination);
    prepare(link);
    if (link) link.after(note);
    else main.prepend(note);
    main.setAttribute('aria-busy','true');
    try {
      pending=import('./app.js');
      const reader=await pending;
      handover.abort();
      if(panel && destination===location.hash) reader.show(panel);
    } catch (error) {
      console.error(error);
      main.innerHTML='<div class="plain"><h1>The course didn’t load</h1><p>Check your connection and reload this page.</p></div>';
    } finally { main.removeAttribute('aria-busy'); }
  }
  document.querySelector('[data-go=help]').disabled=false;
  document.querySelector('header').addEventListener('click',event=>{
    const action=event.target.closest('button')?.dataset.go;
    if (action==='theme') toggleTheme();
    else if(action) enter(action);
  },options);
  addEventListener('hashchange',()=>{ if(!atHome()) enter(); },options);
}
