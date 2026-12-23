# `Error` and the runtime

Status: resolved
Milestone: 1
Blocked by: 02, 05, 13, 29

Spec: `.scratch/ts-static/spec.md`

Split on 2026-12-23: `decimal`, `Json` and `JSON.parse` are ticket 32.

## What to build

- `new Error(message)` creates an immutable value. The optional typed `cause` is in ticket 24, and comparing errors in ticket 08.
- `match` handlers for `Error`. There is no `Error.isError` or `Array.isArray` (ADR 0005).
- A runtime that all files of a program share, for library functions that need their own JavaScript

`Error` is a nominal type (ADR 0008). Build what it needs so that `decimal` (ticket 32) and classes (ticket 27) can use it too: each is its own kind, is a JavaScript class instance at runtime, and never converts to or from a structural type. So an `Error` fits neither `{ message: string }` nor `{}` nor a dictionary, as `string` already doesn't.

How to write specific errors is open (ticket 24). `Error` here has only a `message`.

Decided on 2026-12-23:

- `Error` is a class, created only with `new`, like the classes that programs will declare. `Error("a")` is an error that suggests `new`.
- The compiler writes one runtime file, and every file that needs it imports it. If each file had its own class, `match` wouldn't recognise an `Error` that another file created.
- Every file is a module. Scripts are not supported.
- `console.log` prints `Error { message: 'no such file' }`, as Node does for any class. There is no stack trace.

## Done when

- [x] Converting an `Error` to `{ message: string }`, `{}` or a dictionary is an error, and so are the other direction and spreading it
- [x] `match` tells an `Error` apart from a record or dictionary, also for a value of type `T`
- [x] `match` recognises an `Error` that another file created
- [x] `===` on two errors is error 18224
- [x] A file without `import` and `export` is a module
- [x] `npx hereby test`, `lint` and `check:format` pass

## Comments

- The library declares `Error` as a class. `isNominalType` in `checker/nominal.go` accepts instances of a class of the library, and `nominalKinds` lists these classes, because generic code has to test for all of them. The relation in `checker/relater.go` rejects a nominal type and any other object type (error 2322), except `{}`, which as a constraint only rules out `null` and `undefined`. Converting to `{}` is error 18196, as for `string`.
- The runtime is `compiler/staticruntime.mjs`. It is written as `ts-static-runtime.mjs` into `outDir`, or into the common source directory without one, if a file needs it. It is always an ES module, and files emitted as CommonJS load it with `require`, which needs a version of Node that can load ES modules this way.
- `GetRuntimeName` in `checker/nominal.go` finds the identifiers that refer to a class of the library, which has the same name in the runtime. Functions such as `JSON.parse` aren't covered yet (ticket 32).
- A class value has no `prototype` in `static`: its type would be an instance, but it has no fields.
- `static` now implies `moduleDetection: force`, and the other values are errors. Error 18211 for interfaces that add to a library type is gone, because only scripts could cause it.
- For a value whose type is only known as `T`, the test for a record now has `&& !(v instanceof __Error)`, because `T` can be an `Error`.
- New errors: 18236 for copying a nominal value into an object, also with `...rest` in a pattern, and 18237 for an intersection such as `Error & { code: bigint }`. An interface can't extend `Error` with more properties (error 2430).
- `tsc -b --clean` doesn't delete the runtime file yet
- Models 6 and 7 found no difference
