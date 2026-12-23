# Rest of the first standard library

Status: ready-for-agent
Milestone: 1
Blocked by: 06, 09

Spec: `.scratch/ts-static/spec.md`

## What to build

- Strings, maths and immutable array functions, including `map`, `filter`, `reduce` and `includes`
- `divide`, `parseDouble`, `parseBigint`, `toDouble`; `round`, `floor`, `ceil` to `bigint`
- `range`, `indices`; `keys`, `values`, `entries` for string-keyed objects
- `readTextFile` returning `string | Error`, and the command-line arguments

Every declaration must be true for all inputs. JavaScript functions that can return `NaN`, throw or take `number` indexes need wrappers. Callbacks may not see arguments their type doesn't mention.

Labels are separate variables (ADR 0007), and built-in JavaScript functions don't pass them on. So write generic functions such as `map` in ts-static, on top of a small primitive that builds an array from a length and a function.

## Done when

- [ ] Every function has a test with printed output, including its failure cases
- [ ] `mapValues` is not included; it belongs to milestone 4
