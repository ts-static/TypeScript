# Remove features that ts-static doesn't have

Status: resolved
Milestone: 1
Blocked by: 01

Spec: `.scratch/ts-static/spec.md`

## What to build

With `static` on, each of these is an error with a clear message:

- `class`, `enum`, `namespace`
- overloads in every form, including types with several call signatures and intersections of functions, until ticket 17
- `let`, `var`, assignment, `++`, `--`, `delete`
- getters and setters, also in object literals and interfaces: a getter can return a different value on each read, which makes narrowing its property false
- `while`, `do`, `for (;;)`, `for...in`, `switch`
- `unknown`, `object` and `Function`. The library keeps `unknown` only in `console.log`, until ticket 16.
- anything but a record used as `{}`, such as `const a: {} = "s"`
- type predicates that TypeScript infers, until ticket 17
- `any`, `as` (except `as const`), angle-bracket assertions, `!`, `x is T` and `asserts` predicates, `@ts-ignore` and `@ts-expect-error`
- `==`, `!=`, `in`, `instanceof`
- `arguments`: its type is `{}`, so `{ y: 5, ...arguments }` has undeclared properties. (`this` is already an error since ticket 07.)
- `declare`, which claims a type or value without proof
- `@ts-nocheck`, `new.target`, and interfaces in a file without imports or exports that add to a type of the library
- `try`, `catch`, `async`, `await`, generators
- intersections with primitives

`any` can also arise without being written, for example from inference. Those cases must be errors too. So must a type parameter that can't be inferred, which becomes `unknown` today. If it has a constraint or a default, that is used instead.

## Done when

- [x] Every item has a test in the suite
- [x] `as const`, `satisfies`, `for...of` and `throw` still work
- [x] No expression in a program without errors has type `any`

## Comments

- The rules are in `checker/staticrules.go`, a walk over each file after it was checked. `this` and `arguments` are reported where the checker resolves them, and comments such as `@ts-ignore` in `compiler/program.go`, where they no longer hide anything.
- Assigning to a constant or a property keeps the more specific message it already had.
- `any` and `unknown` that nobody wrote are only looked for in files without other errors, because an error often causes more of them. The search includes parts of types, such as `(x: string) => any`, which is as unsafe as `any` itself. `console.log` may still mention `unknown` in its parameters. The search stops five levels deep, because some types never end. A deeper `any` is reported once an expression reaches it.
- Calling a value that isn't a function, such as `(1)()`, was accepted with type `any`, because the library's `Function` is empty. It is now an error.
- The compiler no longer uses a type of the project where it looks up a global one, such as `ImportMeta`.
- `import.defer(...)` crashed the search for conversions of ticket 07. Fixed here.
- Checked by compiling the compiler tests with `static`: 1,915 files without errors, after replacing features such as `let`, contain no `any`. All 13,283 original files compile without a crash. The scripts are not part of the repo.
- Until the library has `Omit` (ticket 10), `const { a, ...rest } = v` with `v: T` is an error that says `rest` has type `any`.
- Not covered: `this` as a type, as in `{ self: this }`.
