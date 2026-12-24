# Working on ts-static

## Tests

- Fast loop, a few seconds: `go -C tsc test -run='TestLocal/static' ./internal/testrunner`
- Wider, about 20 seconds: `go -C tsc test ./internal/testrunner ./internal/execute/tsctests`
- Before a commit: `go -C tsc test ./...` (over a minute), `npx hereby lint` and `npx hereby check:format`. They can run at the same time.

Pitfalls:

- Changing the static library or `tsc/internal/compiler/staticruntime.mjs` changes the baselines of the tests that use it, and can change `tsc/incremental/static-versions-across-files.js`.
- Static tests with data files need `@noImplicitReferences: true`, or the data files are compiled.
- One test has one `@programArguments` list.
- A test with `@declaration: true` must not use the runtime, or it panics because the runtime has no `.d.ts` file. `console.log(text, …)` uses it if `text` can be any string.
- The random models in `.scratch/ts-static/models` test the compiler. See the README there.

## Update the playground with every change

Every change to ts-static also updates the playground's examples, in `../ts-static-playground/packages/playground-v2`. `docs/ts-static/playground.md` describes the setup.

The playground copies the compiler and the test programs `staticIntro*`, `staticTour*` and `staticProgram*`. Its suggested changes find text in these programs, so a syntax change, such as banning `interface`, silently breaks them.

After a change to the language, its errors or these programs:

1. Update the text, suggested changes and expected errors in `src/introduction/article.ts`, `src/tour/chapters.ts` and `src/tour/programs.ts`. Consider whether a new feature or error deserves an example.
2. In `packages/playground-v2`, run `node scripts/local-compiler.mjs`, which builds and copies the compiler and the programs, then `node scripts/test-tour.mjs`.
3. Tell the user to restart a server that is running on port 4173. Don't stop it yourself.
4. If the user asks for a commit, commit in both repositories, on their `ts-static` branches. Never push them.
