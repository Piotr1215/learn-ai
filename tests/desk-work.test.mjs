import test from 'node:test';
import assert from 'node:assert/strict';
import { tools as toolLesson } from '../js/lessons/part7.js';

test('a chat claim cannot establish that a search ran or was requested', () => {
  const { options } = toolLesson.check;
  assert.deepEqual(options.filter(x=>x.right).map(x=>x.say),['The chat claimed to have searched.']);
});
