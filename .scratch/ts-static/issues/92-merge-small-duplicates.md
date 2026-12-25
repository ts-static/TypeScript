# Merge small duplicates in the checker

Status: ready-for-agent
Priority: normal, before tickets 73 and 93
Milestone: 1b
Blocked by: 79, which changes the same code

Spec: `.scratch/ts-static/spec.md`
Read: `docs/agents/ts-static.md` "Staying close to upstream"

## Problem

Two mechanisms are written several times. A fix in one place is easily forgotten in the others.

1. **Registering a conversion that can depend on type arguments.** `convertFrom` in `conversionwalker.go`, `read` in `labelwalker.go` and `readJoined` in `staticjoins.go` each decide whether a place needs a step for versions, add the step with its default and placeholder, and otherwise report the problem or store the conversion. `readExpression` and `readJoined` also start with the same lines.
2. **Finding the declaration of a type.** `getDeclaredObjectType` in `labels.go` and `getDeclarationOfInstance` in `equality.go` both return the declared type and its type arguments. They differ in details: only the second one leaves out the `this` type and types without type parameters, and only the first one leaves out mapped types. Labels use the first one, `===` and the proofs in `staticproofs.go` the second one.

## What to build

- One function that registers a conversion or a step, used by the three places. `convertFrom` also handles open values and reports errors in its own way, so it may share only the part about steps.
- One function that finds the declaration. For each difference, find out whether it is needed or a mistake. A difference that is needed gets a comment, and a mistake gets a test.
- Only files of ts-static change

Nothing changes in the language, the errors or the emitted code, unless a difference turns out to be a mistake.

The definition of "fit" is out of date in two places. `GLOSSARY.md` and ADR 0005 say that a value fits a type when it could be converted to it. By the type theory, the literal `3` converts to `double` but doesn't fit it, and no literal fits `decimal`. Add this exception to both.

## Related tickets

- **73** proposes to look at declarations before a plan is made. It should use the shared function, instead of adding a third one.
- **74** and **71** extend the proofs, which use `getDeclarationOfInstance`. Don't work on them at the same time.
- **78** added `readJoined`, as the third copy

## Done when

- [ ] Each mechanism exists once, or a comment says why a difference is needed
- [ ] No baseline changes, except for a mistake that was found
- [ ] The difference to upstream isn't larger than before
- [ ] `GLOSSARY.md` and ADR 0005 mention the exception
