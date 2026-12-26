# Conversions of a `T` next to other types

Status: ready-for-agent
Milestone: 1b
Blocked by: 152 for tickets 166 and 191, which it can change

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

A `T` alone is converted correctly, or is an error. Next to another type in the source or target, or inside of a record or list, other code plans the conversion:

- Next to another type parameter in the target, `fillMember` in `checker/conversions.go` chooses the member in another way (ticket 164, and probably 194).
- Inside of a list or record, or next to another record, an error is missing that the `T` alone has (tickets 186, 191 and 196).
- Next to a literal, a value that could belong to both counts as a `T` (ticket 166, which has a decision by the user).

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. If a part turns out to have another cause, move it to another ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 164 | A type parameter in the target changes how a `T` is converted | from its text |
| 194 | A literal in a `T` doesn't become a `double` if the target mentions another type parameter | from its text |
| 166 | A literal next to a `T` with numbers in its constraint keeps its type | suspected |
| 186 | A `T` in a list converts to a dictionary with entries of another type | suspected |
| 191 | The error for an optional property of a `T` is missing next to another record | suspected |
| 196 | A conversion of a `T` that isn't supported has no error inside of a record or list | suspected |

## Done when

- [ ] The common cause is confirmed, or parts with another cause are moved
- [ ] Every ticket in the table is resolved
- [ ] A `T` converts in the same way, or gives the same error, alone, next to other types, and inside of records, lists, tuples and dictionaries
