# A value keeps undeclared properties and wrong labels if its type mentions another type parameter

Status: ready-for-agent
Kind: false-type
Part of: 202, "A `T` is treated as its constraint"
Effect: false types and wrong results
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Generic code", tickets 48 and 78, ADR 0007

## Problem

```ts
type Name = { name: string };
type Secret = { name: string; password: string };
const open = <T, U extends { item: T }>(box: U, other: T): T => box.item;
const secret: Secret = { name: "Ann", password: "1234" };
console.log(open<Name, { item: Secret }>({ item: secret }, { name: "Bob" }));

const convert = <T, U extends { item: T }>(box: U, other: T): { item: T } => box;
console.log(convert<Name, { item: Secret }>({ item: secret }, { name: "Bob" }));

type Post = { user: Name };
type Full = { user: Secret };
const author = <T extends Post, U>(post: T | { user: U }): Name | U => post.user;
console.log(author<Full, null>({ user: secret }));
const first = <T extends Name[], U>(list: T | U[]) => list[0];
console.log(first<Secret[], null>([secret]));
const stamp = <T extends Post>(post: T) => ({ ...post, time: 1.5 }).user;
console.log(stamp<Full>({ user: secret }));

const inner = <T, U extends T>(v: U, other: T): T => v;
console.log(inner<Name, Secret>(secret, { name: "Bob" }));
```

Only the last line is right. The others print the password too, although their result has the type `Name` or `{ item: Name }`. The types allow it: ticket 48 decided that a read through a constraint has the constraint's declared type and drops undeclared properties.

A function gets the label of the wrong type in the same way:

```ts
type Text = () => string;
type Count = () => bigint;
const text: Text = () => "text";
const open = <T, U extends { item: T }>(box: U, other: T): T => box["item"];
const kind = (v: [Count | Text, Text]): string => match(v, (pair: [Text, Text]) => "texts", rest => "count");
console.log(kind(open<[Count | Text, Text], { item: [Text, Text] }>({ item: [text, text] }, [text, text])));
```

This prints `count`, although the pair has two texts.

The error occurs if

- the constraint mentions another type parameter, as in `U extends { item: T }`, for reads with a name, a text and a pattern, for elements, and for conversions of the whole value
- a union has a type parameter with a constraint next to a type that mentions another one, as in `T | { user: U }`
- the read is from a spread of a `T`, and the result isn't annotated

Without the other type parameter, the values are converted.

Found with model 17 (ticket 51) on 2026-12-26, and already there in the compilers from before 0520e88a40 and 15673808b3.

Model 18 (ticket 52) found two more places on 2026-12-26, at f5479906e8. A read from the spread of a `T` can also have another number than its type says, and a pattern on a `T | [T, "x"]` keeps undeclared properties:

```ts
const sizeOf = <T extends { size: 2 | double }>(v: T): (double | T)[] => [{ ...v, id: 1 }.size];
const head = <T extends Name[]>(v: T | [T, "x"]) => (([first]) => first)(v);
```

## Done when

- [ ] `sizeOf<{ size: 2 }>({ size: 2 })` gives the `double` 2, as with `[v.size]`, and `head<Secret[]>([secret])` has no password
- [ ] Model 18 finds no false type without its exclusion for 153, `isLeftOut("153")`, which is then removed
- [ ] All lines of the first program print no password, and the second prints `texts`
- [ ] Tests cover reads by name, text, key, pattern and `?.`, elements, whole values, spreads, functions, and calls across files
- [ ] Model 17 finds no difference without its exclusion for 153, `isLeftOut("153")`, which is then removed
