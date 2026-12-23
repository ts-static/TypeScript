# Reading a method binds it

Status: ready-for-agent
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

- [ ] Each way to read a method has a test with printed output
- [ ] A test shows that the value is evaluated once
- [ ] The emitted JavaScript of plain calls doesn't change
