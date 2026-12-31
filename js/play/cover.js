// The recorded pages of made-up words. The lesson on heads uses them, and the reading of the attention lesson quotes them.
export const page = (data, text) => data['look-back'].pages.find((x) => x.text === text);
export const partner = ({ words }) => words[words.indexOf(words.at(-1)) + 1];
export const wrote = ({ writes }) => /^\s*([^\s.]+)/.exec(writes)?.[1] ?? 'a full stop';
export const needed = (item) => item.words.map((_, i) => i).filter((i) => item.covered[i] && wrote(item.covered[i]) !== item.answer);
