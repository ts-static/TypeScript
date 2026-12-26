# A `T` is treated as its constraint

Status: ready-for-agent
Kind: group
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`
Read: the tickets in the table below, with their `Read:` lines

This ticket groups bugs, see "Bugs" in `docs/agents/ts-static.md`. The tickets below keep their programs, decisions and "Done when" lists.

## Problem

The compiler replaces a `T` by its constraint in some places, for example in a read, on the right side of `??`, in a pattern with a default, or in the spread of a `T | undefined`. TypeScript does the same, where it only makes a type less exact. In ts-static, the type also decides how the value is converted, so one of two things goes wrong:

- The value is converted to the constraint, or to an earlier member of it, and loses properties (tickets 156 and 163).
- The type says that the value was converted, but the emitted code keeps it whole, with undeclared properties (tickets 153, 182, 184 and 193, and 192 before ticket 152).

Ticket 48 decided that a read through a constraint has the constraint's declared type and drops undeclared properties. That stays.

## Parts

Grouped from the texts of the tickets on 2026-12-26, without running their programs again. If a part turns out to have another cause, move it to another ticket.

| Ticket | Problem | Cause |
| --- | --- | --- |
| 153 | A value keeps undeclared properties and wrong labels if its type mentions another type parameter | from its text |
| 156 | A read from a `T` converts the value to an earlier member of the constraint | from its text |
| 163 | `v ?? w` loses properties of a `T` whose constraint is a union | from its text |
| 182 | `filter` on a `T` keeps undeclared properties if the elements have a function | from its text |
| 184 | The spread of an optional `T` keeps undeclared properties | from its text |
| 192 | A read from a `T` keeps an undeclared property that another member declares | done with ticket 152 |
| 193 | A pattern with a default gives an optional `T` the type of its constraint | from its text |

## Done when

- [ ] The common cause is confirmed, or parts with another cause are moved
- [ ] Every ticket in the table is resolved
- [ ] All places where a `T` is replaced by its constraint are listed, and each either keeps the `T` or converts the value to the type that it gets
