// The cart follows a slice of the actual loss. Its axle is parallel to
// the tangent. The optimiser only needs the gradient at its current point.
const fixed = x => x.toFixed(2);
const cart = `<g stroke="#142f36" stroke-linejoin="round" stroke-width="3">
  <path d="M-39-55H39L34-17H-34Z" fill="#ffbe48"/><path d="M-44-56H44V-49H-44Z" fill="#fff3cd"/>
  <text x="0" y="-24" text-anchor="middle" fill="#142f36" stroke="none" style="font: bold 29px Georgia,serif">is</text>
  <g fill="#fff9df"><circle cx="-24" cy="-9" r="8"/><circle cx="24" cy="-9" r="8"/></g>
  <path d="M-24-9h.1M24-9h.1" stroke-width="6" stroke-linecap="round"/>
</g>`;
const cloud = '<path d="M-120 40C-156 0-127-38-85-39Q-66-113-4-70C46-124 95-50 80-18Q149-9 123 40Z"/>';
const bank = side => `<g transform="translate(${side === 'west' ? 119 : 567} 150)"><g class="fog ${side}" fill="var(--slip)" stroke="var(--edge)" stroke-width="1.5">${cloud}<g transform="translate(${side === 'west' ? 173 : 0} 35) scale(.8)">${cloud}</g></g></g>`;
export function terrain({ value, derivative, left, right, from, to, start, end, description, fog = false }) {
  const values = Array.from({ length: 121 }, (_, i) => value(from + (to - from) * i / 120));
  const min = Math.min(...values), span = Math.max(...values) - min || 1;
  const x = t => 24 + 552 * (t - from) / (to - from);
  const y = loss => 178 - 139 * (loss - min) / span;
  const pose = t => `translate(${fixed(x(t))}px,${fixed(y(value(t)))}px) rotate(${fixed(Math.atan(-derivative(t) * 139 * (to-from) / (span*552))*180/Math.PI)}deg)`;
  const path = values.map((loss, i) => `${i ? 'L' : 'M'}${fixed(24 + i * 4.6)} ${fixed(y(loss))}`).join(' ');
  const moved = start !== end;
  const track = `<path d="${path} L576 202 H24Z" fill="var(--wash)"/><path d="${path}" fill="none" stroke="var(--act)" stroke-width="5" stroke-linecap="round"/>`;
  const local = `<path d="M-76 0H76" stroke="var(--act)" stroke-width="6" stroke-linecap="round" style="transform:${pose(start)}"/>`;
  const mark = moved ? `<circle cx="${fixed(x(start))}" cy="${fixed(y(value(start)))}" r="8" fill="var(--card)" stroke="var(--fg)" stroke-width="3"/>` : '';
  return `<figure class="loss-slice"><figcaption>Higher means more loss</figcaption><svg viewBox="0 0 600 204" role="img" aria-label="${description}">
    ${fog ? local : track}${mark}
    <g class="slope-cart ${moved ? 'coast' : ''}" style="--before:${pose(start)};--middle:${pose((start+end)/2)};--after:${pose(end)}">${cart}</g>
    <g class="${fog ? 'hill-fog' : 'clear-hill'}">${bank('west')}${bank('east')}</g>
  </svg><div><span>${left}</span><span>${right}</span></div>
  <figcaption>${fog ? 'Only the tilt under the wheels is visible.' : moved ? '<i></i> Start · the cart shows your new setting' : 'You kept the weight where it was.'}</figcaption></figure>`;
}
