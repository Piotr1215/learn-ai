// The drawings: opaque inks, one heavy round stroke, a flat shadow to the lower right, a few short hatch marks.
// They carry no words. Whatever has to be read stands next to them in the page.

const svg = (box, body, kind = '') => `<svg class="art ${kind}" viewBox="0 0 ${box}" aria-hidden="true" focusable="false"><g stroke="var(--press-outline)" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const shape = (d, fill, width = 5) => `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
const line = (d, width = 5) => `<path d="${d}" fill="none" stroke-width="${width}"/>`;
const ink = { stock: 'var(--press-stock)', tape: 'var(--press-tape)', red: 'var(--press-vermilion)', mint: 'var(--press-mint)', blue: 'var(--press-blue)' };

// The shop of the customer note. The sign on the door shows what the note says, and hangs edge on until then.
export const shop = (side = 'edge') => `<svg class="art shop" viewBox="0 0 460 358" aria-hidden="true" focusable="false">
  <defs>
  <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.55" fill="#356aca" opacity=".42"/></pattern>
  <path id="stripe" d="M0 0h44l4 55v7a24 22 0 0 1-48 0V55Z"/>
  </defs>
  <path fill="url(#dots)" d="M22 248Q-8 113 140 44T400 99Q485 201 416 283T118 332Z"/>
  <g stroke="#142f36" stroke-linejoin="round" stroke-linecap="round" stroke-width="4">
  <path fill="#142f36" d="M64 317q188-19 357-1l-44 10H92z"/>
  <path fill="#96d7c2" d="M78 80h302v229H78z"/>
  <path fill="#fff9df" d="M64 62h300v245H64z"/>
  <path fill="#ffbe48" d="M59 288h311v20H59z"/>
  <path fill="#96d7c2" d="M83 135h148v133H83z"/>
  <path fill="#356aca" d="M248 135h94v153h-94z"/>
  <path fill="#fff9df" d="M264 151h62v83h-62z"/>
  <path stroke="#fff9df" stroke-width="7" d="m96 172 20-19m-18 40 38-37"/>
  <path stroke="#96d7c2" stroke-width="6" d="m276 183 20-21m-19 40 38-37"/>
  <path fill="#ffbe48" d="M259 252a5 5 0 1 0 10 0 5 5 0 1 0-10 0Z"/>
  <path fill="#224885" d="M48 98h337l-25-57H82z"/>
  <g transform="translate(49 41)"><path fill="#356aca" d="M33 0h45L48 55v7A24 22 0 0 1 0 62v-7Z"/>
  <path fill="#fff9df" d="M78 0h39L96 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="#356aca" d="M117 0h40l-13 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="#fff9df" d="M157 0h40l-5 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="#356aca" d="M197 0h40l3 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="#fff9df" d="M237 0h40l11 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="#356aca" d="M277 0h35l24 55v7a24 22 0 0 1-48 0v-7Z"/>
  <path fill="none" d="M0 55h336"/></g>
  <rect x="76" y="30" width="289" height="14" rx="6" fill="#ee6a3f"/>
  <path fill="#ee6a3f" d="M114 192h59v35q0 26-30 26t-29-26Z"/>
  <path d="M174 201q24-8 24 10t-24 18" stroke-width="8" fill="none"/>
  <path stroke="#fff9df" stroke-width="5" d="M125 204v19"/>
  <path fill="#ffbe48" d="M77 256h158v14H77z"/>
  <g transform="translate(362 145) rotate(5)"><path fill="none" d="M-25 37 15 0l44 37"/><circle cx="15" cy="0" r="4" fill="#142f36"/>
  ${side === "edge" ? "<path d=\"M-34 34H66v11H-34Z\" fill=\"#ffbe48\"/>" : `<g><rect x="-35" y="31" width="102" height="50" rx="9" fill="#ffbe48"/><text x="16" y="64">${side === "open" ? "Open" : "Closed"}</text></g>`}</g>
  <g transform="translate(12 265) rotate(-6)">
  <path d="M0 0 47-17l79 5 1 55-42 17L0 54Z" fill="#ee6a3f"/>
  <path d="M0 0 86 5l40-17-79-5Z" fill="#fff9df"/><path d="m0 0 86 5-1 55L0 54Z" fill="#ffbe48"/>
  <path d="m30 2 44-17 20 1L51 3v26l-21-2z" fill="#96d7c2"/>
  <path d="m56 46 16 1m-15-9 13 1" stroke-width="3"/></g>
  <path stroke="#ee6a3f" stroke-width="6" d="m402 51 18-21m-11 38 25-5M55 32 41 16"/>
  </g>
</svg>`;

export const mark = () => `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true"><g stroke="#142f36" stroke-width="2.8" stroke-linejoin="round"><path fill="#356aca" d="M5 10 32 4l8 32-27 6z"/><path fill="#ffbe48" d="m18 7 19 3 6 9-5 25-26-5z"/><path fill="#fff9df" d="m37 10-2 8 8 1"/><path d="m21 23 13 2m-14 5 9 2"/></g></svg>`;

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
