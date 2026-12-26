# A record is accepted for a dictionary in a type that grows

Status: needs-triage
Kind: false-type
Part of: 142, which covers all types that grow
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

Found by model 14 on 2026-12-26 (seed 40114, 40 rounds: `node .scratch/ts-static/models/14-recursive-constraints.mjs <tsc> 40114 40`), and already there at 5248ad6dbd. The entry in `models/seeds.json` finds nothing since ticket 73 changed the types that model 14 generates. The model now counts such pairs on their own instead of failing, 20 in 440,000.

It also happens in one place and with a value (found with ticket 73):

```ts
type Boxes<T> = { value: T; next?: Boxes<{ id: T }> };
type Texts<T> = { value: T; next?: Texts<{ [key: string]: T }> };
const second = <T extends Texts<string>>(t: T): string | undefined => t.next?.value["name"];
const boxes: Boxes<string> = { value: "a", next: { value: { id: "b" } } };
console.log(second(boxes)); // accepted

type Written<T extends { value: string; next?: { value: { [key: string]: string } } }> = T;
type W = Written<{ value: string; next?: { value: { id: string } } }>; // error 2344
```

## Cause

`turnsRecordsIntoDictionaries` looks for such a pair in the plan of the conversion. For a type that grows, `buildGrowing` makes one plan for all levels, and only compares the conversions of the type arguments on the levels below with those of the first one. `{ id: string }` to `{ [key: string]: string }` changes nothing, as `string` to `string` does, so the plan is steady. That is right for a conversion, but the pair isn't in the plan.

`convertsNumbers` and `omitsAnyUndefined` ask the same plan, but what they look for changes a value, so the conversion isn't steady then.

## Proposed

`buildGrowing` keeps the plans that it compared, `growingConversion.same`, next to the finished plan, and `turnsRecordsIntoDictionaries` also searches these. The conversion itself stays as it is.

## Done when

- [ ] The program is an error, and a compiler test covers it
- [ ] The conversion from `Boxes<string>` to `Texts<string>` still compiles, and changes nothing
- [ ] Growing types with numbers and with `undefined` on the levels below are covered by a test
- [ ] Model 14 no longer skips such pairs, see `isOnlyRecordForDictionary`
- [ ] The entry in `models/seeds.json` is removed
