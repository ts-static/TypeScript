# A record satisfies a growing constraint with a dictionary

Status: ready-for-agent
Priority: normal, a type argument that should be an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: tickets 70 and 71, `staticgrowing.go`, `turnsRecordsIntoDictionaries` in `staticdictionaries.go`

## Problem

```ts
type Boxes<T> = { value: T; next?: Boxes<{ id: T }> };
type Texts<T> = { value: T; next?: Texts<{ [key: string]: T }> };
const second = <T extends Texts<string>>(t: T): string | undefined => t.next?.value["name"];
const boxes: Boxes<string> = { value: "a", next: { value: { id: "b" } } };
console.log(second(boxes)); // accepted

type Written<T extends { value: string; next?: { value: { [key: string]: string } } }> = T;
type W = Written<{ value: string; next?: { value: { id: string } } }>; // error 2344
```

A record is no type argument where the constraint has a dictionary, because generic code uses the value as it is, and may read or add any key (ticket 70). Written out, the same types are an error. If both types grow, and the record is on a level below the first one, it is accepted.

Model 14 found this with ticket 73 on 2026-12-26, in about one of 20,000 pairs. It was already there before ticket 94, at 7266f74c78.

## Cause

`turnsRecordsIntoDictionaries` looks for such a pair in the plan of the conversion. For a type that grows, `buildGrowing` makes one plan for all levels, and only compares the conversions of the type arguments on the levels below with those of the first one. `{ id: string }` to `{ [key: string]: string }` changes nothing, as `string` to `string` does, so the plan is steady. That is right for a conversion, but the pair isn't in the plan.

`convertsNumbers` and `omitsAnyUndefined` ask the same plan, but what they look for changes a value, so the conversion isn't steady then.

## Proposed

`buildGrowing` keeps the plans that it compared, `growingConversion.same`, next to the finished plan, and `turnsRecordsIntoDictionaries` also searches these. The conversion itself stays as it is.

## Done when

- [ ] `second(boxes)` is error 2344 or 2345, also with an explicit type argument and in a type alias
- [ ] The conversion from `Boxes<string>` to `Texts<string>` still compiles, and changes nothing
- [ ] Growing types with numbers and with `undefined` on the levels below are covered by a test
- [ ] Model 14 no longer skips such pairs, see `isOnlyRecordForDictionary`
