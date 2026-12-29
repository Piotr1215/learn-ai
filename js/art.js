// The drawings: opaque inks, one heavy round stroke, a flat shadow to the lower right, a few short hatch marks.
// They carry no words. Whatever has to be read stands next to them in the page.

const svg = (box, body, kind = '') => `<svg class="art ${kind}" viewBox="0 0 ${box}" aria-hidden="true" focusable="false"><g stroke="var(--press-outline)" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const shape = (d, fill, width = 5) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const line = (d, width = 5) => `<path d="${d}" fill="none" stroke-width="${width}"/>`;
const shadow = (d) => `<path d="${d}" fill="var(--shadow)" stroke="none"/>`;
const ink = { stock: 'var(--press-stock)', tape: 'var(--press-tape)', red: 'var(--press-vermilion)', mint: 'var(--press-mint)', blue: 'var(--press-blue)', shade: 'var(--press-shade)', white: 'var(--press-white)' };

function awning(top, bottom, y1, y2, stripes) {
  const at = ([a, b], i) => a + ((b - a) * i) / stripes;
  const r = (bottom[1] - bottom[0]) / stripes / 2;
  return Array.from({ length: stripes }, (_, i) => {
    const [x1, x2, x3, x4] = [at(top, i), at(top, i + 1), at(bottom, i + 1), at(bottom, i)];
    return shape(`M${x1} ${y1}L${x2} ${y1}L${x3} ${y2}a${r} ${r * 0.8} 0 0 1 ${-2 * r} 0Z`, i % 2 ? ink.stock : ink.blue);
  }).join('');
}

const mug = (x, y) => [
  line(`M${x + 78} ${y + 22}q34 -4 34 22t-36 26`, 11),
  shape(`M${x} ${y}h80l-6 84q-1 8 -10 8h-48q-9 0 -10 -8Z`, ink.red),
  line(`M${x + 14} ${y + 16}l3 40`, 4), line(`M${x + 26} ${y + 16}l1 20`, 4),
  line(`M${x + 24} ${y - 20}q-12 -14 0 -28t0 -28`, 4), line(`M${x + 54} ${y - 20}q-12 -14 0 -28t0 -28`, 4),
].join('');

const parcel = (x, y) => [
  shape(`M${x} ${y + 34}l34 -34h150l30 34v116q0 6 -6 6h-202q-6 0 -6 -6Z`, ink.tape),
  shape(`M${x} ${y + 34}h214`, 'none'),
  shape(`M${x + 88} ${y + 34}l8 -34h28l10 34v48l-12 -9l-12 9l-11 -9l-11 9Z`, ink.stock, 4),
  shape(`M${x + 134} ${y + 100}h58v36h-58Z`, ink.white, 4),
  line(`M${x + 144} ${y + 112}h36`, 4), line(`M${x + 144} ${y + 124}h22`, 4),
  line(`M${x + 16} ${y + 128}l14 -14`, 4), line(`M${x + 16} ${y + 142}l28 -28`, 4),
].join('');

export const shop = () => svg('660 520', [
  shadow('M70 60H556L624 184V470H64V184Z'),
  shape('M92 150H552V432H92Z', ink.stock),
  shape('M116 196H528V400H116Z', ink.mint),
  line('M140 372l44 -44', 4), line('M140 344l22 -22', 4), line('M470 232l34 -34', 4), line('M486 246l18 -18', 4),
  shape('M52 398H596V446q0 8 -8 8H60q-8 0 -8 -8Z', ink.tape),
  line('M76 426h52', 4), line('M144 426h18', 4), line('M500 426h66', 4),
  mug(168, 306), parcel(312, 242),
  awning([104, 540], [44, 604], 46, 166, 7),
  shape('M96 28H548q8 0 8 8v14H88V36q0 -8 8 -8Z', ink.shade),
].join(''), 'shop');

// The same shop with a sign on a string. The word on it is live text in the page.
export const shopWithSign = (side) => `<div class="sign-shop" data-side="${side}">${svg('660 520', [
  shadow('M70 60H556L624 184V470H64V184Z'),
  shape('M92 150H552V432H92Z', ink.stock),
  shape('M116 196H528V400H116Z', ink.mint),
  line('M486 232l24 -24', 4), line('M480 262l34 -34', 4),
  shape('M52 398H596V446q0 8 -8 8H60q-8 0 -8 -8Z', ink.tape),
  line('M76 426h52', 4), line('M144 426h18', 4), line('M500 426h66', 4),
  parcel(300, 242),
  awning([104, 540], [44, 604], 46, 166, 7),
  shape('M96 28H548q8 0 8 8v14H88V36q0 -8 8 -8Z', ink.shade),
].join(''), 'shop')}
  <div class="sign"><i></i><b>${{ open: 'Open', closed: 'Closed' }[side] ?? ''}</b></div>
  <p class="fine">${side === 'edge' ? '' : 'In the draft'}</p></div>`;

export const mark = () => svg('64 64', [
  shape('M24 10h28q3 0 3 3v36q0 3 -3 3H24Z', ink.mint, 4),
  shape('M10 17q0 -3 3 -3h20l12 12v26q0 3 -3 3H13q-3 0 -3 -3Z', ink.stock, 4),
  shape('M33 14v9q0 3 3 3h9Z', ink.tape, 4),
  line('M18 36h18', 4), line('M18 45h11', 4),
].join(''), 'mark');

const small = {
  slip: [shape('M14 14h68v62l-8 -6l-9 6l-8 -6l-9 6l-9 -6l-8 6l-9 -6l-8 6Z', ink.stock), line('M26 32h44'), line('M26 46h30'), shape('M60 40h26v18h-26Z', ink.tape, 4)],
  pieces: [shape('M8 32h26v32H8Z', ink.stock), shape('M38 32h16v32H38Z', ink.tape), shape('M58 32h30v32H58Z', ink.mint), line('M14 48h14', 4), line('M66 48h14', 4)],
  rows: [shape('M12 14h72v18H12Z', ink.stock), shape('M12 38h72v18H12Z', ink.tape), shape('M12 62h72v18H12Z', ink.stock), line('M34 14v18M58 14v18M34 38v18M58 38v18M34 62v18M58 62v18', 4)],
  look: [line('M20 62C24 20 72 20 76 58', 5), line('M44 62C48 40 70 40 74 58', 5), shape('M8 62h22v18H8Z', ink.stock), shape('M36 62h18v18H36Z', ink.mint), shape('M62 62h26v18H62Z', ink.tape)],
  layers: [shape('M20 60l34 -12l30 14l-36 14Z', ink.blue), shape('M18 44l34 -12l30 14l-36 14Z', ink.mint), shape('M16 28l34 -12l30 14l-36 14Z', ink.stock)],
  ticket: [shape('M10 28h76v12a8 8 0 0 0 0 16v12H10V56a8 8 0 0 0 0 -16Z', ink.stock), shape('M10 28h30v40H10V56a8 8 0 0 0 0 -16Z', ink.blue), line('M52 28v40', 4), line('M64 28v40', 4)],
  dial: [shape('M12 66a36 36 0 0 1 72 0Z', ink.stock), line('M48 64L66 38', 6), shape('M8 66h80v12H8Z', ink.red), line('M22 54l5 3M48 38v6M74 54l-5 3', 4)],
  sign: [line('M28 34L48 12L68 34', 4), shape('M12 34h70q3 0 3 3v34q0 3 -3 3H15q-3 0 -3 -3Z', ink.tape), line('M26 50h44'), line('M34 61h26', 4)],
  strip: [shape('M8 34h62v28H8Z', ink.stock), line('M20 48h12M40 48h18', 4), shape('M70 30l20 -6v28l-20 10Z', ink.mint)],
};

export const drawing = (name) => svg('96 90', small[name].join(''), 'small');
