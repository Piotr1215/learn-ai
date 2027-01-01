// Prints an exercise as a reader meets it, screen by screen on the shortest way to the end. Run `make storyboard LESSON=next`.
// It passes no judgement and fails nothing. Read it as somebody who has never seen the lesson, and ask on every screen:
// why am I asked this, what will this button do, what did my answer mean, and which picture do I take with me?
import { along, controls, recordings } from './teaching.mjs';
import { ways } from './ways.mjs';

const plain = (html = '') => html.replace(/<svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>/g, ' [picture: $1] ').replace(/<svg[\s\S]*?<\/svg>/g, ' [picture] ')
  .replace(/<\/(p|div|li|dt|dd|tr|h\d|label|blockquote|section|summary)>|<br>/g, ' / ').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(code)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').replace(/(\s*\/\s*)+/g, ' / ').replace(/^ \/ | \/ $/g, '').trim();
const board = (view) => `${view.board} ${view.below ?? ''} ${view.actions ?? ''}`;

// The shortest way from the first screen to the end: [{ view, state, press }]. The last entry has no press.
// A big lesson can have more screens than we look at. Then this is the way to the furthest step that was reached.
export function walk(play, data, limit = 6000) {
  const start = play.start({}), seen = new Set([JSON.stringify(start)]), queue = [{ state: start }];
  let best = { here: queue[0], at: -1 };
  const back = (here) => {
    const way = [];
    for (let at = here; at; at = at.from) way.unshift({ view: play.draw(at.state, data), state: at.state, press: at.press });
    return way.map(({ view, state }, n) => ({ view, state, press: way[n + 1]?.press }));
  };
  for (let i = 0; i < queue.length && i < limit; i++) {
    const here = queue[i], view = play.draw(here.state, data);
    if (view.done) return back(here);
    if ((view.at ?? 0) > best.at) best = { here, at: view.at ?? 0 };
    for (const press of [...controls(board(view)), ...(view.pulse ? [['tick', '', undefined]] : [])]) {
      const state = play.act(here.state, press[0], press[1], press[2], data), key = JSON.stringify(state);
      if (!seen.has(key)) { seen.add(key); queue.push({ state, from: here, press }); }
    }
  }
  return back(best.here);
}

export function storyboard({ play, slug }, data) {
  return (ways[slug] ? along(play, data, ways[slug]) : walk(play, data)).map(({ view, state, press }, n) => {
    const buttons = [...board(view).matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([, tag, words]) => ({
      act: /data-act="([^"]*)"/.exec(tag)?.[1], value: plain(/data-value="([^"]*)"/.exec(tag)?.[1]), name: /data-name="([^"]*)"/.exec(tag)?.[1], words: plain(words) || plain(/aria-label="([^"]*)"/.exec(tag)?.[1]), off: /\sdisabled\b/.test(tag) }));
    const groups = Map.groupBy(buttons.filter((b) => b.act && !b.off), (b) => `${b.act} ${b.name ?? ''}`), notes = [];
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const before = board(view).split(/<button\b/)[0], said = `${view.goal ?? ''} ${plain(before)} ${view.head} ${plain(view.copy)}`;
      if (!said.includes('?')) notes.push(`no question on the screen for: ${group.map((b) => b.words).join(' | ')}`);
      const silent = group.filter(({ act, value, name, words }) => {
        const after = play.draw(play.act(state, act, value, name, data), data), talk = `${view.goal === after.goal ? '' : after.goal ?? ''} ${after.hint ?? ''} ${after.head} ${plain(after.copy)} ${plain(board(after).replace(/<button\b[\s\S]*?<\/button>/g, ' '))}`;
        return !/\byou(r|’ve|’d)?\b/i.test(talk) && !talk.toLowerCase().includes(words.toLowerCase());
      });
      if (silent.length) notes.push(`the next screen doesn’t mention the choice: ${silent.map((b) => b.words).join(' | ')}`);
    }
    const chosen = press && buttons.find((b) => b.act === press[0] && b.value === press[1] && b.name === press[2]);
    return { n: n + 1, done: Boolean(view.done), goal: plain(view.goal), head: plain(view.head), copy: plain(view.copy), board: plain(view.board), locked: buttons.filter((b) => b.off).map((b) => b.words), press: press && (chosen?.words ?? `${press[0]} = ${press[1]}`), notes };
  });
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { allActivities: course } = await import('../js/course.js'), [slug] = process.argv.slice(2);
  if (slug && !course.some((lesson) => lesson.slug === slug)) {
    console.error(`Unknown lesson: ${slug}`);
    process.exitCode = 1;
  } else {
  for (const lesson of course.filter((x) => !slug || x.slug === slug)) {
    console.log(`\n# ${lesson.slug}: ${lesson.question}`);
    const screens = storyboard(lesson, recordings(lesson.play.needs ?? []));
    for (const s of screens) console.log([`\n${s.n}. ${s.head}`, s.goal && `   task   ${s.goal}`, `   text   ${s.copy}`, `   board  ${s.board}`, s.locked.length && `   grey   ${s.locked.join(' | ')}`, ...s.notes.map((x) => `   ?      ${x}`), s.press && `   → ${s.press}`].filter(Boolean).join('\n'));
    if (!screens.at(-1).done) console.log('\n   The lesson goes on from here. It has more screens than this tool looks at.');
  }
  }
}
