// The sums of js/tiny.js for a wide model, in 32-bit WebAssembly SIMD. The order of adding is fixed and relaxed SIMD stays out,
// so every browser rounds alike. After a change: node tools/kernel.mjs
#![no_std]
#![allow(static_mut_refs)]
use core::arch::wasm32::*;
#[panic_handler] fn panic(_: &core::panic::PanicInfo) -> ! { unreachable() }
const L: usize = 11;
struct M { s: usize, v: usize, vp: usize, p: usize, w: *mut f32, g: *mut f32, m: *mut f32, z: *mut f32, ids: *mut i32, goal: *mut i32, pos: *mut i32, line: *mut i32, part: *mut f32, t: *mut f32, looks: *mut f32, n: usize, h: usize, u: *mut f32 }
static mut Q: M = M { s: 0, v: 0, vp: 0, p: 0, w: 0 as _, g: 0 as _, m: 0 as _, z: 0 as _, ids: 0 as _, goal: 0 as _, pos: 0 as _, line: 0 as _, part: 0 as _, t: 0 as _, looks: 0 as _, n: 0, h: 0, u: 0 as _ };
// Tables one after the other: word V*S, place L*S, ask S*S, offer S*S, give S*S, say S*vp. Then up S*h and down h*S, for a layer of `h` neurons,
// or nothing when `h` is 0. `n` is the most words in one batch.
#[no_mangle] pub unsafe extern "C" fn setup(base: usize, s: usize, v: usize, n: usize, h: usize) -> usize {
    let vp = (v + 7) & !7; let p = v * s + L * s + 3 * s * s + s * vp + 2 * s * h; let mut a = (base + 63) & !63;
    let mut take = |x: usize| { let r = a; a = (a + x * 4 + 63) & !63; r };
    Q = M { s, v, vp, p, w: take(p) as _, g: take(p) as _, m: take(p) as _, z: take(p) as _, ids: take(n) as _, goal: take(n) as _, pos: take(n) as _, line: take(n) as _, part: take(n) as _, t: take(n * s * 10 + 2 * n * vp) as _, looks: take(n * L) as _, n, h, u: take(2 * n * h + 2 * n * s) as _ };
    a
}
#[no_mangle] pub unsafe extern "C" fn at(i: usize) -> usize { match i { 0 => Q.w as usize, 1 => Q.g as usize, 2 => Q.m as usize, 3 => Q.z as usize, 4 => Q.ids as usize, 5 => Q.goal as usize, 6 => Q.pos as usize, 7 => Q.line as usize, 8 => Q.part as usize, 9 => Q.t.add(Q.n * Q.s * 10) as usize, 10 => Q.looks as usize, _ => Q.p } }
#[inline(always)] unsafe fn ld(p: *const f32) -> v128 { v128_load(p as _) }
#[inline(always)] unsafe fn st(p: *mut f32, x: v128) { v128_store(p as _, x) }
#[inline(always)] unsafe fn sum(x: v128) -> f32 { (f32x4_extract_lane::<0>(x) + f32x4_extract_lane::<1>(x)) + (f32x4_extract_lane::<2>(x) + f32x4_extract_lane::<3>(x)) }
unsafe fn zero(p: *mut f32, n: usize) { core::ptr::write_bytes(p, 0, n) }
// out += a*x0 + b*x1 + c*x2 + d*x3
#[inline(always)] unsafe fn axpy4(out: *mut f32, r: *const f32, gap: usize, x: [f32; 4], n: usize) {
    let c = [f32x4_splat(x[0]), f32x4_splat(x[1]), f32x4_splat(x[2]), f32x4_splat(x[3])]; let mut j = 0;
    while j < n { let a = f32x4_add(f32x4_mul(c[0], ld(r.add(j))), f32x4_mul(c[1], ld(r.add(gap + j)))); let b = f32x4_add(f32x4_mul(c[2], ld(r.add(2 * gap + j))), f32x4_mul(c[3], ld(r.add(3 * gap + j)))); st(out.add(j), f32x4_add(ld(out.add(j)), f32x4_add(a, b))); j += 4; }
}
#[inline(always)] unsafe fn dot(a: *const f32, b: *const f32, n: usize) -> f32 { let (mut x, mut y, mut j) = (f32x4_splat(0.), f32x4_splat(0.), 0); while j < n { x = f32x4_add(x, f32x4_mul(ld(a.add(j)), ld(b.add(j)))); y = f32x4_add(y, f32x4_mul(ld(a.add(j + 4)), ld(b.add(j + 4)))); j += 8; } sum(f32x4_add(x, y)) }
#[inline(always)] unsafe fn axpy(out: *mut f32, a: *const f32, x: f32, n: usize) { let c = f32x4_splat(x); let mut j = 0; while j < n { st(out.add(j), f32x4_add(ld(out.add(j)), f32x4_mul(c, ld(a.add(j))))); j += 4; } }
// out[i] = x[i] times the table
unsafe fn mul(x: *const f32, n: usize, w: *const f32, out: *mut f32, s: usize, c: usize) { zero(out, n * c); let mut k = 0; while k < s { for i in 0..n { let r = x.add(i * s + k); axpy4(out.add(i * c), w.add(k * c), c, [*r, *r.add(1), *r.add(2), *r.add(3)], c); } k += 4; } }
// table slope += x[i] times d[i], and dx[i] += table times d[i]
unsafe fn back(x: *const f32, d: *const f32, n: usize, w: *const f32, g: *mut f32, dx: *mut f32, s: usize, c: usize) {
    for k in 0..s { let gk = g.add(k * c); let mut i = 0; while i + 4 <= n { axpy4(gk, d.add(i * c), c, [*x.add(i * s + k), *x.add((i + 1) * s + k), *x.add((i + 2) * s + k), *x.add((i + 3) * s + k)], c); i += 4; } while i < n { axpy(gk, d.add(i * c), *x.add(i * s + k), c); i += 1; } for i in 0..n { *dx.add(i * s + k) += dot(d.add(i * c), w.add(k * c), c); } }
}
fn exp(x: f64) -> f64 { if x < -700. { return 0.; } let small = x / 1024.; let (mut t, mut s, mut n) = (1f64, 1f64, 1f64); while n < 9. { t *= small / n; s += t; n += 1.; } for _ in 0..10 { s *= s; } s }
unsafe fn chances(p: *mut f32, n: usize) { let mut top = f32::NEG_INFINITY; for i in 0..n { if *p.add(i) > top { top = *p.add(i); } } let mut all = 0f64; for i in 0..n { let e = exp((*p.add(i) - top) as f64); *p.add(i) = e as f32; all += e; } for i in 0..n { *p.add(i) = (*p.add(i) as f64 / all) as f32; } }
struct T { word: *mut f32, place: *mut f32, ask: *mut f32, offer: *mut f32, give: *mut f32, say: *mut f32, up: *mut f32, down: *mut f32 }
unsafe fn tables(p: *mut f32) -> T { let (s, v) = (Q.s, Q.v); let place = p.add(v * s); let ask = place.add(L * s); T { word: p, place, ask, offer: ask.add(s * s), give: ask.add(2 * s * s), say: ask.add(3 * s * s), up: ask.add(3 * s * s + s * Q.vp), down: ask.add(3 * s * s + s * Q.vp + s * Q.h) } }
// Reads n words. `line` holds where the line of each word starts. Leaves the chances in t.
#[no_mangle] pub unsafe extern "C" fn read(n: usize, scale: f32) {
    let (s, vp) = (Q.s, Q.vp); let w = tables(Q.w); let t = |i: usize| Q.t.add(Q.n * s * i); let (x, a, o, g, m) = (t(0), t(1), t(2), t(3), t(4));
    for i in 0..n { let (b, c, d) = (w.word.add(*Q.ids.add(i) as usize * s), w.place.add(*Q.pos.add(i) as usize * s), x.add(i * s)); for k in 0..s { *d.add(k) = *b.add(k) + *c.add(k); } }
    mul(x, n, w.ask, a, s, s); mul(x, n, w.offer, o, s, s); mul(x, n, w.give, g, s, s);
    core::ptr::copy_nonoverlapping(x, m, n * s);
    for i in 0..n { let from = *Q.line.add(i) as usize; let q = i - from; let l = Q.looks.add(i * L); let many = if q == 0 { 1 } else { q };
        for j in 0..many { *l.add(j) = dot(a.add(i * s), o.add((from + j) * s), s) * scale; } chances(l, many); if q > 0 { *l.add(q) = 0.; }
        for j in 0..many { axpy(m.add(i * s), g.add((from + j) * s), *l.add(j), s); } }
    // The neurons read the row of a word, stay silent below zero, and add their signals to that row.
    let h = Q.h; let mut last = m;
    if h > 0 { let e = Q.u; last = Q.u.add(2 * Q.n * h); mul(m, n, w.up, e, s, h); for k in 0..n * h { if !(*e.add(k) > 0.) { *e.add(k) = 0.; } } mul(e, n, w.down, last, h, s); for i in 0..n { axpy(last.add(i * s), m.add(i * s), 1., s); } }
    let y = Q.t.add(Q.n * s * 10); mul(last, n, w.say, y, s, vp); for i in 0..n { chances(y.add(i * vp), Q.v); }
}
// Read a batch and follow the mistake back. Every slope is added to the ones that are there.
#[no_mangle] pub unsafe extern "C" fn slopes(n: usize, scale: f32) -> f32 {
    read(n, scale); let (s, v, vp) = (Q.s, Q.v, Q.vp); let (w, gr) = (tables(Q.w), tables(Q.g)); let t = |i: usize| Q.t.add(Q.n * s * i);
    let (x, a, o, g, m, dm, dx, da, dof, dg) = (t(0), t(1), t(2), t(3), t(4), t(5), t(6), t(7), t(8), t(9)); let y = Q.t.add(Q.n * s * 10); let d = y.add(Q.n * vp); let mut wrong = 0.;
    zero(dm, n * s); zero(da, n * s); zero(dof, n * s); zero(dg, n * s);
    for i in 0..n { let goal = *Q.goal.add(i); let part = *Q.part.add(i); zero(d.add(i * vp), vp); if goal >= 0 { for j in 0..v { *d.add(i * vp + j) = *y.add(i * vp + j) * part; } wrong += (1. - *y.add(i * vp + goal as usize)) * part; *d.add(i * vp + goal as usize) -= part; } }
    let h = Q.h;
    if h > 0 { let e = Q.u; let de = Q.u.add(Q.n * h); let last = Q.u.add(2 * Q.n * h); let dl = last.add(Q.n * s); zero(dl, n * s); zero(de, n * h);
        back(last, d, n, w.say, gr.say, dl, s, vp); back(e, dl, n, w.down, gr.down, de, h, s); for k in 0..n * h { if !(*e.add(k) > 0.) { *de.add(k) = 0.; } }
        core::ptr::copy_nonoverlapping(dl, dm, n * s); back(m, de, n, w.up, gr.up, dm, s, h);
    } else { back(m, d, n, w.say, gr.say, dm, s, vp); }
    core::ptr::copy_nonoverlapping(dm, dx, n * s);
    for i in 0..n { let from = *Q.line.add(i) as usize; let q = i - from; let l = Q.looks.add(i * L); let many = if q == 0 { 1 } else { q }; let mut pull = [0f32; L]; let mut mid = 0.; let mi = dm.add(i * s);
        for j in 0..many { let e = dot(mi, g.add((from + j) * s), s); axpy(dg.add((from + j) * s), mi, *l.add(j), s); pull[j] = e; mid += *l.add(j) * e; }
        for j in 0..many { let e = *l.add(j) * (pull[j] - mid) * scale; axpy(da.add(i * s), o.add((from + j) * s), e, s); axpy(dof.add((from + j) * s), a.add(i * s), e, s); } }
    back(x, da, n, w.ask, gr.ask, dx, s, s); back(x, dof, n, w.offer, gr.offer, dx, s, s); back(x, dg, n, w.give, gr.give, dx, s, s);
    for i in 0..n { axpy(gr.word.add(*Q.ids.add(i) as usize * s), dx.add(i * s), 1., s); axpy(gr.place.add(*Q.pos.add(i) as usize * s), dx.add(i * s), 1., s); }
    wrong
}
// Move every weight a little (the Adam rule) and clear the slopes. A table with rate 0 stays as it is, with its averages.
#[no_mangle] pub unsafe extern "C" fn adjust(lines: f32, f0: f32, f1: f32, rw: f32, rh: f32, rl: f32, rs: f32, rn: f32) {
    let (s, v, vp) = (Q.s, Q.v, Q.vp);
    let ends = [(v * s, rw), (L * s, rw), (s * s, rl), (s * s, rl), (s * s, rh), (s * vp, rs), (2 * s * Q.h, rn)]; let mut b = 0; let (c0, c1) = (f32x4_splat(1. / (1. - f0)), f32x4_splat(1. / (1. - f1)));
    for (many, rate) in ends { if rate == 0. { zero(Q.g.add(b), many); b += many; continue; } let r = f32x4_splat(rate); let mut i = b; while i < b + many { let e = f32x4_mul(ld(Q.g.add(i)), f32x4_splat(1. / lines));
        let mo = f32x4_add(f32x4_mul(f32x4_splat(0.9), ld(Q.m.add(i))), f32x4_mul(f32x4_splat(0.1), e)); let z = f32x4_add(f32x4_mul(f32x4_splat(0.99), ld(Q.z.add(i))), f32x4_mul(f32x4_splat(0.01), f32x4_mul(e, e)));
        st(Q.m.add(i), mo); st(Q.z.add(i), z); st(Q.g.add(i), f32x4_splat(0.)); st(Q.w.add(i), f32x4_sub(ld(Q.w.add(i)), f32x4_div(f32x4_mul(r, f32x4_mul(mo, c0)), f32x4_add(f32x4_sqrt(f32x4_mul(z, c1)), f32x4_splat(1e-8))))); i += 4; } b += many; }
}
