import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { replies } from '../js/play/part6.js';

const folders = JSON.parse(readFileSync(new URL('../data/folders.json', import.meta.url)));

test('each folder move selects its recorded answer and can be reversed', () => {
  for (let n = 0; n < 16; n++) {
    const folder = n.toString(2).padStart(4, '0');
    for (let i = 0; i < 4; i++) {
      const bit = Number(folder[i]);
      const state = Object.freeze({ ...replies.start(), folder, selected: i });
      const view = replies.draw(state, { folders });
      const carried = i === 3 && bit === 1 ? folders.samples[i][bit][1][1] : folders.samples[i][1 - bit][1][1];
      assert.match(view.board, /class="reply-paper" data-carry/);
      assert.ok(view.board.includes(escape(carried)), `${folder} ${i}: carried example`);
      assert.ok(view.board.includes(`data-act="example" data-value="${i}:${1 - bit}" data-drop`));
      assert.ok(view.board.includes(escape(folders.folders[folder].answers[i].text)), `${folder} ${i}: original answer`);
      assert.equal(view.actions, '');
      const moved = replies.act(state, 'example', `${i}:${1 - bit}`);
      const expected = [...folder].map((x, j) => j === i ? String(1 - bit) : x).join('');
      assert.equal(moved.folder, expected);
      assert.ok(replies.draw(moved, { folders }).board.includes(escape(folders.folders[expected].answers[i].text)), `${folder} ${i}: moved answer`);
      assert.equal(replies.act(moved, 'example', `${i}:${bit}`).folder, folder);
      assert.equal(state.folder, folder);
    }
  }
});

test('thank-you examples move into and out of the folder', () => {
  const empty = { ...replies.start(), selected: 3 };
  const v = replies.draw(empty, { folders });
  assert.match(v.board, /No thank-you examples are in the folder/);
  assert.match(v.board, /Training folder/);
  const full = replies.act(empty, 'example', '3:1');
  const next = replies.draw(full, { folders });
  assert.match(next.board, /class="reply-held" role="group"/);
  assert.match(next.board, /One of 12 replies in the folder/);
  assert.match(next.board, /Outside the folder/);
  assert.match(next.board, /Drop, tap or press Enter to remove/);
  assert.equal(replies.act(full, 'example', '3:0').folder, '0000');
});
