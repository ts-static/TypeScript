# An error without a place for a conditional type that grows

Status: needs-triage
Kind: false-error
Part of: 142, which covers all types that grow
Priority: normal
Blocked by: 92, which changes the same code

Spec: `.scratch/ts-static/spec.md`
Read: type theory "What the compiler has to do", tickets 73 and 74

## Problem

```ts
type Or<A, B> = A | B;
type Never<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Never<T[]> };
type Texts<T> = { v: string; n?: Texts<T[]> };
export const f = <T>(x: Never<T>): Or<Texts<T>, Never<T>> => x; // error TS2589, without a file and a line
```

An error is right, because the compiler can't find out which member takes the value. But it should be error 18200 at `x`. "Type instantiation is excessively deep and possibly infinite" doesn't help, least of all without a place. Nothing gets a false type.

Found with ticket 74 on 2026-12-25, and already there at 2d03e8bf18.

A program that is right gets the same error, although nothing has to be converted (found on 2026-12-25 at 5595344b9f):

```ts
export const same = <T>(x: Never<T>): Never<T> => x; // error TS2589, without a file and a line
```

It compiles without `static`, with `Never<string>`, and if `n` is `Never<T>` instead of `Never<T[]>`.

## Cause

`searchParts` in `labels.go` goes through up to 5,000 ever larger types, and TypeScript stops filling in `T[][]…` after 100 levels. Since ticket 71, `surveyTypes` looks at the declarations instead, but it gives up on a conditional type (`isUnknown`). Then `mayMentionLabels` and `holdsFunction` fall back to `searchParts`. The error has no place because no node is being checked then.

**Experiment**, in a copy: these two take "yes" for a type that grows if the survey gives up. Then the error is gone for `Never<T>` to `Texts<T>`. The two programs above still have it, now from `runStep` in `versions.go`, which calls `searchParts` itself. So all callers of `searchParts` have to be checked. It wasn't tested whether taking "yes" makes other programs worse.

## Related tickets

Checked on 2026-12-25: no planned refactoring fixes this.

- **94** changes `isData` and `containsAny`, and keeps `searchParts` and its fallback. The shared search still gives up on conditional types.
- **92** merges how conversions are registered, in the code that calls this search. Build it first, to avoid conflicts.
- **93** changes the tests for the member of a union, which come later
- **73** lets model 14 generate more types that grow. It could find more programs with this error.

## Done when

- [ ] The first program is error 18200 at `x`, and not error 2589
- [ ] `same` compiles
- [ ] Every caller of `searchParts` is covered by a test with such a type, or by a sentence that says why it can't be reached
