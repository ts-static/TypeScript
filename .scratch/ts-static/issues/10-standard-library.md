# Rest of the first standard library

Status: ready-for-agent
Milestone: 1
Blocked by: 09, 23

Spec: `.scratch/ts-static/spec.md`

## What to build

- Strings, maths and immutable array functions, including `map`, `filter`, `reduce` and `includes`
- `divide`, `parseDouble`, `parseBigint`, `toDouble`; `round`, `floor`, `ceil` to `bigint`
- `range`, `indices`; `keys`, `values`, `entries` for string-keyed objects
- `readTextFile` returning `string | Error`, and the command-line arguments

Every declaration must be true for all inputs. JavaScript functions that throw or take `number` indexes need wrappers. `NaN` is a `double`, but a function whose failure JavaScript reports as `NaN`, such as `parseDouble`, says so in its result type. Callbacks may not see arguments their type doesn't mention.

Labels are stored with functions (ADR 0007), so built-in JavaScript functions such as `map` keep them and can be used.

## Done when

- [ ] Every function has a test with printed output, including its failure cases
- [ ] `mapValues` is not included; it belongs to milestone 4
