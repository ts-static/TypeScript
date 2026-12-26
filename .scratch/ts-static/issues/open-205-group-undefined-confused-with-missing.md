# `undefined` is confused with a missing value

Status: ready-for-agent
Kind: group
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

An optional property or element is never present with the value `undefined`. In some places, the compiler doesn't tell the two cases apart:

- A value that is `undefined` stays where the type only allows a missing one (tickets 155, 178 and 180).
- An entry that is `undefined` is removed, although its type allows it once `T` is filled in (ticket 159).
- A read that can find nothing has a type without `undefined` (ticket 181).

These can also be several causes. Then the ticket is split by them.

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. If a part turns out to have another cause, move it to another ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 155 | `{ note: undefined }` satisfies `T extends { note?: undefined }` | suspected |
| 159 | An entry that is `undefined` gets lost in a dictionary of `T` | suspected |
| 178 | The spread of an optional record keeps a property that is `undefined` | suspected |
| 180 | An element that can be `undefined` gets a place that doesn't allow it | suspected |
| 181 | A generic key of a union of dictionaries can find nothing | suspected |

## Done when

- [ ] The common cause is confirmed, or parts with another cause are moved
- [ ] Every ticket in the table is resolved
- [ ] For properties, elements, entries and reads, a test covers a value that is `undefined` and one that is missing, with and without type parameters
