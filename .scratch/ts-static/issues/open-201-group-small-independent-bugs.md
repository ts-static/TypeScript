# Small independent bugs

Status: ready-for-agent
Kind: group
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

These bugs have causes of their own, and most have small fixes. They share a ticket only so that they are planned and fixed together.

Ticket 200 comes first: values keep a property that their type doesn't declare, its cause is known, a fix was tried, and ticket 93 needs it.

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. Each has a cause of its own.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 200 | A recursive union in a dictionary isn't converted | own |
| 197 | A constant that is compared with `true` or `false` narrows its source to `never` | own |
| 151 | The compiler crashes for an unnamed generic function in an exported one | own |
| 179 | The compiler crashes if an object literal has a name twice, next to a computed key | own |
| 188 | The compiler crashes for the spread of a value with an error into a tuple | own |
| 176 | A `.d.ts` file says `1` for a type that was written as `1.0` | own |
| 189 | A `.d.ts` file says that an inferred dictionary inside of a record is a record | own |

## Done when

- [ ] Every ticket in the table is resolved
- [ ] The other places with the cause of each bug are checked, or recorded as findings
