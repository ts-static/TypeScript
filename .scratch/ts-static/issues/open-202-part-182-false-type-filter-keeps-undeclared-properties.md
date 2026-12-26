# `filter` on a `T` keeps undeclared properties if the elements have a function

Status: ready-for-agent
Kind: false-type
Part of: 202, "A `T` is treated as its constraint"
Effect: a false type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Generic code", ticket 48

## Problem

```ts
type Click = (event: { x: double }) => string;
type Button = { label: string; click: Click };
type Secret = { label: string; click: Click; password: string };
const visible = <T extends Button[]>(buttons: T) => buttons.filter(b => b.label !== "");
const button: Secret = { label: "Send", click: e => "sent", password: "1234" };
const [first] = visible<Secret[]>([button]);
const settings = first === undefined ? undefined : { password: 1.5, ...first };
console.log(settings?.password); // 1234, although it is a double
```

The result has the type `Button[]`, but `filter` returns the elements as they are. With a `click` of the type `() => string`, or without a function, the emitted code converts them. `buttons[0]` and `v.list` for a `T extends { list: Button[] }` are right too.

It also happens for elements with a property of the type `Json`, as in `<T extends { data: Json }[]>(entries: T) => entries.filter(e => true)`.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The program prints 1.5
- [ ] Tests cover `filter` and `map`, functions with and without parameters, `?.`, and functions inside of nested records and lists
- [ ] Model 18 finds no false type without its exclusion for 182, `isLeftOut("182")`, which is then removed
