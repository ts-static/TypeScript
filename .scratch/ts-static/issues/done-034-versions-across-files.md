# Versions of generic functions across files

Status: resolved
Milestone: 1
Blocked by: 14

Spec: `.scratch/ts-static/spec.md`, ADR 0006

## Problem

Split off from ticket 14, which creates versions within one file. An exported function can be called from other files with types that need further versions. Until this ticket, such a call is an error.

Files are emitted one by one, and several checkers work in parallel. A type of one checker can't be used by another one, and in watch mode only the files that changed are emitted.

## What to build

- A call of an imported function that needs several versions, also through re-exports and `import * as`
- The output doesn't depend on the number of checkers or the order of the files

Open: how a file learns which versions the other files need. Options:

- A pass over the whole program before anything is emitted. ADR 0007 rejected this for labels, because a change in one file could change the output of others.
- The exporting file emits a function that takes the tests and conversions as arguments, and the calling file passes them. ADR 0006 rejected hidden arguments, but here only exported functions that need versions would have them.

## Done when

- [x] `show` and `nest` work when they are called from another file
- [x] The output is the same with one and with several checkers

## Answer

The file that uses a function emits its own copy of the version, see "Versions across files" in ADR 0006 for the reasons and the rejected options.

- `checker/versions.go` finds the versions of functions from other files together with those of the file itself. `checker/versionexports.go` decides which functions can need copies, and what a file exports for them under names such as `__prefix`.
- The transform emits the copies as function declarations after the rest of the file, and imports what they refer to from the file that declares the function.
- Error 18243 for a function of another file is gone. The number now stands for a new error: a module is used as a value, as in `const { show } = module`, although a function in it needs several versions. This was accepted before, and calling `show` gave `undefined`.
- Functions of several files that call each other with ever larger types have the error 18242 in each file that takes part.
- Fixed on the way: an incremental build rechecked the importers of a file only if its declared types changed, and so missed errors that depend on the body of a function. With `static`, it now emits every file that imports the changed one, directly or indirectly.
- If the type arguments change the labels in the signature of a function, the version that is right for every other type now always keeps the function's name, because other files import it.
- `staticVersionFiles`, `staticVersionFileLabels`, `staticVersionCycle`, `staticVersionModules` and `staticVersionFileErrors` cover this, and `TestTscIncrementalStaticVersions` the incremental build. The output is the same with one thread, and with files assigned to checkers at random (`TS_CHECK_ORDER_FUZZ`).
- Compared with functions written out by hand for each type, with the generic functions in two other files: 1,097 random programs with `match` and 2,115 with conversions had no wrong result. `.scratch/ts-static/models/8-versions.mjs` is a cleaned-up version of the generator.
