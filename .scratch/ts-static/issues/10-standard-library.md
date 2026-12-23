# Library for the config program

Status: ready-for-agent
Milestone: 1
Blocked by: 26, 32

Spec: `.scratch/ts-static/spec.md`

## What to build

Only what the program of ticket 12 uses. The rest is ticket 24.

- `readTextFile` returning `string | Error`, and the command-line arguments
- `map` and `filter` for arrays, and a few string functions such as `join`
- Functions that convert a `decimal` to a `double` and to a `bigint`, because `match` doesn't. To settle: their names, and their results for a fraction as a `bigint`, a number too large for a `double`, and an exponent so large that the `bigint` would use up the memory.
- Anything else that turns out to be needed while writing the program

Every declaration must be true for all inputs. JavaScript functions that throw or take `number` indexes need wrappers. Callbacks may not see arguments their type doesn't mention.

Reading a method without calling it, as in `const { map } = xs`, binds it (ticket 26). Test this for `map`, which is generic.

Labels are stored with functions (ADR 0007), so built-in JavaScript functions such as `map` keep them and can be used.

## Done when

- [ ] Every function has a test with printed output, including its failure cases
