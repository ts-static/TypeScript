# Classes as nominal types

Status: ready-for-agent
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

- `Printable` in `lib.static.d.ts` lists `Error` and `decimal` by name. The compiler has to accept every class of the program there, also inside records and arrays, and with fields that `Printable` wouldn't accept, such as functions.
- `` `${email}` `` and `"" + email` have to stay errors (18247, `checkInsertedValue` in `checker/statictemplates.go`)
- `nominalKinds` in `checker/nominal.go` is also used in `checker/fits.go` and `checker/conversions.go`, always by name
- The playground's `run.worker.ts` prints values itself. It shows an object with a prototype as an `Error` if it has a `message`, and otherwise with `String(value)`, which gives `[object Object]` for a class of the program.

### Decided by the user on 2026-12-24

- The constructor can assign a field only once. A second assignment, also in a loop, is an error.
- `console.log` prints private fields, because it is for debugging. Every class has to convert to `Printable` for this (ticket 16), although a class doesn't convert to a record.
- All classes, including `Error` and `decimal`, share a hidden base class at runtime. The test for a record then is `!(v instanceof …)` with this class, so a file needs to know no other class of the program. Programs can't see or name it.
- Order of the work: template strings (ticket 43, done), classes, structural `===` (ticket 08)

## Done when

- [ ] Every allowed and every forbidden feature has a test
- [ ] Each row of the table is an error, and so is assigning a field twice
- [ ] Two classes with the same members don't convert to each other, and `match` tells them apart in a union
- [ ] A union of a class and a record or dictionary with the same members works with conversions and `match`
