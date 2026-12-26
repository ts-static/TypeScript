# What a generic decode function needs

Status: needs-triage
Kind: feature
Milestone: 5
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: spec "Type system" and "Milestones", type theory "Generic code", ADR 0006

## Goal

Decided by the user on 2026-12-24: decoding that says where and why data doesn't fit is not built into the compiler. Instead, the language should be able to express such a function itself:

```
servers[1].port: expected a number, found a string
```

This ticket reviews the language and the type system and lists what is missing. The features then get their own tickets. Do the review before or with the design session of milestone 4, because both routes below build on it.

## What works today

Tried with the compiler of 2026-12-24 (c4971e854d):

- **Without a path, for every type.** Recursive types and unions work too:
  `const decode = <T,>(json: Json): T | Error => match(json, (v: T) => v, _ => new Error("does not fit"));`
- **With a path, for a fixed shape.** Decoders are ordinary functions, `type Decoder<T> = (json: Json, path: string) => T | Error`. `pair(string, number)` for a record `{ a, b }` prints `$.b: expected a number`. `list(d)` works for any element type.
- **The types for any record.** `T` is inferred from `{ [K in keyof T]: Decoder<T[K]> }`, and `infer` finds the type of a decoder.

## Route A: decoders are values

```ts
const server = object({ host: string, port: optional(number), tags: optional(list(string)) });
type Server = Decoded<typeof server>;
```

Only `object` can't be written. Missing:

1. Going through the keys of a `T` in generic code, with a key `K` and the value `T[K]` that belong together. `keys` and `entries` of ticket 24 are only for string-keyed objects. A key must also be known to be a string.
2. Building a mapped type from the results. This is milestone 4.
3. Stopping at the first failure: from `{ [K in keyof T]: T[K] | Error }` to `T | Error`. It is `all` of ticket 24 for records.
4. Properties that can be missing. A decoder has to say so, and the resulting type has to have `?` for exactly those.

A recursive type has to be written out, because the type of a decoder can't follow from itself (error 7022). With `const tree: Decoder<Tree> = …` and a decoder that delays the reference, `lazy(() => tree)`, it works today.

## Route B: the decoder follows from the type

`decode<Server>(json)`, with nothing else to write. In addition to 1 to 4, it needs:

5. Choosing code by a type parameter, without a value of it: is `T` a list, a record, a union or a `string`? Milestone 4 settles conditions by comparing a parameter, which isn't enough here.
6. Recursion on parts of a type. `decode<T>` that calls `decode<Element<T>>` is error 18242 today, "versions for ever larger types", even where `T` is a `string` and the branch for lists can't be reached.
7. The keys of `T` as values, although no value of type `T` exists yet, and whether each can be missing
8. The members of a union one by one, and the value of a literal type

Versions of generic functions (ADR 0006) already compile a function for each type, so none of this needs a description of types at runtime. But a function would no longer behave the same for every `T`, and its body must still be checked only once.

## First assessment

Route A needs little beyond milestone 4, and gives the messages above. Its cost is that a type is written as a value. Route B is more convenient, but 5 to 8 are a large addition: a program could inspect any type. Route B could also produce the decoders of route A, so A is not wasted if B follows.

## To settle

- Route A, B, or A first
- What a message says when no member of a union fits
- Whether one failure is reported or all of them
- Whether failures are an `Error` with a text, or have a typed `cause` with the path (see specific errors in ticket 24)

Also to settle here, by the user on 2026-12-26: whether every generic function can be stored. Error 18241 is needed today, because a caller that only sees `<T>(v: T) => string` doesn't know which versions the function has. A call through such a type could pass a description of `T`, from which a general form of the function works out its tests. Calls by name would keep their versions, so ordinary code would pay nothing. But the rules for conversions, fit, labels and `===` would be needed at runtime too. Point 5 above needs the same description.

## Done when

- [ ] The user has chosen a route
- [ ] Every missing feature has a ticket, or is part of the tickets of milestone 4
- [ ] The planned decode function is written out in this ticket, with the features that each part uses
