# A function gets a wrong label from a constant with a wider type

Status: ready-for-agent
Kind: incorrect-result
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: a function is called with the wrong type
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: ADR 0007, tickets 34 and 78, `checker/labels.go`

## Problem

```ts
type Text = () => string;
type Count = () => bigint;
const count: Count = () => 7;
const describe = <T extends Count | Text>(v: T): string => {
    const w: Text | Count | T = v;
    return match(w, (text: Text) => text().toUpperCase(), rest => "count");
};
console.log(describe<Count | Text>(count));
```

This calls `count` as a `Text`, and throws "text(...).toUpperCase is not a function".

The label is written for the order of `w`, `Text | Count | T`. But it is read with the type that `w` has after the assignment, which is narrowed to `T`, and there `Count` comes first. The same function without a type parameter is right. It also happens if the value comes from a `match`:

```ts
const s: string | Text | Count | T = match(v, (t: Text) => "0", (c: Count) => c, rest => rest);
```

Found with model 17 (ticket 51) on 2026-12-26, and reproduced with the compiler at a617b3311f.

## Done when

- [ ] Model 18 finds no false type without its exclusion for 154, `isLeftOut("154")`, which is then removed
- [ ] The program prints `count`, and so do its variants with every order of `Text`, `Count` and `T`, and with `null` or `string` in the union
- [ ] Tests cover constants, properties, elements of a list and the results of `match`, passed on, returned and called
- [ ] Model 17 finds no difference without its exclusion for 154, `isLeftOut("154")`, which is then removed
