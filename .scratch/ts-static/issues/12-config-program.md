# The config program and the known holes

Status: ready-for-agent
Milestone: 1
Blocked by: 02, 03, 10, 25, 30, 36

Spec: `.scratch/ts-static/spec.md`

## What to build

Write the milestone program: read a JSON config from a path given on the command line, decode it with `match`, transform it and print the result. It should handle a missing file, bad syntax and wrong types.

Add every hole listed under Testing in the spec that isn't in the suite yet.

## Done when

- [ ] The program and its failure cases have baselines. Ticket 11 later adds the runtime type checks.
- [ ] Every listed hole is rejected or gives a true type
- [ ] Awkward spots found while writing it are noted under Comments
