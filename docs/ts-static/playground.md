# The playground

The playground is a website with an introduction to ts-static, and an editor with a few example programs. All programs can be changed and run in the browser. It is in a repository of its own, `ts-static-playground`, which is expected next to this one:

```
proj/
  TypeScript/             this repository
  ts-static-playground/
```

## Running it

In `ts-static-playground/packages/playground-v2`:

```sh
pnpm compiler   # builds the compiler from this repository and copies it
pnpm dev        # http://127.0.0.1:4173, and /playground.html for the large editor
```

The `README.md` in that folder describes the requirements, the setup before the first run, and how to add an example.

## What it takes from this repository

- The compiler, built from the files as they are, including changes that aren't committed
- The programs of the introduction, which are the tests `staticIntro*.ts` in `tsc/testdata/tests/cases/static`, and the few examples: `staticTourConfig.ts` and some of `staticProgram*.ts`. The latter are all in `examples/programs` as well.

After changing either, stop the server, run `compiler` again, and restart it. `pnpm test:tour` then checks that all programs still do what the text says.
