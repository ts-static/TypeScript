# `match` and tests misjudge which values a `T` can have

Status: ready-for-agent
Kind: group
Milestone: 1b
Blocked by: 136 for ticket 145 only

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

The compiler asks which values a `T`, or a spread of it, can still have, and gets a wrong answer:

- The constraint of a spread isn't split into the members of the constraint of `T` (ticket 157).
- Handlers for all functions of a constraint don't count as covering a `T` (ticket 158).
- A test that leaves no value for a type argument is ignored (ticket 145).

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. If a part turns out to have another cause, move it to another ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 157 | `match` misjudges a spread of a `T` | suspected |
| 158 | Handlers for all functions of a constraint don't cover a `T` | suspected |
| 145 | A call is an error if a test leaves no value for its type argument | suspected |

## Done when

- [ ] The common cause is confirmed, or parts with another cause are moved
- [ ] Every ticket in the table is resolved
- [ ] `match` accepts the same handlers for a `T`, a spread of it, and the members of its constraint, or the type theory names the exception
