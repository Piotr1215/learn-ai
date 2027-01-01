// What the browser remembers about the course: the last lesson, the finished ones and the theme.
// Several tabs share one record. A tab that has been open for a while must not write its old copy over a newer one.
const KEY = 'learn-ai';
export function progress(storage) {
  const kept = { last: null, done: [], dark: null };
  let lost = false; // this browser remembers nothing, so the place lasts as long as the page is open
  const names = (list) => (Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []);
  // A finished lesson stays finished, whichever tab it was finished in.
  const refresh = () => {
    try {
      const saved = JSON.parse(storage().getItem(KEY)) ?? {}, done = [...new Set([...names(saved.done), ...names(kept.done)])];
      if (typeof saved.last==='string' || saved.last===null) kept.last=saved.last;
      if (typeof saved.dark==='boolean' || saved.dark===null) kept.dark=saved.dark;
      kept.done=done;
    } catch { /* private window */ }
    return kept;
  };
  const keep = (change) => {
    refresh();
    Object.assign(kept, change, { done: [...new Set([...kept.done, ...names(change.done)])] });
    try { storage().setItem(KEY, JSON.stringify(kept)); } catch { lost = true; }
  };
  return { kept, keep, refresh, get lost() { return lost; }, set lost(value) { lost = value; } };
}

// Quiz answers and the last lesson share a browser. Each tab has its own model.
export const QUIZ = 'learn-ai-quiz-v1';
export function quizProgress(storage) {
  let original;
  function read() {
    try {
      original=storage().getItem(QUIZ);
      const saved=JSON.parse(original);
      // The earliest version wrote a bare trail. The next one stored the wording flag.
      const moves=Array.isArray(saved) ? saved : saved?.moves;
      const answered=Array.isArray(moves) && moves.some(m=>m?.[0]==='answer');
      const earlier=answered && (Array.isArray(saved) || saved.earlier===true);
      return { moves, edition:earlier || (answered && saved?.version!==2 ? 'previous' : false) };
    } catch { return {}; }
  }
  function save({moves,earlier}, replace=false) {
    try {
      const current=storage().getItem(QUIZ);
      const result=moves.length ? JSON.stringify({moves,earlier:earlier===true,version:earlier==='previous'?1:2}) : null;
      if (current!==original && current!==result && !replace) return 'conflict';
      if (result===null) storage().removeItem(QUIZ);
      else storage().setItem(QUIZ,result);
      original=result;
      return 'saved';
    } catch { return 'unavailable'; }
  }
  return { read, save };
}

// Remember a partly prepared file in this tab. Replay the learner's choices
// with the lesson's own rules. No page text or weights belong in this record.
const DRAFT='learn-ai-collection-v1';
export function fileProgress(storage) {
  function restore(play,data) {
    let moves;
    try { moves=JSON.parse(storage().getItem(DRAFT)); } catch { return; }
    if (!Array.isArray(moves) || moves.length>256) return;
    let state=play.start();
    const past=[];
    for (const move of moves) {
      if (!Array.isArray(move) || move.length!==2 || !move.every(x=>typeof x==='string' && x.length<=32)) return;
      const next=play.act(state,...move,undefined,data);
      if (next===state) return;
      if (move[0]!=='tick') past.push(state);
      state=add(state,next,...move);
    }
    if (state.running) state=add(state,play.act(state,'pause','',undefined,data),'pause');
    return {state,past};
  }
  function add(state,next,name,value='') {
    const trail=state.trail ?? [];
    // Undo can return to a paused version of a running screen.
    const pause=!state.running && (name==='resume') && trail.at(-1)?.[0]!=='pause';
    return {...next,trail:[...trail,...(pause?[['pause','']]:[]),[name,value]]};
  }
  function save(state) {
    try {
      if (state) storage().setItem(DRAFT,JSON.stringify(state.trail ?? []));
      else storage().removeItem(DRAFT);
      return true;
    } catch { return false; }
  }
  return {restore,add,save};
}
