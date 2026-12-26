# A recursive union in a dictionary isn't converted

Status: ready-for-agent
Kind: false-type
Part of: 201, "Small independent bugs"
Effect: a false type without an error
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: type theory "Conversion" and "Recursive types"

## Problem

```ts
type Folder = { files: { [name: string]: Folder } } | { size: bigint; secret: string };
type Public = { files: { [name: string]: Public } } | { size: bigint };
const publish = (f: Folder): Public => f;
console.log(publish({ files: { a: { size: 1, secret: "x" } } }));
```

This prints `{ files: { a: { size: 1n, secret: "x" } } }`. The `secret` should be dropped at every level, but only a `Folder` that is a file itself loses it. The same types with `Folder[]` instead of the dictionary work, and so do these if `{ files }` loses a property of its own.

Found on 2026-12-26 in the experiment of ticket 93, with a random test of recursive types, with the compiler at f5479906e8. The emitted tests have nothing to do with it.

## Cause

`indexSignaturesIdenticalTo` in `relater.go`, which is upstream's code, returns `TernaryTrue` also if comparing the types of the entries gave only `TernaryMaybe`, "identical if the types that are being compared are". Comparing `Folder` with `Public` therefore stores for good that their first members are identical. `Folder` and `Public` then turn out to be different, but `buildIn` finds the stored answer for the members and plans no conversion (`isIdenticalWithoutParts`).

With the results of `isRelatedTo` combined by `&=`, as `propertiesIdenticalTo` does, the program above and 690 conversions of random recursive types were right. That was only tried, and isn't built.

The other callers of the identity relation can be affected too: for example `===`, conditional types, labels (`includes`) and the search for duplicates in unions.

## Done when

- [ ] The program above drops every `secret`, with a test for dictionaries, dictionaries with known keys, and a list in a dictionary
- [ ] The other callers of `isTypeIdenticalTo` were checked for the same cause
- [ ] A random test covers recursive types in dictionaries, for example model 6, see ticket 93
