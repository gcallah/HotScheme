# HotScheme
This is a Scheme interpreter, written in Java, with the intention of having the interpreter available from a web browser.

It worked, but the project has not been updated in years, so I'm sure a lot of code we need to be updated to
be compatible with new Java versions.

## Running in the browser (TeaVM build)

One route to a browser version: `web/teavm/build.sh` compiles the interpreter
core to JavaScript with [TeaVM](https://teavm.org/) 0.14.1 (the newest release
that runs on Java 11). Open `web/teavm/index.html` through a web server, e.g.
`python3 -m http.server`, then visit `/web/teavm/`.

- The entry point is `web/teavm/src/WebScheme.java`; it drives the interpreter
  the way the applet's `TopPanel` did and exposes `globalThis.hotschemeEval(src)`.
- Only the pure Scheme core is included. The AWT/applet/URL bindings (`Frame`,
  `Button`, `URL`, `load`, `applet`, …) live in `LispInterpreter.load_java_env`,
  which only the JVM constructor calls.
- TeaVM's jars (~35 MB) are cached in `~/.cache/hotscheme`; output goes to
  `web/teavm/generated/` (gitignored).
- The example programs live in `web/teavm/examples.js`; `node web/teavm/test-examples.js`
  runs each one and checks its answer (CI does this on every push).

## Tests

`tests/run-java.sh` compiles the interpreter and runs the Scheme test files in
`tests/scheme/` on the JVM (add `-v` to list every case, or pass specific
files). A test file is ordinary Scheme with expectation comments:

```scheme
(define sq (lambda (x) (* x x)))
(sq 4)
;=> 16

(car 5)
;error: Arg not a list

;bug: eq? should be #t for the same symbol
(eq? 'a 'a)
;=> #t
```

`;=>` checks the printed result of the last expression above it, and `;error:`
expects an error containing the given text. `;bug:` marks a known bug: it is
reported but doesn't fail the run, and the runner says when one starts passing
so the marker can be removed. Each file starts with a fresh interpreter. CI
runs these tests on every push, before building the browser version.
