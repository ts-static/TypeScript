# A function gets no label in generic code if a number next to it is converted

Status: ready-for-agent
Kind: incorrect-result
Part of: 204, "The type and the emitted code choose different members of a union"
Effect: `match` chooses the wrong handler
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`, ADR 0006 and 0007
Read: tickets 34 and 78, `checker/labels.go`, `checker/versionplans.go`

## Problem

```ts
type Text = () => string;
type Count = () => bigint;
type Button<T> = { size?: decimal; run: Text | T };
const text: Text = () => "text";
const generic = <T>(v: { size?: 2; run: Text }): Button<T> => v;
const written = (v: { size?: 2; run: Text }): Button<Count> => v;
const call = (b: Button<Count>): string => match(b.run, (t: Text) => t(), rest => "count");
console.log(call(generic<Count>({ size: 2, run: text })), call(written({ size: 2, run: text }))); // count text
```

The emitted `generic` converts the number, but leaves `run` without a label. If `size` is a `bigint`, or isn't in the result, the label is right. A `double` instead of the `decimal`, a required `size`, and the tuples `[2, Text]` to `[decimal, Text | T]` are wrong too.

Found with model 17 (ticket 51) on 2026-12-26, at 6547f4e2c5, and already there before 0520e88a40.

## Done when

- [ ] Both print `text`
- [ ] Tests cover `double` and `decimal`, records, tuples, lists, nested records, and a dropped property next to the function
- [ ] Model 17 finds no difference without its exclusion for 168, `isLeftOut("168")`, which is then removed
