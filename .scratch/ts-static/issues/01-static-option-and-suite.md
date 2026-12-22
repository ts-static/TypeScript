# Static option, minimal library and test suite

Status: ready-for-agent
Milestone: 1
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

## What to build

A project with `"static": true` compiles `console.log("hello")` against its own library, and a new `static` test suite records the result.

- Add the option in `tools/scripts/tsc/options.ts` and regenerate; don't edit the `*_generated.go` files by hand
- `static` turns on all strict checks, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Switching one off is a configuration error.
- `GetDefaultLibFileName` (`tsc/internal/tsoptions/enummaps.go`) returns the new library. The checker looks up global types such as `Array` by name at startup (`checker.go`), so the library must declare those it needs.
- Importing anything other than a ts-static file is an error
- Add the suite under `tsc/testdata/tests/cases/static/`. It records errors, emitted JavaScript and printed output. `jstest/node.go` runs Node but returns a JSON value, so capturing printed output needs a new helper.

## Done when

- [ ] The hello program has baselines for all three outputs
- [ ] A failing program records its errors and is not run
- [ ] Turning off a strict flag together with `static` reports an error
- [ ] Existing compiler baselines are unchanged
