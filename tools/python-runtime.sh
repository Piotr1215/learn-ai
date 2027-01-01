#!/usr/bin/env bash
# Builds the Python that the cells on the page run: runtime/python-<hash>.wasm. Linux on x86-64, a few minutes, in an empty folder.
#   tools/python-runtime.sh /tmp/python-runtime
# The step that matters is --spill-pointers. Without it the clean-up of memory can't see numbers that Python is still using, and a
# correct program stops with a nonsense error. MicroPython's own makefile asks for it. It needs a build that still has its names.
set -euo pipefail
work=$(realpath -m "${1:?Name an empty folder to build in}")
revision=3f6d144cb8eeb8e8bd9fceab525c2e80fbf4b36b
sdk=https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-26/wasi-sdk-26.0-x86_64-linux.tar.gz
binaryen=https://github.com/WebAssembly/binaryen/releases/download/version_133/binaryen-version_133-x86_64-linux.tar.gz
jobs=${JOBS:-2}

mkdir -p "$work"/{sdk,binaryen,src}
cd "$work"
[ -f sdk.tgz ] || curl -fsSL -o sdk.tgz "$sdk"
[ -f binaryen.tgz ] || curl -fsSL -o binaryen.tgz "$binaryen"
sha256sum -c <<'SUMS'
37cddd06e354b0354db40e42a011752b0d5b77075af4bc5a2e0999aab908484e  sdk.tgz
2dc9c7813f5375db93d96ead4b78222fcc3e2677bbb832297af4797782a37489  binaryen.tgz
SUMS
tar xzf sdk.tgz -C sdk --strip-components=1
tar xzf binaryen.tgz -C binaryen --strip-components=1

git -C src init -q
git -C src fetch -q --depth 1 https://github.com/micropython/micropython.git "$revision"
git -C src checkout -q FETCH_HEAD
# The build date goes into the file. With the date of the source, the same file comes out every time.
SOURCE_DATE_EPOCH=$(git -C src log -1 --format=%ct)
export SOURCE_DATE_EPOCH
make -s -C src/mpy-cross -j"$jobs"
settings=(VARIANT=wasi "WASI_SDK=$work/sdk" "WASM_OPT=$work/binaryen/bin/wasm-opt" STRIP=true)
make -s -C src/ports/unix submodules "${settings[@]}"
make -s -C src/ports/unix -j"$jobs" "${settings[@]}"

features=(--enable-exception-handling --enable-reference-types --enable-bulk-memory --enable-mutable-globals --enable-sign-ext --enable-nontrapping-float-to-int --enable-multivalue)
binaryen/bin/wasm-opt "${features[@]}" -Os --strip-debug --strip-producers src/ports/unix/build-wasi/micropython.spilled.exnref -o python.wasm
sha256sum python.wasm
