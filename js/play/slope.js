// A slice of the computed loss. Each horizontal position is one candidate change.
// Always include both the old and new points when choosing the vertical scale.
export function terrain({ value, left, right, from, to, start, end, description }) {
  const values = Array.from({ length: 121 }, (_, i) => value(from + (to - from) * i / 120));
  const min = Math.min(...values), span = Math.max(...values) - min || 1;
  const x = t => 24 + 552 * (t - from) / (to - from);
  const y = loss => 148 - 122 * (loss - min) / span;
  const point = t => `${x(t).toFixed(2)} ${y(value(t)).toFixed(2)}`;
  const path = values.map((loss, i) => `${i ? 'L' : 'M'}${(24 + i * 4.6).toFixed(2)} ${y(loss).toFixed(2)}`).join(' ');
  const moved = start !== end;
  const route = moved ? `<path d="M${point(start)} L${point(end)}" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-dasharray="6 6"/>` : '';
  const dot = (t, fill) => `<circle cx="${x(t)}" cy="${y(value(t))}" r="11" fill="${fill}" stroke="var(--fg)" stroke-width="3"/>`;
  return `<figure class="loss-slice"><figcaption>Higher means more loss</figcaption><svg viewBox="0 0 600 172" role="img" aria-label="${description}">
    <path d="${path} L576 172 H24Z" fill="var(--wash)"/>
    <path d="${path}" fill="none" stroke="var(--act)" stroke-width="5" stroke-linecap="round"/>
    ${route}${dot(start, 'var(--card)')}${moved ? dot(end, 'var(--gold)') : ''}
  </svg><div><span>${left}</span><span>${right}</span></div>
  <figcaption><i></i> Start ${moved ? '<i class="arrive"></i> After your step' : '· The weight stayed put'}</figcaption></figure>`;
}
