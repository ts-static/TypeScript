# Classes as nominal types

Status: resolved
Milestone: 1b
Blocked by: 09, 26, 30

Spec: `.scratch/ts-static/spec.md`, ADR 0008

## What to build

```ts
class Email {
    private constructor(public domain: string, private text: string) {}
    static parse(text: string): Email | Error { /* … */ }
    show(): string { return this.text; }
}
```

- A class is always nominal. TypeScript compares classes without private members by their structure.
- **Allowed:** fields, parameter properties, `private`, a constructor, methods and static functions
- **Errors:** `extends`, `implements`, `abstract`, `protected`, type parameters, getters and setters, static fields and blocks, class expressions, and classes that aren't at the top level of a file
- Fields are immutable without `readonly`. Only the constructor assigns them, with the conversion that any other assignment has.
- While a value is being created, in the constructor and in field initializers, `this` can only be used as `this.field`, and not inside a function
- In methods, `this` has the type of the class, also in arrow functions inside them. Everywhere else it stays an error, including static functions and an ordinary `function` inside a method.
- `match` is the only way to test for a class (ADR 0005), with a handler such as `(e: Email) => …`. A handler without a type, such as `({ domain }) => …`, also selects classes with a public member of that name, and binds methods (ticket 26).
- A class never converts to or from a structural type, and spreading its value into a record is an error
- `===` compares all fields, including private ones, but not methods. Until ticket 08 it is error 18224.

### What TypeScript already reports

Checked with `--strict`, for a field `b` that isn't assigned yet:

| | TypeScript | At runtime |
| --- | --- | --- |
| `this.b.length` in the constructor | error 2565 | |
| `a = this.b.length` as initializer | error 2729 | |
| `this.size()`, in the constructor or as initializer | nothing | crashes |
| `len(this)` | nothing | crashes |
| `const self = this; self.b.length` | nothing | crashes |
| `() => this.b.length`, called early | nothing | crashes |

`{ ...email }` has the type `{ domain: string }` in TypeScript, but contains the private `text` at runtime.

### What ticket 09 left for this ticket

`Error` is a class of the library, so the rules for conversions, `match` and copying exist. Still missing for classes of a program:

- `isNominalType` in `checker/nominal.go` accepts only classes of the library
- Kinds are told apart by name (`typeofKind` in `checker/conversions.go`), but two files can each declare a class `Email`. The declaration has to decide.
- The `instanceof` test imports the class from the runtime. For a class of the program, it has to refer to the class in its file, and import it if `match` is used in another one.

### What tickets 16 and 43 left for this ticket

- Classes in `Printable`, and how they are printed, moved to ticket 44 on 2026-12-25. Until then, `console.log(email)` is an error, and the tests print fields or the results of methods.
- `` `${email}` `` and `"" + email` have to stay errors (18247, `checkInsertedValue` in `checker/statictemplates.go`)
- `nominalKinds` in `checker/nominal.go` is also used in `checker/fits.go` and `checker/conversions.go`, always by name

### Decided by the user on 2026-12-24

- The constructor can assign a field only once. A second assignment, also in a loop, is an error.
- All classes, including `Error` and `decimal`, share a hidden base class at runtime. The test for a record then is `!(v instanceof …)` with this class, so a file needs to know no other class of the program. Programs can't see or name it.
- Order of the work: template strings (ticket 43, done), classes, structural `===` (ticket 08)

### Decided by the user on 2026-12-25

- Each class of the program extends a hidden class in a small file of its own, `email.classes.mjs` for `email.ts`, and a test for the class is `instanceof` with the hidden one. The file imports only the runtime.
- Rejected: importing the class itself, because it can close a circle of files that crashes when the program starts, also if the program only has `import type`. Comparing a name made of the file's path and the class's name, which was built first, because an incremental build could leave two files that disagree about the path. Labels as for functions, because they copy values and need versions. See ADR 0008.

## Done when

- [x] Every allowed and every forbidden feature has a test
- [x] Each row of the table is an error, and so is assigning a field twice
- [x] Two classes with the same members don't convert to each other, and `match` tells them apart in a union
- [x] A union of a class and a record or dictionary with the same members works with conversions and `match`

## Answer

Implemented on 2026-12-25. The rules for classes are in `checker/staticclasses.go`, the kinds in `checker/nominal.go`, and the emitted classes in `tstransforms/conversions.go` (`visitClass`). The tests are `staticClasses*` and `staticIntroClass`.

- `class Email` is emitted as `class Email extends __Email`, and the test for it as `v instanceof __Email`, also within its own file. `v instanceof Email` would crash there when a test runs before the declaration of the class, and would use the wrong class when a variable hides its name. `compiler/staticclasses.go` writes the hidden classes.
- `Error` and `decimal` are still tested with `instanceof`, because they are in the runtime, which imports nothing.

Decided while building, because the ticket didn't say:

- Also errors: decorators, `#private` names, computed names, fields without a type or initial value, a constructor that returns a value, optional methods, and fields named like a property that every JavaScript object inherits, such as `toString`. A method can have such a name, except `__proto__`.
- A field can only be assigned by a statement such as `this.x = value`. An assignment in a loop is always an error, also if the loop ends right after it.
- `this` can't be passed on in a constructor even after all fields have a value

Known limits:

- A generic method that needs several versions is an error (18241), like any function that can't be specialised
- `console.log(email)` waits for ticket 44, `===` for ticket 08, and overloaded methods and constructors for ticket 17
- `email.ts` and `email.mts` in one folder can't both declare classes, because both would write `email.classes.mjs` (error 5056)

Found along the way, and fixed separately: in an incremental build without a `tsconfig.json` or `rootDir`, adding a file outside the previous root moved the runtime, but files that weren't built again still imported the old copy, so their `Error` counted as a record. The build info now remembers this folder, and all files are emitted again when it changes (`getMovableStaticRoot`, scenario "static runtime moves").
