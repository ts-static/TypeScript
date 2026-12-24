# Reading a method binds it

Status: resolved
Milestone: 1
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0008

## Problem

Ticket 10 adds methods to strings and arrays. Without this ticket, this compiles and crashes, because JavaScript loses `this`:

```ts
const upper = s.toUpperCase;
upper(); // TypeError: String.prototype.toUpperCase called on null or undefined
```

## What to build

- A method that is read without being called gives a function bound to its value. This covers `s.toUpperCase`, `s?.toUpperCase`, destructuring in variables and parameters, and later `match` handlers.
- The value is evaluated once: `getName().toUpperCase` calls `getName` once.
- Calls such as `s.toUpperCase()` are emitted as today
- A function stored in a record isn't a method. It is not bound, and keeps its label (ADR 0007), also where the value is a union of a record and a nominal type.
- A bound generic method is a stored generic function, so it is an error if it needs several versions (ADR 0006, ticket 14)

The library has no suitable method yet. Add `toUpperCase` here to test with: unlike `map`, it needs no wrapper for its arguments. This ticket also applies to the classes of ticket 27.

## Done when

- [x] Each way to read a method has a test with printed output
- [x] A test shows that the value is evaluated once
- [x] The emitted JavaScript of plain calls doesn't change

## Answer

`const f = s.toUpperCase` is emitted as `__bind(s, "toUpperCase")`. A pattern can't call a function, so the value that it destructures is replaced by a record with the bound methods, as labels are already added. `checker/methods.go` finds the methods, and explains both.

- Covered are properties, optional chains, keys such as `s[key]`, and patterns in variables, parameters, `for...of` and handlers of `match`, also nested and with default values
- Type parameters need no versions, because the emitted code is the same for every type
- `__bind` leaves the own properties of a value alone. So the function of a record in `string | { toUpperCase: … }` isn't bound.
- A bound method gets a label if the type of the result needs one, as in `string | { toUpperCase: () => bigint }`
- New error 18246: a pattern needs a value both as it is and for its methods, as in `{ name, name: { toUpperCase } }`, or reads a character of a string by its index and destructures it
- Fixed on the way: `s[k]` with `k: K extends "length"` gave a plain number with type `bigint`. A key that is either `"length"` or another name is error 18223.
- Not tested: calling `v.m(o)` on a union of a string and a record, where the function of the record declares fewer properties than `o` has. The call converts `v.m` first, but no method of the library has parameters yet. Ticket 10 can test it.
- Not tested: a bound generic method that needs several versions. The library has no such method, and classes come with ticket 27.
- `staticMethods`, `staticMethodsGeneric`, `staticMethodsUnions` and `staticMethodsErrors` cover this
