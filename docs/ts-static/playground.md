# The playground

The playground is a tour of ts-static with programs that can be changed and run in the browser. It is in a repository of its own, `ts-static-playground`, which is expected next to this one:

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

The `README.md` in that folder describes the requirements, the setup before the first run, and how to add a chapter.

## What it takes from this repository

- The compiler, built from the files as they are, including changes that aren't committed
- The programs of the tour, which are the tests `staticTour*.ts`, those of the introduction, `staticIntro*.ts`, and `staticProgram*.ts` in `tsc/testdata/tests/cases/static`. The latter are also in `examples/programs`.

After changing either, stop the server, run `compiler` again, and restart it. `pnpm test:tour` then checks that the tour's programs still do what its text says.
