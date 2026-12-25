# Rest of a dictionary next to a computed key

Status: done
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

- [x] The program compiles, with printed output for `"tea"` and `"shipping"`
- [x] Tests cover dictionaries without named keys, keys that can't match a named key, entries that are records and lose properties, functions that need labels, defaults, nested patterns, parameters and generic keys
- [x] The cases that stay errors are tested, and error 18273 describes the new rule
- [x] The spec, the type theory, `unsound-rules.md` and the playground's step about rest elements describe the new rule

## Result

- `getRestOfDictionary` in `checker/staticrestkeys.go` finds the type, and `getForgottenReader` there converts the values. The tests are `staticDictionaryRest` and `staticDictionaryRestErrors`.
- Error 18273 says that a dictionary whose type is known works
- **Still an error (18274):** a key such as `"shipping" | "tea"` or `K extends string` next to `{ shipping: 5; [item: string]: double }`. The type of the variable for the key keeps the `5`, or depends on `K`, but `rest` needs `5.0`. With `const key: string = item`, the pattern with `key` works. Every key works if the value needs no conversion. If it only needs a label, every key that is not generic works.
- In a union of dictionaries, each member forgets its own keys. It is an error (18274) if the variable for the key needs another conversion than `rest`, as for `{ [key: string]: double } | { a: 1.5; [key: string]: decimal }`.
- About 6,000 random comparisons, also with parameters and with the value of the key: `rest` was the same as after a conversion to a dictionary without named keys
