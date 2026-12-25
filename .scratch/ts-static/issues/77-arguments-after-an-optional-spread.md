# Arguments after the spread of an optional element

Status: ready-for-agent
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

- [ ] The programs are errors, also with `new`, with a rest parameter and in generic functions
- [ ] `label(...names, "c")` still works if both parameters are a `string`, with printed output
- [ ] A spread as the last argument still works, also with optional elements
- [ ] The row in `docs/ts-static/unsound-rules.md` is changed
