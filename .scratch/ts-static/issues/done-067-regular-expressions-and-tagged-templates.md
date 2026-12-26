# Regular expressions and tagged templates

Status: done
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Type system", ADR 0008

## Problem

```ts
const r: { a?: bigint } = /a/;
console.log(r); // /a/
console.log(/a/ === /b/); // true

const f = (v: {} | string): string => match(v, (s: string) => "text", (o: {}) => "record");
console.log(f(/a/)); // record
```

A regular expression counts as a record without properties, because `RegExp` in the library is an empty interface that only exists because the compiler looks it up. Tagged templates are an error, but only by accident: "Cannot find global type 'TemplateStringsArray'", without a position.

Found by the review of TypeScript's rules (ticket 53) on 2026-12-25 at 45269b19cb. See also `docs/ts-static/unsound-rules.md`.

## Decided

By the user on 2026-12-25:

- Both are errors of their own in `checker/staticrules.go`, like the other removed features
- Regular expressions come back in a later milestone, with a kind of their own, see ticket 72

## Result

- Errors 18275 and 18276 in `checker/staticrules.go`. Both expressions have the type of an error, so nothing else is reported about their use. The parts of a tagged template are still checked.
- The general cause of the second error, a removed feature that is only an error because the library lacks a type, also applied to `import.meta` and `for await`. Both have an error at their position now, tested in `staticRemovedExpressions` and `staticRemovedStatements`. Every other such feature already had one. The errors without a position about `Promise`, `IterableIterator`, `Awaited`, `Disposable` and `ClassMethodDecoratorContext` still appear next to those.
- The other empty interfaces of the library are `Object`, `Function`, `CallableFunction`, `NewableFunction`, `IArguments`, `Boolean`, `Number`, `BigInt` and `Symbol`. No expression has such a type by itself, except `arguments`, which is an error. If a program writes such a name, except the three for functions, the type means `{}`: a record loses its properties, and a primitive doesn't convert to it. No type is false, tested in `staticUnsoundRules`. Whether the names stay is ticket 80.

## Done when

- [x] Both have an error at their position, tested in `staticRemovedExpressions`
- [x] The spec lists them as removed
- [x] The other empty interfaces of the library are checked: no value should have such a type
