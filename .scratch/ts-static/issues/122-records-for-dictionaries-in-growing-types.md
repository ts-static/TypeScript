# A record is accepted for a dictionary in a type that grows

Status: needs-triage
Priority: high, a rule isn't checked
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code" and "Recursive types", ticket 70

## Problem

```ts
type A<S, T> = { v: { i: T }; n?: B<{ i: S }, T> };
type B<S, T> = { v: { i: T }; n?: B<{ [key: string]: T }, S> };
type Needs<X extends B<null, null>> = [X];
type Direct = Needs<A<null, null>>; // no error
```

A record doesn't satisfy a constraint that contains a dictionary, at any depth. Written out, `n.n.v.i` is a `{ i: null }` in `A<null, null>`, and a `{ [key: string]: null }` in `B<null, null>`. With types that are written out to this depth, the same constraint is error 2344.

Found by model 14 on 2026-12-26 (seed 40114, 40 rounds: `node .scratch/ts-static/models/14-recursive-constraints.mjs <tsc> 40114 40`), and already there at 5248ad6dbd. The cause isn't known. `turnsRecordsIntoDictionaries` in `checker/staticdictionaries.go` decides this.

## Done when

- [ ] The program is an error, and a compiler test covers it
- [ ] The entry in `models/seeds.json` is removed
