# The error for an optional property of a `T` is missing next to another record

Status: ready-for-agent
Kind: false-type
Part of: 203, "Conversions of a `T` next to other types"
Effect: a false type and an exception
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", ticket 14, error 18245 in `checker/conversions.go`

## Problem

**Since ticket 152** (2026-12-26): still there. The missing error doesn't depend on how the types are joined.

```ts
type Book = { title: string; size: bigint };
type Song = { title: string; seconds: double };
type Item = Song | { title: string; size?: string };
const list = <T extends { title: string }>(book: T, song: Song): Item[] => [song, book];
const book: Book = { title: "Go", size: 300 };
const items = list<Book>(book, { title: "Help", seconds: 143.0 });
console.log(items.map(item => match(item, (v: Song) => "none", ({ size }: { size?: string }) => size?.toUpperCase())));
```

This throws a `TypeError`, because `size` is the `bigint` 300, although its type is `size?: string`. A `T` alone can't be converted to `Item`, which is error 18245: "the type argument can have an optional property of 'Item' with another type". The error is missing if the source also has the `Song`, that is for `[song, book]` and for an element or a value of the type `T | Song`.

For a value of the type `T | Song` that isn't in a list, the call `f<Book>(book)` is error 18199, "not supported yet", instead of an error in the function. With a `bigint` instead of the `Song`, error 18245 is there.

It is missing in a list next to a value of another type parameter too, as in `<T, U extends { title: string }>(other: T, book: U): (T | { title: string; size?: string })[] => [other, book]`.

The error is also missing for a `T` alone, if its constraint and the target are both unions. Here, `y` is a text:

```ts
type Shape = { kind: "a"; y?: double } | { kind: "b"; b: bigint };
const short = <T extends Shape>(v: T): { kind: string; y?: double } | string => v; // without `| string`, it is error 18245
console.log(short<{ kind: "b"; b: bigint; y: string }>({ kind: "b", b: 1, y: "text" }));
```

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] `list` is error 18245
- [ ] Tests cover lists, tuples, properties, single values, and a source with several records, before and after the `T`
- [ ] Model 18 finds no false type without its exclusion for 191, `isLeftOut("191")`, which is then removed
