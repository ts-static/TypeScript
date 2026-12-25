# Rest of a dictionary next to a computed key

Status: ready-for-agent
Priority: medium, after ticket 79
Milestone: 1b
Blocked by: 78, which changes the same code

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Types and values" and "Literals with keys that aren't known", tickets 65 and 76

## Problem

```ts
type Prices = { shipping: 5; [item: string]: double };
const without = (prices: Prices, item: string): { [item: string]: double } => {
  const { [item]: _, ...rest } = prices; // error 18273 since ticket 65
  return rest;
};
```

Ticket 65 bans every rest element next to a computed key, unless the type of the key is a single literal. That also bans the usual way to leave out one entry of a dictionary.

## Decided

By the user on 2026-12-25. It changes the rule of ticket 65 for dictionaries:

- Next to a computed key, the `rest` of a dictionary forgets every named key that the computed key could match. The type of the entries covers them, and their values convert to it, as in `const plain: { [item: string]: double } = prices`: `5` becomes `5.0`, properties are dropped, and functions get labels.
- A named key that the computed key can't match stays: with a key `"tea" | "milk"`, `rest` keeps `shipping: 5`
- For a dictionary without named keys, `rest` has the type of the dictionary. This holds for every type of key, also for `K extends string`.
- Records stay an error, because no type of entries covers a forgotten key. Optional properties for the possible keys, `{ name?: string; email?: string; id: bigint }`, would be a separate extension.
- A dictionary whose type is a type parameter stays an error, because its named keys aren't known
- `const { shipping, [item]: _, ...rest } = prices` stays an error for now, because it needs `shipping` both as it is and converted (error 18274, ticket 76)

## Done when

- [ ] The program compiles, with printed output for `"tea"` and `"shipping"`
- [ ] Tests cover dictionaries without named keys, keys that can't match a named key, entries that are records and lose properties, functions that need labels, defaults, nested patterns, parameters and generic keys
- [ ] The cases that stay errors are tested, and error 18273 describes the new rule
- [ ] The spec, the type theory, `unsound-rules.md` and the playground's step about rest elements describe the new rule
