# ts-static is parseable as TypeScript, but not a subset of it

Every ts-static program parses as TypeScript, so formatters, highlighting and `.ts` files keep working, but it has its own types and its own runtime behaviour. We started from a strict subset and gave it up because `double`, `bigint` indexes and structural `===` were worth more than compatibility with the stock compiler. New syntax is still ruled out.

## Consequences

Type checking, compiling and editor support all require this fork. Compiling a ts-static program with plain `tsc` can fail, or succeed and behave differently.
