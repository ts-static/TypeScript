# Remove features that ts-static doesn't have

Status: ready-for-agent
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

With `static` on, each of these is an error with a clear message:

- `class`, `enum`, `namespace`, overloads
- `let`, `var`, assignment, `++`, `--`, `delete`
- getters and setters, also in object literals and interfaces: a getter can return a different value on each read, which makes narrowing its property false
- `while`, `do`, `for (;;)`, `for...in`, `switch`
- `unknown`, `object` and `Function`. The library keeps `unknown` only in `console.log`, until ticket 16.
- anything but a record used as `{}`, such as `const a: {} = "s"`
- `any`, `as` (except `as const`), angle-bracket assertions, `!`, `x is T` and `asserts` predicates, `@ts-ignore` and `@ts-expect-error`
- `==`, `!=`, `in`, `instanceof`
- `arguments`: its type is `{}`, so `{ y: 5, ...arguments }` has undeclared properties. (`this` is already an error since ticket 07.)
- `declare`, which claims a type or value without proof
- `try`, `catch`, `async`, `await`, generators
- intersections with primitives

`any` can also arise without being written, for example from inference. Those cases must be errors too. So must a type parameter that can't be inferred, which becomes `unknown` today.

## Done when

- [ ] Every item has a test in the suite
- [ ] `as const`, `satisfies`, `for...of` and `throw` still work
- [ ] No expression in a program without errors has type `any`
