# Versions of generic functions across files

Status: ready-for-agent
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

- [ ] `show` and `nest` work when they are called from another file
- [ ] The output is the same with one and with several checkers
