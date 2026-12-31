// The loss of one real prediction, drawn against one weight. The part between `low` and `high` is what the reader has explored.
const LEFT = 30, RIGHT = 470, TOP = 22, FLOOR = 196;
export const REACH = 3; // how far the weight may move from where it was
export function chart({ curve, now }, { low = 0, high = 0, at = 0, line = false, covered = false, after = null } = {}) {
  const most = Math.max(...curve.map((p) => p.loss), 1e-9) * 1.06;
  const x = (d) => (LEFT + RIGHT) / 2 + (d / REACH) * ((RIGHT - LEFT) / 2 - 12), y = (loss) => FLOOR - (Math.min(loss, most) / most) * (FLOOR - TOP);
  const path = (list) => list.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)} ${y(p.loss).toFixed(1)}`).join('');
  const seen = curve.filter((p) => p.d >= low - 1e-9 && p.d <= high + 1e-9), here = curve.find((p) => Math.abs(p.d - at) < 1e-9) ?? now;
  // The slope at the original weight, as a short straight line through it.
  const run = 0.85, tangent = `M${x(-run)} ${y(now.loss - run * now.slope)}L${x(run)} ${y(now.loss + run * now.slope)}`;
  const dot = (cls, p, r = 10) => `<circle class="${cls}" cx="${x(p.d).toFixed(1)}" cy="${y(p.loss).toFixed(1)}" r="${r}"/>`;
  return `<figure class="one-weight"><figcaption>Higher means more loss</figcaption>
    <svg viewBox="0 0 500 206" aria-hidden="true">
      <path class="axis" d="M${LEFT} ${TOP - 10}V${FLOOR}H${RIGHT}"/><path class="origin" d="M${x(0)} ${TOP - 6}V${FLOOR}"/>
      ${covered || seen.length < 2 ? '' : `<path class="curve" d="${path(seen)}"/>`}
      ${line ? `<path class="tangent" d="${tangent}"/>` : ''}
      ${after ? `<path class="stride" d="M${x(0)} ${y(now.loss)}L${x(after.d).toFixed(1)} ${y(after.loss).toFixed(1)}"/>` : ''}
      ${dot('start', now)}${at ? dot('moved', here) : ''}
      ${after ? `<path class="kept" transform="translate(${x(after.d).toFixed(1)} ${y(after.loss).toFixed(1)})" d="M0-15 15 0 0 15-15 0Z"/>` : ''}
    </svg>
    <div class="one-weight-ends"><span>Smaller weight</span><span>Original</span><span>Larger weight</span></div></figure>`;
}
