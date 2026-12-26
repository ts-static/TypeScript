# Findings in ts-static

Confirmed bugs that aren't sorted into tickets yet. `docs/agents/ts-static.md`, "Bugs", says when to add, sort and remove them.

Each entry has the next free ID, which is never used again, also after the entry is gone. Add it at the end, and raise the number below.

Next ID: F6

Format:

````md
## F0: What goes wrong, in one line

```ts
// the smallest program that shows it
```

- **Is:** what it prints, or which error it gives
- **Should be:** the right result, and the rule that says so if it isn't obvious
- **Found:** date, commit, and how, such as the model with its seed
- **Area:** the suspected code or a related ticket, if known
````

## Unsorted

## F1: A conditional type puts its members in another order than the type argument

```ts
type Boxed<T> = T extends string ? { title: T } : { title?: string; id: T };
const full = { title: "Go", id: 7 };
const box: Boxed<bigint | string> = full;
console.log(box);
```

- **Is:** error 18299 since ticket 152, and `{ title: 'Go' }` without an error before, because the type is `{ title: string } | { title?: string; id: bigint }`
- **Should be:** `{ title: 'Go', id: 7n }`, because `bigint` comes first in the type argument. With `"n" | "s"` instead of the two keywords, the order is right.
- **Found:** 2026-12-26, 70d39b4c64, while collecting examples for ticket 152
- **Area:** `hasWrittenOrder` in `checker/staticunions.go`. Its comment says that the position of `string` can't change the result of a conversion, but a type that is computed for each member takes its order from it. The same may hold for mapped types with `as`, and for `null`, `undefined` and `boolean`.
- **Checked again:** 2026-12-26 with ticket 152: the order is still wrong, but no longer loses data without an error. Giving `string` and `null` their written position in `hasWrittenOrder` fixes this program, and `null` too. But then `console.log([1.5, 2])` prints `[ 1.5, 2n ]`, probably because the type that `console.log` expects chooses the type of the `2`. That has to be solved first. It also changes the order in 146 baselines, mostly in the text of types.

## F4: The text of error 18219 is no longer true

```ts
type Animal = { name: string };
type Dog = { name: string; breed: string };
type Pet = Animal | Dog;
```

- **Is:** error 18219, "Every value of type 'Dog' would become the earlier member 'Animal' of this union"
- **Should be:** the same error with another reason. Since ticket 152, a `Dog` stays a `Dog`. The error is still right, because a value of another type, such as `{ name, breed, age }`, can never become a `Dog` without error 18299.
- **Found:** 2026-12-26, with ticket 152, which left the error as it is
- **Area:** `diagnosticMessages.json`, and the baselines with this error. **Proposed** text, not confirmed by the user: "Every value of type '{0}' also fits the earlier member '{1}' of this union. Write '{0}' before '{1}'."

## F5: A required property disappears if another entry of the dictionary is `undefined`

```ts
const f = <T>(v: { y: T; [key: string]: T | string | undefined }): { y: T; [key: string]: T | string } => v;
console.log(f<undefined>({ y: undefined, z: undefined }));
```

- **Is:** `{}`, but the type of the result is `{ y: undefined; [key: string]: string | undefined }`
- **Should be:** `{ y: undefined }`, or an error. If the target mentions `undefined` itself, it is error "not supported yet".
- **Found:** 2026-12-26, with ticket 152, while fixing what model 18 found with seed 594742. The compiler before ticket 152 does the same.
- **Area:** the end of `fillRecord` in `checker/conversions.go`: a dictionary is copied with all its properties, so either all or none of them can be `undefined`. The check for the error doesn't consider that a `T` can be `undefined`.
