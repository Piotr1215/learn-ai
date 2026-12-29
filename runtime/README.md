# Python in the browser

The optional Python cells use MicroPython compiled to WebAssembly. The interpreter is loaded from this site on the first run. There is no package manager or external execution service. Each run gets a new worker and a new instance.

The binary is the unmodified `micropython_wasm/artifacts/micropython-wasi.wasm` from the [micropython-wasm 0.1a2 wheel](https://pypi.org/project/micropython-wasm/0.1a2/#files). The [packaging project](https://github.com/simonw/micropython-wasm/tree/0.1a2) includes its build script. Its WASI port is experimental. It is built from [MicroPython revision 3f6d144cb8](https://github.com/micropython/micropython/tree/3f6d144cb8eeb8e8bd9fceab525c2e80fbf4b36b). See the adjacent notices for MicroPython, micropython-wasm and wasi-libc.

| File | SHA-256 |
| --- | --- |
| Wheel | `a57989e2b56e9603438b98c55bb7edc6f275366a37a43dcd25952d465e01dc19` |
| WebAssembly module | `1c054a4d21d4a6589bc568821ebf562889988ddaaf8a17a2e2985a56cf228051` |

The worker provides only the command line, an empty environment and bounded output. It does not expose a JavaScript bridge, files, network sockets or host callbacks to the Python program. User input is never evaluated by JavaScript. The page terminates each worker at completion, when the visitor stops or leaves the exercise, or when time runs out.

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
