# In a version of a generic function, a `T` loses its properties to another member

Status: ready-for-agent
Kind: false-type
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: a false type and an exception
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006
Read: type theory "Conversion", there the note about "where the conversion is written", tickets 14 and 164, `checker/versionplans.go`

## Problem

**Since ticket 152** (2026-12-26): the first program prints `4n`, because a `Send` stays whole as a `T`. The second one is error 2345: `size` keeps the literal `1` of the constraint, which becomes the first member, `double`, also in the function written for `{ size: 1 }`. So `2n` is no longer the right result, and the type is true. **Proposed**, not confirmed by the user: that this error is right. What is left are the tests and the exclusion in model 18, which found nothing in 1,500 programs without it, but leaves them out for 154, 187 and 190 together.

```ts
type Click = () => string;
type Button = { click: Click };
type Item = Button | { price: double };
type Send = { click: Click; label: string };
const send: Send = { click: () => "sent", label: "Send" };
const keep = <T extends Item, K extends keyof T>(item: T, key: K) => {
    const all: Button | T = item;
    return { all, value: all[key] };
};
console.log(keep<Send, "label">(send, "label").all.label.length); // TypeError: Cannot read properties of undefined
```

`all` has the type `T`, but is `{ click }`. Without the read `all[key]`, the value stays whole. With it, or with a `match` on `item` that has a handler for `{ click: Click; label: string }`, the function has a version for the type arguments. There, `T` is filled in before the conversion is chosen, so `Send` converts to `Button`, the first member that it converts to. The type theory says that the member is chosen before any type argument is filled in, and that only `T` itself converts to `T`.

A number can get another type in the same way. Here, 1 has to become a `bigint`, but the version for `{ size: 1 }` converts the literal to the first member, `double`. This prints `0n` instead of `2n`:

```ts
type Failed = (error: Error) => undefined;
type Item = { size: 1 } | { size: Failed } | { size?: bigint };
const sizeOf = <T extends Item>(item: T) => { const size: Failed | double | bigint | undefined = item.size; return size; };
const next = (size: Failed | bigint | undefined): bigint => match(size, (n: bigint) => n + 1, rest => 0);
console.log(next(sizeOf<{ size: 1 }>({ size: 1 })));
```

It only happens if `T` can contain a function.

Found with model 18 (ticket 52) on 2026-12-26, at f5479906e8.

## Done when

- [ ] The first program prints `4n`, and the second one is an error
- [ ] A conversion chooses the same member in every version, which tests cover for `match`, generic keys, calls across files and nested unions
- [ ] Model 18 finds no false type without its exclusion for 190, `isLeftOut("190")`, which is then removed
