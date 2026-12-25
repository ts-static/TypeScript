# Arguments after the spread of an optional element

Status: resolved
Priority: high, before new features
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Elements that move", ticket 68

## Problem

```ts
const greet = (name?: string, age?: bigint): string | undefined => name;
const names: [string?] = [];
const ages: [bigint?] = [1];
const name: string | undefined = greet(...names, ...ages);
console.log(name); // 1n
console.log(greet(...names, 1)); // 1n
```

If `names` is empty, the next argument moves to its parameter. This is the general cause of ticket 68, which fixed it for array literals and tuple types. A call replaces the spread of a tuple by one argument for each element (`getEffectiveCallArguments` in `checker/checker.go`), and checks each against the parameter at its place. The same happens with `new`, and for a rest parameter: `<T extends (string | bigint | undefined)[]>(...values: T)` gets the type argument `[string | undefined, bigint | undefined]`.

Found with ticket 68 on 2026-12-25 at e2abbca080.

## Decided

By the user on 2026-12-25:

- An argument that can move has to convert to every parameter that it can move to, which is the rule of ticket 68. Both calls above are errors, and `greet(...names, ...others)` with `others: [string?]` stays allowed if the second parameter is a `string` too.
- If an argument needs a different conversion for each of these parameters, that is an error at first, such as `{ x: bigint }` for one and `{ y: bigint }` for the other
- Rejected: every argument after such a spread is an error
- To keep an argument in its place, a program writes `greet(names[0], 1)`

## Done when

- [x] The programs are errors, also with `new`, with a rest parameter and in generic functions
- [x] `label(...names, "c")` still works if both parameters are a `string`, with printed output
- [x] A spread as the last argument still works, also with optional elements
- [x] The row in `docs/ts-static/unsound-rules.md` is changed

## Comments

Built on 2026-12-25 in `checker/staticarguments.go`, together with ticket 78. The tests are `staticArgumentMoves.ts` and `staticArgumentMovesErrors.ts`.

- **Arrays have the same bug:** `greet(...strings)` and `greet(...strings, 1)` gave a `string` to the `bigint`. Both are errors now. A spread at the end is fine if its elements fit all parameters that they can reach.
- A parameter that needs a value can get none if the spread is empty. That is error 18278.
- **Inferred type arguments:** `all(...names, ...ages)` for `(...values: T)` gives `T` the type of the literal `[...names, ...ages]`. So `all(...names)` is a `[string?]`, no longer a `[string | undefined]`.
- For a rest parameter with a tuple type, the arguments are compared as one tuple
- **Different conversions** for the parameters are error 18279, also where only the type arguments show it. That includes labels of functions, and a literal for a `bigint` and a `double`.
- **Combinations with tests:** constructors, rest parameters, generic code and its versions, functions that need labels, and functions that are known only by a constraint (error 18201, as for other arguments)
- **Random programs:** some 5,000 calls with spreads of records in random order. The compiler from before gave a wrong result in 113 of 800, the new one in none.
