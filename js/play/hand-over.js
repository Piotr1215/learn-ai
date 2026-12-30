// Something that a person hands to the model: drag the paper onto the place, or press the place.
export const handOver = (paper, act, words, place = 'The model') => `<div class="hand-over"><div class="word-tile" data-carry>⠿ ${paper}</div><button type="button" class="sort-tray" data-act="${act}" data-value="" data-drop><b>${place}</b><span>${words}</span></button></div>`;
// The controls of a run stand under the thing that is running.
export const controls = (buttons) => (buttons ? `<div class="row">${buttons}</div>` : '');
