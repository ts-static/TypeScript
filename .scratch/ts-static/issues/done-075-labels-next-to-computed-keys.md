# Functions next to a computed key have no label

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: `labels.go`, ticket 70

## Problem

```ts
type S = () => string;
type B = () => bigint;
const show = (v: S | B | undefined): string => match(v, (f: S) => "S " + f(), (f: B) => `B ${f()}`, (u: undefined) => "none");
const key = (k: string): string => k;
const s: S = () => "s";
const b: B = () => 3;
const o = { [key("b")]: b, [key("a")]: s };
console.log(show(o["b"])); // S 3, but it is a B
```

The entries have type `S | B`, in which functions need a label, but the literal doesn't give them one. Found on 2026-12-25 while building ticket 70, already there at 14fb8f4534. Ticket 70 makes more literals dictionaries, so it is fixed together with it, in `visitDictionaryLiteral` in `conversionwalker.go`.

## Done when

- [x] Properties, shorthand properties, methods and spreads get the labels of the entries, also in versions of generic functions, or are an error
- [x] A test with printed output

## Result

Properties, shorthand properties and spreads get the labels, tested in `staticDictionaryLabels`. A method that needs one is an error, tested in `staticDictionariesErrors`. Writing it as an arrow function works.
