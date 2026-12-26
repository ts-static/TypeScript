# The type and the emitted code choose different members of a union

Status: ready-for-agent
Milestone: 1b
Blocked by: 152 for tickets 185 and 195, check again after it

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

The emitted conversion chooses a member of a union for a value. In some places, the compiler finds out on its own, by other rules, which member that is, and gets another answer:

- after an assignment, by TypeScript's rules for narrowing (tickets 187 and 154)
- in a version of a generic function, where the type arguments are filled in before the member is chosen (ticket 190)
- for a known key next to a computed one (ticket 185)
- when labels of functions and conversions of numbers meet in one value (tickets 168 and 195)

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. If a part turns out to have another cause, move it to another ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 154 | A function gets a wrong label from a constant with a wider type | from its text |
| 187 | A constant with a union type is narrowed to another member than the value has | from its text |
| 190 | In a version of a generic function, a `T` loses its properties to another member | from its text |
| 168 | A function gets no label in generic code if a number next to it is converted | suspected |
| 185 | A known key has a type that the value under a computed key lost | suspected |
| 195 | A number after a spread becomes a `double` if the literal has a function | suspected |

## Done when

- [ ] The common cause is confirmed, or parts with another cause are moved
- [ ] Every ticket in the table is resolved
- [ ] The member is chosen in one place, and the narrowed type, the labels, the versions and the known keys use its answer, or a test compares them
