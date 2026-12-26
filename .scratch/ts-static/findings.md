# Findings in ts-static

Confirmed bugs that aren't sorted into tickets yet. `docs/agents/ts-static.md`, "Bugs", says when to add, sort and remove them.

Each entry has the next free ID, which is never used again, also after the entry is gone. Add it at the end, and raise the number below.

Next ID: F4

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

- **Is:** `{ title: 'Go' }`, because the type is `{ title: string } | { title?: string; id: bigint }`
- **Should be:** `{ title: 'Go', id: 7n }`, because `bigint` comes first in the type argument. With `"n" | "s"` instead of the two keywords, the order is right.
- **Found:** 2026-12-26, 70d39b4c64, while collecting examples for ticket 152
- **Area:** `hasWrittenOrder` in `checker/staticunions.go`. Its comment says that the position of `string` can't change the result of a conversion, but a type that is computed for each member takes its order from it. The same may hold for mapped types with `as`, and for `null`, `undefined` and `boolean`.

## F2: A call of a union of functions drops a property that one of them declares

```ts
type Person = { name: string; phone?: string };
type Company = { name: string; vat?: string };
const either = <S, T>(first: boolean, left: S, right: T): S | T => first ? left : right;
const forPerson = (p: Person) => p.phone ?? "no phone";
const forCompany = (c: Company) => c.vat ?? "no vat";
const run = either(false, forPerson, forCompany);
const acme: Company = { name: "Acme", vat: "U1" };
console.log(run(acme));
```

- **Is:** `no vat`. The argument is converted to `Person`.
- **Should be:** `U1`. "Using a union value" in the type theory says that the call takes the intersection of the parameters.
- **Found:** 2026-12-26, 70d39b4c64, while collecting examples for ticket 152
- **Area:** the signature of the union probably comes from only one member, because the two convert to each other. Check again after ticket 152.

## F3: A function that a generic function returns gets the label of an earlier member

```ts
const either = <S, T>(first: boolean, left: S, right: T): S | T => first ? left : right;
const hi: () => string = () => "hi";
const hello: (name: string) => string = name => name;
const longFirst = either(false, hello, hi); // hi, as an `S | T`
console.log(match(longFirst, (s: () => string) => "short", _ => "long"));
```

- **Is:** `long`
- **Should be:** `short`, as for `either(true, hi, hello)`. The member is chosen before the type arguments are filled in (ADR 0004), so `hi` belongs to `T`. A record stays whole in the same place.
- **Found:** 2026-12-26, 70d39b4c64, while collecting examples for ticket 152
- **Area:** the version of `either` probably chooses the label by the first member that the type converts to
