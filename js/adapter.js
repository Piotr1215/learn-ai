// A rank-one update to just the Yes and No rows of Qwen's output projection.
// Frozen inputs are previous runs of the model on the exact messages in the lesson.
const rows = new WeakMap();
const norm = 150; // fixed scale for optimisation, absorbed into down on export

export function vector(message) {
  if (rows.has(message)) return rows.get(message);
  const bytes = Uint8Array.from(atob(message.row), c => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  if (bytes.length !== 4096) throw new RangeError('Expected 1,024 float32 values.');
  const row = Float64Array.from({ length: 1024 }, (_, i) => view.getFloat32(i * 4, true));
  rows.set(message, row);
  return row;
}

const dot = (a, b) => {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += a[i] * b[i];
  return total;
};

const sigmoid = (x) => 1 / (1 + Math.exp(-x));
export function scoreMail(message, adapter) {
  const [yes, no] = message.base;
  const original = yes - no;
  const change = adapter ? dot(vector(message), adapter.down) * (adapter.up[0] - adapter.up[1]) : 0;
  const chance = sigmoid(original + change);
  return { original, change, chance, first: chance > 0.5 };
}

// Same starting point on every run so changing a label is a controlled experiment.
// Only the two output factors start at zero. Starting both tables at zero would
// leave each one's gradient at zero too.
function seed(size) {
  let n = 28;
  return Float64Array.from({ length: size }, () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return (n / 4294967296 - 0.5) * 0.034;
  });
}

// Values at the start of training, in the same scale as the exported factors.
export function initialFactors(size) {
  return { down: Array.from(seed(size), n => n / norm), up: [0, 0] };
}

// Full-batch binary cross entropy. Every example contributes to both gradients
// before a single AdamW update changes the two factors together.
export function trainInbox(inbox, ids, flags, steps = 200) {
  if (!ids.length || new Set(ids).size !== ids.length) throw new RangeError('Give each training message one label.');
  const inputs = ids.map(i => ({
    row: vector(inbox.messages[i]).map(v => v / norm),
    base: inbox.messages[i].base[0] - inbox.messages[i].base[1],
    target: Number(flags.includes(i)),
  }));
  const size = inbox.width;
  const w = new Float64Array(size + 2);
  const down = w.subarray(0, size);
  down.set(seed(size));
  const up = w.subarray(size);
  const m = new Float64Array(w.length), v = new Float64Array(w.length), grad = new Float64Array(w.length);
  const trace = [];
  for (let step = 0; step <= steps; step++) {
    grad.fill(0);
    let loss = 0, right = 0;
    for (const { row, target, base } of inputs) {
      const narrow = dot(row, down);
      const margin = base + narrow * (up[0] - up[1]);
      const error = (sigmoid(margin) - target) / inputs.length;
      loss += Math.log1p(Math.exp(-Math.abs(margin))) + Math.max(0, margin) - target * margin;
      if ((margin > 0) === Boolean(target)) right++;
      const amount = (up[0] - up[1]) * error;
      for (let j = 0; j < size; j++) grad[j] += row[j] * amount;
      grad[size] += error * narrow;
      grad[size + 1] -= error * narrow;
    }
    trace.push({ loss: loss / inputs.length, right });
    if (step === steps) break;
    const c1 = 1 - 0.9 ** (step + 1), c2 = 1 - 0.999 ** (step + 1);
    for (let j = 0; j < w.length; j++) {
      m[j] = 0.9 * m[j] + 0.1 * grad[j];
      v[j] = 0.999 * v[j] + 0.001 * grad[j] ** 2;
      w[j] = w[j] * (1 - 0.02 * 0.01) - 0.02 * (m[j] / c1) / (Math.sqrt(v[j] / c2) + 1e-8);
    }
  }
  const { model, revision, tokens, prompt } = inbox;
  const adapter = { model, revision, prompt, tokens, rank: 1, down: Array.from(down, n => n / norm), up: Array.from(up) };
  return { adapter, trace };
}
