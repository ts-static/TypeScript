# Properties that JavaScript objects inherit

Status: resolved
Milestone: 1
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

## Problem

Found during ticket 26. Emitted objects inherit from `Object.prototype`, so a property that is missing can still be read:

```ts
const d: { [key: string]: string } = {};
d["constructor"]; // a function, but the type is `string | undefined`

const r: { toString?: () => string } = {};
r.toString; // a function, but should be undefined
```

This gives a false type, also for objects that come from `JSON.parse`: matched as a dictionary, `d["constructor"]` is a function (tried on 2026-12-24). So this ticket comes before 12. Destructuring has the same problem.

## What to build

- Reading a missing property gives `undefined`, whatever its name is. This covers accesses, destructuring, and the tests that conversions and `match` emit.
- Normal accesses to declared, required properties stay as they are
- Names to consider are those of `Object.prototype`, including `__proto__`, which can also be set by an object literal

Decided on 2026-12-24: reads check with `Object.hasOwn` where a property can be missing.

## Done when

- [x] Both examples print `undefined`, also when destructured and for a value from `JSON.parse`
- [x] `match` and conversions don't mistake an inherited property for one of the value

## Answer

`d[k]` is emitted as `__get(d, k)`, which gives `undefined` for a property that is only inherited. A pattern can't call a function, so the value that it destructures is replaced by a copy without a prototype. `checker/inherited.go` finds both.

- A name that is known is checked only if `Object.prototype` has it and the property can be missing. A key that isn't known is always checked, unless it is a number.
- Conversions and `match` read these names in the same way. `match` therefore no longer needs its own tests for them, and a missing property with such a name now also fits `undefined`, which was error 18199.
- `{ __proto__: "p" }` is emitted as `{ ["__proto__"]: "p" }`, so it is an ordinary property
- Error 18246 now also covers a pattern that needs a value both as it is and for a property that can be missing, as in `{ in: whole, in: { constructor } }`, and a computed key for a type parameter without a constraint
- In an optional chain, `v?.[f()]` calls `f` only if `v` has a value. This also applies to methods that are bound.
- Fixed on the way: a rest element with a pattern, `[a, ...[b]]`, crashed the compiler. Patterns under computed keys, as in `{ [k]: { toUpperCase } }`, were ignored. A value that patterns read both whole and in parts could be missed, depending on their order.
- `staticInheritedProperties`, `staticInheritedPatterns`, `staticInheritedPatternsErrors`, `staticInheritedGeneric` and `staticInheritedMatch` cover this, and model 9 compares random reads

Alternatives, measured with Node.js 26:

- Objects without a prototype: creating a small record takes 29 ns instead of 3, reading it 4 ns instead of 1, and Node.js prints a prefix
- Only dictionaries without a prototype: `d[k]` takes 6 ns instead of 14, or 27 with the check. Every place that creates a dictionary has to be right, and optional properties still need the check. This remains possible later.
- Removing the properties from `Object.prototype`: breaks JavaScript packages, because `{ a: 1 }.hasOwnProperty("a")` throws

Not covered: with a `target` before ES2018, a spread is emitted as `Object.assign`, which loses a property named `__proto__`. The emitted `Object.hasOwn` needs ES2022 anyway.
