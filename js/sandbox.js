// Each Python cell gets a fresh WASI command in its own worker. The only
// writable destination is a bounded buffer rendered as text by the page.
export const runtime = '../runtime/python-1c054a4d.wasm';
export const inputLimit = 16384;
const outputLimit = 16384;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function execute(module, source, plan = null) {
  const script = encoder.encode(source);
  if (script.length > inputLimit || script.includes(0)) return { ok: false, text: 'Keep the cell under 16 KB and remove any null characters.' };
  if (plan && encoder.encode(plan.script).length > 65536) return { ok: false, text: 'This example is too long to step through. Use Run or shorten it.' };
  const args = ['micropython', '-c', plan?.script ?? source].map((s) => encoder.encode(s + '\0'));
  const output = new Uint8Array(outputLimit);
  let vm, count = 0, code = 0, traceBytes = 0;
  const frames = [];
  // The recorder writes one framed JSON value to stderr. Keep it separate
  // from the student's print() output and independently bounded.
  function snapshot(bytes) {
    if (bytes[0] !== 30 || bytes.at(-1) !== 31) return false;
    traceBytes += bytes.length;
    if (traceBytes > 524288 || frames.length >= 512) return true;
    try {
      const [line, scope, values] = JSON.parse(decoder.decode(bytes.subarray(1, -1)));
      if (!Number.isInteger(line) || line < 0 || line > plan.lineMap.length || typeof scope !== 'string' ||
          !values || typeof values !== 'object' || Object.values(values).some(v => typeof v !== 'string')) return false;
      frames.push({ line, scope, values, printed: count });
      return true;
    } catch { return false; }
  }
  const exit = new Error('exit');
  const full = new Error('output limit');
  const view = () => new DataView(vm.exports.memory.buffer);
  const put = (ptr, n) => view().setUint32(ptr, n, true);
  const denied = () => 8; // WASI bad file descriptor. No directories are opened.
  const wasi = {
    args_sizes_get(n, size) {
      put(n, args.length);
      put(size, args.reduce((total, a) => total + a.length, 0));
      return 0;
    },
    args_get(ptr, buf) {
      for (const arg of args) {
        put(ptr, buf);
        new Uint8Array(view().buffer, buf, arg.length).set(arg);
        buf += arg.length;
        ptr += 4;
      }
      return 0;
    },
    environ_sizes_get(n, size) { put(n, 0); put(size, 0); return 0; },
    environ_get() { return 0; },
    clock_time_get(id, precision, out) { view().setBigUint64(out, 0n, true); return 0; },
    fd_fdstat_get(fd, out) {
      if (fd < 0 || fd > 2) return denied();
      view().setUint8(out, 2);
      return 0;
    },
    fd_read(fd, vec, n, out) { if (fd !== 0) return denied(); put(out, 0); return 0; },
    fd_write(fd, vec, n, out) {
      if (fd !== 1 && fd !== 2) return denied();
      const mem = view();
      let written = 0;
      for (let i = 0; i < n; i += 1) {
        const pos = mem.getUint32(vec + i * 8, true);
        const size = mem.getUint32(vec + i * 8 + 4, true);
        const bytes = new Uint8Array(mem.buffer, pos, size);
        written += size;
        if (plan && fd === 2 && snapshot(bytes)) continue;
        if (count + size > outputLimit) throw full;
        output.set(bytes, count);
        count += size;
      }
      put(out, written);
      return 0;
    },
    proc_exit(status) { code = status; throw exit; },
    fd_close: denied, fd_prestat_get: denied, fd_prestat_dir_name: denied,
    fd_readdir: denied, fd_seek: denied, fd_sync: denied, path_create_directory: denied,
    path_filestat_get: denied, path_open: denied, path_readlink: denied,
    path_remove_directory: denied, path_rename: denied, path_unlink_file: denied,
    poll_oneoff: denied, sched_yield: denied,
  };
  vm = new WebAssembly.Instance(module, {
    wasi_snapshot_preview1: wasi,
    micropython_wasm: { host_result_cap: () => 0, host_call: () => -1 },
  });
  let message = '';
  try { vm.exports._start(); } catch (e) {
    if (e === full) message = '\nOutput stopped at 16 KB. Try printing fewer lines.';
    else if (e !== exit) message = '\nPython stopped. Check for deep recursion or a large allocation.';
  }
  let text = decoder.decode(output.subarray(0, count)).trimEnd() + message;
  if (!plan) return { ok: !code && !message, text };
  for (const step of frames) step.printed = decoder.decode(output.subarray(0, step.printed)).length;
  if (code) {
    text = text.replace(/(File "<stdin>", line )(\d+)/g, (_, label, num) => label + (plan.lineMap[num] || '?'));
  }
  return { ok: !code && !message, text, frames, truncated: frames.at(-1)?.line !== 0 };
}

if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = async ({ data }) => {
    try {
      const response = await fetch(new URL(runtime, import.meta.url));
      if (!response.ok) throw new Error('Python unavailable');
      const module = await WebAssembly.compile(await response.arrayBuffer());
      self.postMessage({ ready: true });
      self.postMessage(typeof data === 'string' ? execute(module, data) : execute(module, data.source, data.plan));
    } catch {
      self.postMessage({ ok: false, text: 'Couldn’t load Python. Check your connection or download the notebook to run it in Jupyter.' });
    }
  };
}
