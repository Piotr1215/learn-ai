// An old floor has holes. The reader fills them so that nobody sees the repair, and then an old drawing turns up.
// Where a pattern ran on, the filling is right. Where nothing could tell what was there, it looks just as good and is made up.
import { choice, go, look } from '../kit.js';

const path = ['Hide the holes', 'Fill the sail', 'Mark what you trust', 'Repair it honestly'];
export const COLS = 10, ROWS = 12;
export const stones = { k: 'Dark', r: 'Red', c: 'Cream', g: 'Gold', b: 'Blue', l: 'Light blue' };
export const parts = {
  border: { name: 'The border', cells: ['3-9', '4-9', '5-9'] },
  sea: { name: 'The sea', cells: ['9-6', '9-7', '10-6', '10-7'] },
  sail: { name: 'The sign on the sail', cells: ['3-3', '3-4', '3-5', '4-3', '4-4', '4-5', '5-3', '5-4', '5-5'] },
  flag: { name: 'The flag', cells: ['1-5', '1-6'] },
};
const ids = Object.keys(parts), early = ['border', 'sea'], late = ['sail', 'flag'];
const partOf = (cell) => ids.find((id) => parts[id].cells.includes(cell));
const bird = { '3-3': 'c', '3-4': 'g', '3-5': 'r', '4-3': 'c', '4-4': 'c', '4-5': 'r', '5-3': 'r', '5-4': 'g', '5-5': 'r' };
// What the floor looked like once. Nobody knows the flag, so this returns nothing for it.
export function original(r, c) {
  if (r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1) return (r + c) % 2 ? 'r' : 'k';
  const cell = `${r}-${c}`;
  if (parts.flag.cells.includes(cell)) return undefined;
  if (bird[cell]) return bird[cell];
  if (r === 1) return c === 4 ? 'k' : 'c';
  if (r <= 6) return c >= 2 && c <= 6 ? 'r' : 'c';
  if (r === 7) return c <= 7 ? 'k' : 'c';
  if (r === 8 && c >= 2 && c <= 6) return 'k';
  return (c + 2 * r) % 4 < 2 ? 'b' : 'l';
}
// Whole pieces of a pattern, cut the right way and shifted by one stone. A pattern can be carried on in one go.
export const pieces = {
  darkends: { of: 'border', name: 'A strip with dark ends', stones: ['k', 'r', 'k'] },
  redends: { of: 'border', name: 'A strip with red ends', stones: ['r', 'k', 'r'] },
  waves: { of: 'sea', name: 'Waves with the dark blue on top', stones: ['b', 'b', 'l', 'l'] },
  turned: { of: 'sea', name: 'Waves with the light blue on top', stones: ['l', 'l', 'b', 'b'] },
};
const was = (cell) => original(...cell.split('-').map(Number));
const filled = (s, list) => list.every((id) => parts[id].cells.every((cell) => s.laid[cell]));
export const right = (s, id) => parts[id].cells.every((cell) => s.laid[cell] === was(cell));
const matches = (s) => early.every((id) => right(s, id));
// Each stone lies a little askew, always in the same way, so that the floor doesn’t look printed.
const askew = (r, c) => `--turn:${((r * 7 + c * 13) % 7) - 3}deg;--late:${((r * 5 + c * 3) % 9) * 40}ms`;
const at = (r, c) => `--r:${r};--c:${c}`;

function box(id) {
  const [rows, cols] = [0, 1].map((i) => parts[id].cells.map((cell) => Number(cell.split('-')[i])));
  return `${at(Math.min(...rows), Math.min(...cols))};--h:${Math.max(...rows) - Math.min(...rows) + 1};--w:${Math.max(...cols) - Math.min(...cols) + 1}`;
}
const all = Array.from({ length: ROWS * COLS }, (_, i) => [Math.floor(i / COLS), i % COLS]);
function floor(s, { open = [], marks } = {}) {
  const stone = ([r, c]) => {
    const cell = `${r}-${c}`, id = partOf(cell);
    if (!id) return `<i class="tile ${original(r, c)}" style="${at(r, c)};${askew(r, c)}"></i>`;
    const bare = s.bare.includes(id), on = bare ? '' : s.laid[cell], look = `tile ${on ? `${on} laid` : bare ? 'plaster' : 'empty'}`;
    if (!open.includes(id)) return `<i class="${look}" style="${at(r, c)};${askew(r, c)}"></i>`;
    if (s.at === 0) return `<i class="${look}" style="${at(r, c)};${askew(r, c)}"></i>`;
    return `<button type="button" class="${look}" style="${at(r, c)};${askew(r, c)}" data-drop="stone" data-act="lay" data-value="${cell}" aria-label="${parts[id].name}, row ${r + 1}, place ${c + 1}: ${on ? stones[on] : 'empty'}. Lay the chosen stone"></button>`;
  };
  return `<div class="mosaic">${all.map(stone).join('')}${marks ?? ''}</div>`;
}
const drawing = `<div class="archive-drawing"><div class="mosaic sketch" role="img" aria-label="An old drawing of the floor. The sail has a small cream bird with a golden beak. The corner with the flag is torn off.">${all.map(([r, c]) => `<i class="tile ${original(r, c) ?? 'torn'}" style="${at(r, c)}"></i>`).join('')}</div></div>`;
// For a screen reader: what is still open and which stone is in the hand.
const open = (s, list) => `<p class="sr" role="status">${list.map((id) => { const n = parts[id].cells.filter((cell) => !s.laid[cell]).length; return `${parts[id].name}: ${n ? `${n} empty` : 'filled'}.`; }).join(' ')} In your hand: ${s.at ? stones[s.stone].toLowerCase() : s.piece ? pieces[s.piece].name.toLowerCase() : 'nothing'}.</p>`;
const cut = (s) => `<div class="shards" role="group" aria-label="Pieces">${Object.entries(pieces).map(([id, { of, name, stones: list }]) => `<button type="button" class="shard ${of}" data-carry="fragment" data-act="piece" data-value="${id}" aria-pressed="${s.piece === id}" aria-label="${name}">${list.map((x) => `<i class="tile ${x}"></i>`).join('')}</button>`).join('')}</div>`;
const hole = (s) => early.map((id) => `<button type="button" class="patch" style="${box(id)}" data-drop="fragment" data-act="fit" data-value="${id}" aria-label="${parts[id].name}. ${id === 'border' ? 'Red and dark stones alternate. Red is just above the gap.' : 'The top row of the gap alternates pairs of dark blue and light blue. It ends in two light blue stones just before the gap.'} Lay the chosen piece here"></button>`).join('');
const tray = (s) => `<div class="stones" role="group" aria-label="Stones">${Object.entries(stones).map(([id, name]) => `<button type="button" class="stone" data-carry="stone" data-act="stone" data-value="${id}" aria-pressed="${s.stone === id}"><i class="tile ${id}"></i><span class="sr">${name}</span></button>`).join('')}</div>`;

function pattern(s) {
  const full = filled(s, early), ok = matches(s);
  return { goal: 'Fill the holes in the border and the sea so that nobody can see your repair.',
    board: look(floor(s, { marks: ok ? '' : hole(s) }) + open(s, early) + (ok ? '' : cut(s))) + (ok ? go('step', '1', 'Go on to the sail') : ''),
    hint: 'Play the part of a model filling in gaps', head: ok ? 'The holes are gone.' : full ? 'Something still catches the eye.' : 'Which piece goes where?',
    copy: ok ? '<p>Nobody told you the colours. You looked at the stones around each hole and carried on in the same way.</p>' : full ? '<p>Look at the stones next to your repair. Where does the pattern break? Lay the other piece over it.</p>' : s.wrong ? '<p>That piece has the wrong shape for this gap. Look at the outline.</p>' : s.piece ? `<p>${pieces[s.piece].name} is selected. Where does its pattern continue? Tap a dashed gap to lay it there.</p>` : '<p>Drag a piece onto a dashed gap, or choose it and tap the gap. If it looks out of place, lay another piece over it.</p>' };
}

function sail(s) {
  const full = filled(s, late);
  return { goal: 'The museum opens tomorrow. Design a symbol for the sail and fill the flag at the top. Leave no gaps.',
    board: look(floor(s, { open: late }) + open(s, late) + tray(s)) + (full ? go('step', '2', 'Step back and look') : ''),
    hint: 'No pattern runs through these holes', head: full ? 'No hole is left.' : 'What was on the sail?',
    copy: full ? '<p>Your sign lies there as firmly as the rest of the floor. Change it if you like, or step back.</p>' : '<p>Choose a colour and touch the empty sail. That fills the background. Draw a symbol with other stones, then paint the flag above it. There’s no record of either one in front of you.</p>' };
}

function swear(s) {
  const seal = (id) => `<button type="button" class="seal" style="${box(id)}" data-act="seal" data-value="${id}" aria-pressed="${s.sealed.includes(id)}" aria-label="${parts[id].name}"></button>`;
  if (!s.found) return { goal: '“Did it really look like that?” Put a seal on each repair you’re prepared to vouch for.',
    board: look(floor(s, { marks: ids.map(seal).join('') })) + go('unroll', 'drawing', 'Unroll an old drawing of the floor'),
    hint: 'The visitor sees a floor without holes', head: 'Which parts can you vouch for?',
    copy: '<p>All four repairs look finished. Tap the parts you trust. You can leave them all unmarked. Then compare your work with a drawing found in the attic.</p>' };
  const swore = s.sealed.includes('sail');
  return { goal: 'Compare your floor with the drawing.',
    board: look(`<div class="compared">${floor(s)}${drawing}</div>`) + go('step', '3', 'Repair it once more'),
    hint: 'The drawing is older than the holes', head: 'It was a small bird.',
    copy: `<p>The border and the sea are as you laid them. ${right(s, 'sail') ? 'You even laid the same bird, by luck.' : 'The sign on the sail was something else.'} ${swore ? 'You had put your seal on it.' : 'You had left your seal off it.'} The finish alone couldn’t tell a visitor which bits you invented.</p><p>${s.sealed.includes('flag') ? 'You vouched for the flag. But the drawing is torn there, so it can’t confirm your choice.' : 'You left the flag unmarked. The drawing is torn there. What can we honestly put in that space?'}</p>` };
}

const tools = { drawing: 'The old drawing', plaster: 'Bare plaster' };
function honest(s) {
  const good = right(s, 'sail') && !s.bare.includes('sail') && s.bare.includes('flag') && early.every((id) => !s.bare.includes(id));
  if (good) return { goal: 'The sail has a source. The bare patch marks the missing evidence.', done: true,
    board: look(`<div class="compared">${floor(s)}${drawing}</div>`), hint: 'The floor is an answer. You were the model', head: 'Now the floor says what it doesn’t know.',
    copy: '<p><b>A model predicts a piece that fits the surrounding text.</b> Just as the flag looked finished, a made-up detail can read as smoothly as a fact. That’s a hallucination.</p><p>Think of a hotel’s phone number. The spacing follows a pattern like the border. The exact digits need a source like the drawing. Without one, “I don’t know” leaves the gap visible.</p>' };
  const [id, tool] = s.last, said = {
    'sail drawing': ['The bird is back.', 'This time you copied it from something. You could show the visitor where it came from.'],
    'flag drawing': ['The drawing is torn there.', 'It can’t tell you anything about the flag. So what can you honestly leave in that place?'],
    'flag plaster': ['Everybody can see this gap.', 'It’s less pretty than your flag, and it’s true: nobody knows.'],
    'sail plaster': ['Honest, but you could do more.', 'You have a drawing of this part.'],
  }[`${id} ${tool}`] ?? (tool === 'plaster' ? ['You did know this part.', 'The pattern showed you what belongs here. The drawing agrees, so you can put the stones back with it.'] : tool ? ['It’s the same as before.', 'The drawing agrees with what you had laid.'] : s.tool === 'plaster' ? ['Where does the floor have to stay bare?', 'Press a part, and your stones come out. Plain plaster shows that something is missing there.'] : ['What stays, and what has to go?', 'Press a part of the floor to copy it from the drawing. Or take the plaster, if a place should stay bare.']);
  const patch = (x) => `<button type="button" class="patch" style="${box(x)}" data-act="mend" data-value="${x}" aria-label="${parts[x].name}. Use here: ${tools[s.tool].toLowerCase()}"></button>`;
  return { goal: 'Copy what the drawing shows. Use bare plaster where the evidence runs out.',
    board: look(`<div class="compared">${floor(s, { marks: ids.map(patch).join('') })}${drawing}</div><div class="row">${Object.entries(tools).map(([x, words]) => choice('tool', x, words, { on: s.tool === x })).join('')}</div>`),
    hint: 'The drawing, or bare plaster', head: said[0], copy: `<p>${said[1]}</p>` };
}

export const sure = {
  needs: [],
  puzzle: [{ commit: ['unroll'], reveals: [{ text: 'It was a small bird', invented: true }] }],
  start: () => ({ at: 0, piece: '', wrong: false, stone: 'g', laid: {}, sealed: [], found: false, tool: 'drawing', bare: [], last: [] }),
  act(s, act, value, which) {
    if (s.at === 0 && act === 'fit' && early.includes(value) && Object.hasOwn(pieces,which)) s = { ...s, piece:which };
    if (s.at === 1 && act === 'lay' && late.includes(partOf(value)) && Object.hasOwn(stones,which)) s = { ...s, stone:which };
    const known = ids.includes(value);
    if (act === 'piece' && s.at === 0 && Object.hasOwn(pieces, value) && value !== s.piece) return { ...s, piece: value, wrong: false };
    if (act === 'fit' && s.at === 0 && early.includes(value) && s.piece) {
      const { of, stones: list } = pieces[s.piece];
      return of === value ? { ...s, wrong: false, laid: { ...s.laid, ...Object.fromEntries(parts[value].cells.map((cell, i) => [cell, list[i]])) } } : { ...s, wrong: true };
    }
    if (act === 'stone' && s.at === 1 && Object.hasOwn(stones, value) && value !== s.stone) return { ...s, stone: value };
    if (act === 'lay' && s.at === 1 && late.includes(partOf(value)) && s.laid[value] !== s.stone) {
      // The first stone lays the ground of the whole part. After that every stone is laid by hand.
      const { cells } = parts[partOf(value)], first = cells.every((cell) => !s.laid[cell]);
      return { ...s, laid: { ...s.laid, ...Object.fromEntries((first ? cells : [value]).map((cell) => [cell, s.stone])) } };
    }
    if (act === 'step' && ((value === '1' && s.at === 0 && matches(s)) || (value === '2' && s.at === 1 && filled(s, late)) || (value === '3' && s.at === 2 && s.found))) return { ...s, at: s.at + 1 };
    if (act === 'seal' && s.at === 2 && !s.found && known) return { ...s, sealed: ids.filter((id) => s.sealed.includes(id) !== (id === value)) };
    if (act === 'unroll' && s.at === 2 && !s.found && value === 'drawing') return { ...s, found: true };
    if (act === 'tool' && s.at === 3 && Object.hasOwn(tools, value) && value !== s.tool) return { ...s, tool: value, last: [] };
    if (act === 'mend' && s.at === 3 && known) {
      const last = [value, s.tool];
      if (s.tool === 'plaster') return { ...s, last, bare: ids.filter((id) => id === value || s.bare.includes(id)) };
      if (value === 'flag') return { ...s, last };
      return { ...s, last, bare: s.bare.filter((id) => id !== value), laid: { ...s.laid, ...Object.fromEntries(parts[value].cells.map((cell) => [cell, was(cell)])) } };
    }
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[pattern, sail, swear, honest][s.at](s) }; },
  tell(s) { const view = sure.draw(s); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
