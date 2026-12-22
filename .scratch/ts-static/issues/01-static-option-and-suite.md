# Static option, minimal library and test suite

Status: resolved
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

- [x] The hello program has baselines for all three outputs
- [x] A failing program records its errors and is not run
- [x] Turning off a strict flag together with `static` reports an error
- [x] Existing compiler baselines are unchanged

## Comments

- `static` also rejects `lib`, `noLib`, `libReplacement`, `noCheck`, `allowJs` and `checkJs`, because each would bypass its rules.
- Declaration files, JSON files, packages and referenced projects are all rejected, including through `/// <reference>`.
- `tsc --help --all` lists the new option, so its baseline changed. No compiler baseline did.
- Missing names such as `document` still suggest changing the `lib` option, which `static` does not allow. Worth fixing when the library grows (ticket 10).
