# Python in the browser

The optional Python cells use MicroPython compiled to WebAssembly. The interpreter is loaded from this site on the first run. There is no package manager or external execution service. Each run gets a new worker and a new instance.

The binary is built from [MicroPython revision 3f6d144cb8](https://github.com/micropython/micropython/tree/3f6d144cb8eeb8e8bd9fceab525c2e80fbf4b36b), unchanged, with its WASI variant. That port is experimental. `tools/python-runtime.sh` builds it in an empty folder with wasi-sdk 26 and Binaryen 133, checks both downloads and prints the digest. The same file comes out every time. See the adjacent notices for MicroPython and wasi-libc.

| File | SHA-256 |
| --- | --- |
| WebAssembly module | `5758dd27b96b66c6235905bd797bdf449c2c6a60a3e342bcff329159c570472b` |

The build needs the `--spill-pointers` step of Binaryen, as MicroPython's makefile says. WebAssembly keeps some values where the garbage collector can't look. The step copies them to memory first. The module from the micropython-wasm 0.1a2 wheel, which the page had before, came without it. Python could throw away a number that was still in use, and a correct program stopped with an error such as `unsupported types for __add__: 'function', 'float'`, or printed wrong numbers without any error. `tests/notebook.test.mjs` runs programs that failed like that.

The worker provides only the command line, an empty environment and bounded output. It does not expose a JavaScript bridge, files, network sockets or host callbacks to the Python program. User input is never evaluated by JavaScript. The page terminates each worker at completion, when the visitor stops or leaves the exercise, or when time runs out.

`sorted()` in MicroPython can change the order of items that count as equal. Regular Python keeps it.

For a new interpreter release, review the module imports and licences, update the digest in the filename and test, then run all examples both in WebAssembly and in regular Python. The notebook download is for a Python 3 kernel.

## Python syntax

Opening an editor loads a local copy of the [Lezer Python grammar](https://github.com/lezer-parser/python) and highlighter. They colour the source and find statement boundaries for Debug. Only MicroPython runs the code. Debug records a bounded series of snapshots before statements. Stepping back only changes which snapshot is on the screen. Run, Copy and the Jupyter download always use the original text in the editor.

The vendored module has SHA-256 `00631fbde5b65dbe2db4d463ff67720050068ce57235a31e7cd3d961278c22eb`. The MIT licences are in lezer-LICENSE.txt. To reproduce it in an empty directory, run the following commands. The site itself needs no build or package manager.

```sh
npm install --ignore-scripts @lezer/common@1.5.7 @lezer/lr@1.4.14 @lezer/python@1.1.22 @lezer/highlight@1.2.5 esbuild@0.28.2
printf '%s\n' "export {parser} from '@lezer/python';" "export {classHighlighter,highlightTree} from '@lezer/highlight';" > syntax.js
node_modules/.bin/esbuild syntax.js --bundle --platform=browser --target=es2020 --format=esm --minify --outfile=lezer.js
sha256sum lezer.js
```
