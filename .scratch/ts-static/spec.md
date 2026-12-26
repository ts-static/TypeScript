# ts-static v1

Status: confirmed 2026-12-22

A sound, fully static language that parses as TypeScript and compiles to JavaScript, designed so that a native backend stays possible. Terms are defined in `GLOSSARY.md`; ADRs 0001 to 0008 hold the reasons for the main decisions. `docs/ts-static/type-theory.md` defines values, conversions and unions precisely.

## Goal

If a program compiles, its types are true at runtime. Every feature is judged by one question: can it make a type false?

This is a local fork. Nothing is published to `microsoft/TypeScript`.

## Switching it on

- `"static": true` under `compilerOptions`, for a whole project of ordinary `.ts` files
- Turns on all strict checks; switching one off is a configuration error
- Replaces the default library with the ts-static library
- Files may import only other ts-static files and that library. No npm packages or outside `.d.ts` files.
- Every file is a module, also without `import` or `export`. Scripts are not supported.
- Library classes and functions that need their own JavaScript are in one runtime file, `ts-static-runtime.mjs`. The compiler writes it next to the output, and the files that need it import it.

## Values

- Objects and arrays are immutable without writing `readonly`
- No reassignment: `const` only. No `let`, `var`, `++` or compound assignment.
- Records, arrays and functions have structural types. Primitives, `Error` and classes are nominal, see Nominal types.
- A conversion yields exactly the target type's properties. It reaches inside arrays, and wraps functions so that arguments and results are converted. The compiler skips the work when nothing would be dropped.
- An optional property accepts `undefined`, and is left out then. So it never contains `undefined`, and `y?: T | undefined` means the same as `y?: T`. An entry of a dictionary that is `undefined` is left out too, unless its type mentions `undefined`. A required property must be present, also if its type allows `undefined` (ticket 47).
- `[]` has the type `[]`, as `3` has the type `3`. It converts to every list and to every tuple without required elements. `empty[0]` is an error, as for every tuple that is too short. A type parameter isn't widened to its constraint: `sorted([])` is a `never[]`, which converts to every list (ticket 107).
- An element after the spread of an optional one adds its type to all places that it can move to: `[...a, ...b]` is a `[(string | bigint)?, bigint?]` for `a: [string?]` and `b: [bigint?]` (ticket 68)
- An argument after a spread has to convert to every parameter that it can reach, in the same way. `greet(...names, 1)` is an error if `names` can be empty and the first parameter is a `string` (ticket 77)
- A hole in an array literal, as in `[1, , 2]`, is filled with `undefined`. A hole in a pattern skips an element (ticket 56).
- A type with an index signature is a dictionary, and any other object type is a record. `{ a: string; [key: string]: string }` is a dictionary with the known key `a`, which is always present. A record converts to a dictionary. A dictionary converts to a record only if it knows all of its properties, also the optional ones (ticket 70).
- A comparison such as `d.a !== undefined` makes `a` known in the type of `d`, and of every record around it
- A property that is optional in a later spread has the types of both sides, and its value isn't converted: in `{ ...order, ...change }`, `address` is a `Full | Address` for `order: { address: Full }` and `change: { address?: Address }`, and keeps the `note` of `Full` (ticket 152)
- An object literal with a computed key or the spread of a dictionary is a dictionary, which knows the keys that it certainly has
- A read with a key that isn't known, `v[k]` or `const { [k]: x } = v`, gives a value with the type of the entries, also if it finds a known key: for `{ a: 1; [key: string]: double }`, it is `1.0` (ticket 76). A generic key does the same if its type argument is `string`, and keeps the `1` if it is `"a"` (ticket 79). A pattern with a generic key is an error where this can matter.
- A rest element next to a computed key, as in `const { [key]: _, ...rest } = v`, is an error for a record, unless the type of the key is a single literal. The type of `rest` couldn't say which property is left out (ticket 65). For a dictionary, `rest` forgets the named keys that `key` could match, and their values convert to the type of the entries (ticket 89).
- A union value belongs to exactly one member: its own type if that is a member, and otherwise the first that its type converts to. It is an error if a later member would keep something that is lost, as for `{ x, y }` to `{ x } | { y }` (ticket 152).
- `?:`, `??`, lists, `match`, spreads and several `return`s only join values: `b ? guest : admin` is a `Guest | Admin`, and nobody loses a property
- A declared type or a parameter in which a later member converts to an earlier one is an error: `Dog | Animal` is allowed, `Animal | Dog` is not. A return type can be such a union.
- `===` compares contents, see Equality. `==` is removed.

## Equality

- `===` and `!==` compare contents. Every value equals itself, also `NaN`. A missing optional property equals one set to `undefined`, and arrays of different length are different.
- `===` is an error exactly if the two values can never be equal, also because of a part (ticket 108). So `{ note?: string }` can't be compared with `{ note: double }`, but it can with `{ note?: double }`, because both can be missing. In the same way, `string[]` can be compared with `double[]`, because both can be empty. For unions, one pair of members that can be equal is enough.
- A property that only one side declares counts as missing on the other side. So `{ text: string; note?: string }` and a dictionary can be compared with `{ text: string }`, and `{ text: string; price: double }` can't (ticket 50).
- A `T` can be compared with every value that its constraint allows, including one with more properties: `<T extends Data & Point>(item: T, place: Point) => item === place` compares all properties. If the constraint rules out that the two are equal, it is an error.
- Comparing a whole value with `undefined` or `null` is always allowed, as in `name === undefined` for a `string`. In a part, it isn't: `{ note: string }` and `{ note: undefined }` are never equal.
- Values of a class are equal when all fields are, including private ones. Values of two classes never are, and a class can't define its own equality.
- It is an error if both sides can have a function at the same place. A function that only one side can have is compared with a missing property, so it is no error, and neither is `f === undefined`.
- In generic code, `===` on a `T` needs the constraint `Data`, which accepts every type without functions: `<T extends Data>` or `<T extends Data & { id: bigint }>`. The other side can also be data instead, as in `string | T` with `string | { x: double }`, so of two type parameters, one with `Data` is enough (ticket 90). `Data` can't be used anywhere else (ticket 44).
- `bigint`, `double` and `decimal` values are never equal to each other, but a literal type widens as in an assignment. With `v: double | bigint`, `v === 3` is true for `3` and `3.0`, also if `3` is in a constant. With `const n: bigint = 3`, `v === n` is false for `3.0`.
- Literals in a type argument count as literals, so a generic function compares like the same function written for the type argument (ticket 135): `item === n` with `item: T` and `n: double` is true for `T = 1` and the values `1` and `1.0`. A function in which the type argument decides that gets versions, as for a `T` next to a `double`, a `decimal` or a `U`, also inside of records and lists, or for a `T | 1`. It can't be stored while it is generic (18241, with a hint 18298 at the comparison). Two values of type `T`, or a `T` next to a text or a `3`, need no versions.
- If a property is a literal in one member of a union and any number of this type in another, a property such as `kind` has to tell the members apart. Otherwise the comparison can be an error (18263).

## Nominal types

- A nominal type is told apart by its declaration: `string`, `double`, `decimal`, `Error`, and classes of the program. Each is its own kind (ADR 0008).
- It never converts to or from a structural type, also not to `{}` or a dictionary. Spreading its value into a record is an error.
- A class has fields, private members, a constructor, methods and static functions. It has no `extends`, and at first no type parameters. It is declared at the top level of a file, with a name.
- The type of a field is written or follows from its initial value. A field can't have the name of a property that every JavaScript object inherits, such as `toString`; a method can, except `__proto__`.
- Only the constructor assigns fields, each one at most once and by a statement of its own. It returns no value.
- At runtime all classes extend one hidden class, so one test tells records apart from their values. Each class also extends a hidden class of its own, and a test for the class is `instanceof` with that one. The hidden classes of `email.ts` are in `email.classes.mjs`, which imports only the runtime. So no file has to import a class of the program to test for it.
- Values of a class are immutable
- `this` is allowed in classes only. While a value is being created, only as `this.field` and not inside a function.
- Reading a method without calling it, as in `const { map } = xs`, gives a function bound to its value

## Numbers

- `number` is an error that suggests `double`
- Literals without a decimal point or exponent are `bigint`; others are `double`
- Every literal also converts to `decimal`, with every digit. The type of a literal remembers the exact number, although its `double` is rounded.
- A `bigint` converts to `double` implicitly only if every value it can have is proven to be exactly representable
- In a union, a literal becomes the first member that it converts to, unless it is a member itself: `3` is a `double` in `double | bigint`, a `decimal` in `decimal | double`, and stays a `bigint` in `double | bigint | 3`, which can only be an inferred type or a result. As declared types, `double | 3` and `decimal | 1.5` are errors.
- `/` is always `double` division, so `1 / 2` is `0.5`
- A property that is read from a `T` by its name has the type that the constraint declares. So `product.size` is a `Size` for `T extends { size: Size }`, without other properties. A function that returns the exact type names it: `<S extends Size>(product: { size: S }): S`. A value is accepted for `T["size"]` or `keyof T` only if it fits for every `T`. No new value is accepted for `Sizes[K]`, because `K` can be `never`, or for `Form<T>["name"]` with a mapped type over `keyof T`, because `T` can (tickets 48, 57, 96 and 143).
- An operator on a `T` has the same result and the same errors as on a value of its constraint. So `-a` is a `bigint` for `T extends bigint`, `a * b` is an error for `T extends double | bigint`, and without a constraint, arithmetic and `<` are errors (ticket 63).
- `<`, `>`, `<=` and `>=` compare two numbers or two texts. Both operands must be numbers, or both a `string`. Everything else is an error, such as records, `boolean` or `string | double`, also as the constraint of a `T`. Texts are compared by their character codes (ticket 38).
- `+` and `-` before a value accept only numbers. Everything else is an error, also a text, which ``match(text, ([n]: `${double}`) => n, _ => undefined)`` reads as a number. `+` on a `bigint`, and both on a `decimal`, are errors too (ticket 35).
- The bitwise operators `~`, `&`, `|`, `^`, `<<` and `>>` accept only `bigint`. On a `double`, JavaScript drops the fraction, wraps to 32 bits and turns `NaN` into 0. `>>>` is always an error, because JavaScript doesn't have it for `bigint` (ticket 35).
- In arithmetic, a `bigint` literal next to a `double` converts. For `===`, see Equality.
- `decimal` holds every number that JSON can contain, exactly, and neither `NaN` nor `Infinity`. It never becomes a `double` or `bigint` by itself, also not in `match`: a function converts it. `<`, `>`, `<=` and `>=` compare two of them exactly, or one and a literal, which converts. Next to any other `double` or `bigint`, a `decimal` is an error.
- Array indexes and `length` are `bigint`. `xs[-1]` is `undefined`, like every index out of range.
- Only a `string`, `boolean`, `bigint`, `double` or `decimal` can be inserted into a string, with `${…}` or `+`. `undefined` and `null` are errors, because they usually hide a mistake, and so is everything without a meaningful text (ticket 43).
- The name of a property is a string: `{ 1: "a" }` and `record[1]` are errors
- `double` includes `NaN` and `Infinity`, and arithmetic on `double` returns a `double`, as in JavaScript. Splitting them off is an optional later milestone.
- On `bigint`, `%` by zero and `**` with a negative exponent are panics: JavaScript throws, and the type is a plain `bigint`
- `NaN === NaN` is true. `0.0 === -0.0` is true, although `1 / 0.0` and `1 / -0.0` differ; this is the one accepted case where equal values behave differently.

## Conditions

- The condition of `if` and `?:`, and the operands of `!`, `&&` and `||`, must be `boolean`. Unlike in TypeScript, everything else is an error, so a program writes `v !== undefined` or `s !== ""` (ticket 45).
- This applies to both sides of `&&` and `||`, so their result is always a `boolean`. `v ?? w` replaces `v || w` for a missing value, and `c ? v : w` replaces `c && v`.
- `??` tests for `null` and `undefined`, so it takes any type

## Telling union members apart

### Comparisons

`if` and conditional expressions narrow with `===` and `!==`: a comparison with `null`, `undefined` or a literal, also of a discriminant property. When `v === 3` is true, a `double | bigint` becomes `3 | 3.0`. A comparison with an object rules out only the primitive members. For a `v: T`, `v !== undefined` gives the type `Unmatched<T, undefined>`, as `match` does, and `v ?? other` gives `Unmatched<T, undefined | null>` (ticket 109). Everything else, such as whether a value is a `string` or an `Error`, is a question for `match`.

`typeof v`, `instanceof`, `in` and `x is T` predicates are removed, and the library has no `Array.isArray` or `Error.isError`. `typeof x` as a type stays. Calling an overloaded function that returns a `boolean` also narrows, see Type system.

### `match`

```ts
const text = match(value,
    ({ radius }: { radius: double }) => "circle",
    (h: (e: Click) => string) => h(click),
    rest => "other");
```

- The first handler whose parameter type the value fits receives the value converted to that type, and `match` returns its result. The matched variable doesn't change.
- Data fits by its contents: `{ x: 1 }` fits `{ x: bigint }` and `{ x: 1; y?: string }`, but `{ x: 1, y: 2 }` doesn't fit the latter. A missing property doesn't fit `y: undefined`, which requires it.
- A value fits a nominal type when it is of that kind. A pattern can also read its public members, as in `({ message }: Error) => …`.
- A function fits by its current type, the type it was last converted to. In a union in which only this type tells two members apart, its index is stored with the function as a label (ADR 0007).
- A text fits a template literal type such as `` `${double}px` `` if there is some way to split it into the fixed texts and texts that can be read as the inserted types. Numbers are read in decimal notation, so `"1.50px"` fits and `"0x10px"` doesn't (ticket 43).
- An array pattern on such a text reads its parts, in handlers and everywhere else: ``([size, unit]: `${double}${"px" | "%"}`) => …`` receives a `double` and `"px" | "%"`. A template inside a template is one part, which a nested pattern can take apart. In a union, the first member that the text fits decides, and a part that some member doesn't have can be `undefined`. On a text that can be any `string`, such a pattern is an error; `[...text]` gives its characters. `docs/ts-static/type-theory.md` has the rules for texts that can be split in several ways.
- The type doesn't have to be a member of the union, so `match` can decode `Json`
- A handler is a function written in the call, with one parameter. `match` itself is no value: it can only be called.
- Every member must be covered, and a handler that can never be reached is an error. A last handler without a type annotation takes whatever is left.
- `({ radius }) => …` without a type selects the members that declare `radius`. `[]` and `[T, ...T[]]` together cover `T[]`.

## Failures

- Expected failures are returned as `T | Error`, or `T | undefined` when there is only one obvious cause
- `Error` is a built-in immutable value with a `message` and an optional typed `cause`, created with `new Error(...)`. It compares by contents and has no stack trace.
- If `T` already includes `undefined` or `Error`, a returned `T | undefined` or `T | Error` does not say which one occurred. This is accepted; wrap the value in an object when it matters.
- `v?.x` continues only if `v` is neither `undefined`, `null` nor an `Error`. An `Error` ends the chain and is its result (ticket 37).
- `throw` is a panic, and so are the exceptions of `bigint` operators. There is no `try`/`catch`.

`Error` has its own kind because `Json | { kind: "error" }` would be ambiguous: parsed JSON can have that shape.

## Range proofs

`xs[i]` is `T` when the index is proven to be in range, otherwise `T | undefined`. Facts come from literals, fixed-length tuples, comparisons, and indexes supplied by the library. They hold within one function. A read from a union needs a proof for every member: `v[0]` includes `undefined` for `v: [string] | string[]` (ticket 66). v1 does not reason about arithmetic such as `i + 1`. The same facts decide `bigint` to `double` conversion and whether a divisor can be zero.

## Control flow

- `for...of`, library functions and recursion. No `while`, `for (;;)` or `switch`.
- `Symbol` is an error, so a program can't get an iterator, which would change with every call of `next`
- A function's tail calls to itself compile to loops, including those in `match` handlers
- Side effects are allowed and not tracked
- No `async` or `Promise`

## Type system

- **Kept:** generics, unions, literal types, `keyof`, conditional types, `infer`, mapped types, template literal types, recursive types, object intersections, `satisfies`, `as const`
- **Generics** behave as if specialised for each concrete type, but are checked once for every possible `T`. The compiler emits several versions only where behaviour differs. A function that needs several can't be stored while still generic, or call itself with types that need ever more versions (ADR 0006). A type parameter that can't be inferred, and has no constraint or default, is an error. A record is no type argument for a constraint that is or contains a dictionary, such as `Json`; an inferred one becomes a dictionary that knows its keys.
- **`keyof`** has the names of a record and the key type of a dictionary, and is `never` for everything else. `T[K]` includes `undefined` if `T` is a dictionary, and reading a mapped type with a generic key does unless the key is certainly there (tickets 59 and 60).
- **`{}`** accepts only records and dictionaries, and drops all their properties and entries. So does the constraint `T extends {}`: a type argument satisfies a constraint only if it converts to it. `<T>` accepts every value, and a function that rules out `undefined` lists what it accepts, as in `T extends {} | string | double` (ticket 106). In `T & {}`, it means the same, so the type is `never` for a `T` that is a text or an array (ticket 109). A parameter for any `T` except `undefined` has the type `Unmatched<T, undefined>`. **`void`** is always `undefined`; converting a function to return `void` drops its result.
- **Rest parameters:** a function converts to `(...r: string[]) => …` only if each of its parameters that takes its value from `r` accepts `undefined`, because a call can pass fewer arguments. A parameter without an annotation gets the type `string | undefined` there (ticket 55).
- **Overloads** are functions with the same name directly after each other, each with its own body. A call runs the first one whose parameters the arguments fit. A list of signatures with a shared body is an error. Their type is an intersection of function types, which an arrow function can also have. The signatures are read like the handlers of a `match`: a later signature only speaks about the values that the earlier ones don't take, so their parameter types can overlap. A call uses the first signature that its argument converts to, and includes the results of earlier ones that can take the converted argument for some values. A signature that no value can reach is an error (tickets 17 and 134). A function that returns a `boolean` for a union gets an inferred overload, such as `((x: undefined) => false) & ((x: string) => true)`, so testing its result narrows the argument. This replaces type predicates.
- **Removed:** getters and setters, `this` outside classes, `any`, `unknown`, `object`, `Function`, other uses of `as`, `!`, `enum`, `namespace`, intersections with primitives, tagged templates, `import.meta`, and regular expressions, which come back later (tickets 67 and 72)
- **Names that only the compiler needs:** `Object`, `String`, `Boolean`, `Number`, `BigInt`, `Symbol`, `RegExp` and `IArguments` are errors as types, with a suggestion such as `string` for `String`. A program can declare types with these names (ticket 80).
- **`type` only:** `interface` is an error that suggests `type`. `A & { … }` replaces `extends`, and declarations with the same name never merge (ticket 42).

## Standard library

- Strings, `double` and `bigint` maths, array functions
- `console.log` prints values of the type `Printable`, which is everything except functions, and records and arrays that contain functions. A `%` in a text has no special meaning (ticket 16). Classes of the program follow with ticket 44.
- `Json`: `null`, booleans, `decimal`, strings, arrays and string-keyed objects
- `JSON.parse` returns `Json | Error`. Numbers of any size and precision are kept exactly.
- `divide(a, b)` on `bigint` returns `bigint | undefined`, or `bigint` when the divisor is proven not to be zero
- `toDouble` and `toBigint` convert a `decimal`. The first gives `Infinity` for a number that is too large. The second rounds, and returns `bigint | Error`, because the result could be too large for memory.
- `parseDouble`, `parseBigint`, `toDouble` for a `bigint`; `round`, `floor` and `ceil` to `bigint`; `isFinite`
- `range(a, b)`, `indices(xs)`
- `keys`, `values`, `entries` for string-keyed objects
- `readTextFile(path)`, returning `string | Error`, and `commandLineArguments`

## Milestones

1. **End to end** (completed 2026-12-24): decode a JSON config, transform it and print the result. Covers the option, a minimal library, `double` and `bigint`, `decimal` for JSON, the removals, comparisons, `match`, versions of generic functions, conversions, and the test suite.

   **1b, in progress:** `<` for `decimal`, `?.` for `Error`, overloads, traits for classes, the rest of the first library, literals in type arguments. Until then, overloads are errors. Template strings (ticket 43), classes (ticket 27), structural `===` (ticket 08), `boolean` conditions (ticket 45), and names of JavaScript's globals and unary and bitwise operators (ticket 35) are done.

   Known false types and wrong results come before new features: tickets 122 and 143. Tickets 38, 50, 74, 96, 97 and 121 are done. Tickets 152 (which member of a union takes a value, with 146, 147, 167, 177 and 183), 185, 192 and 195 are done. Tickets 55 to 68 are done, which come from the review of TypeScript's rules (`docs/ts-static/unsound-rules.md`). Tickets 70, 49 and 64, which separate dictionaries from records, and tickets 59 and 60 about generic keys are done, and so are tickets 48 and 57 about `T["a"]` and `keyof T`. Then the tests that should find the others: tickets 51 and 52.

   **Order of the next tickets**, from 2026-12-26. Later ones rely on decisions or code of earlier ones:

   1. Ticket 201: small independent bugs, first ticket 200, which has to come before 93
      Tickets 207 (labels in wrappers) and 208 (stored generic functions with tests) follow from ticket 152. Their place in this order is open.
   2. What "fits" means: 138, then 161
   3. Ticket 202: a `T` is treated as its constraint
   4. Ticket 203: conversions of a `T` next to other types
   5. Ticket 204: the type and the emitted code choose different members of a union
   6. Ticket 205: `undefined` is confused with a missing value
   7. Ticket 149: `===` and types that are the same
   8. Ticket 142, steps 1 and 2, with tickets 122, 133, 46 and 131
   9. Ticket 206: `match` and tests on a `T`, with 136 before its part 145
   10. Ticket 142, steps 4 and 5, with ticket 95
   11. 93, if the user decides for it. Measure again first, because 152 and 138 change the same rules. Then overloads (17).
   12. 137, ticket 142 steps 3, 6 and 7, 22, 23, then 24

   Bugs that are part of one of these tickets have a `Part of:` line. New ones are in `findings.md` until they are sorted.
2. **Range proofs**
3. **Tail calls**
4. **Generic functions that return conditional and mapped types.** A condition on a type parameter asks whether the value fits, as a handler does. A `match` on a `T`, or a comparison of it, gets such a type by itself, and a handler can have type parameters, which correspond to `infer` (tickets 134, 136 and 137). Library functions such as `mapValues` build mapped types, which still need a design session.
5. **Decoding in the language:** what a program needs to define a generic decode function that says where and why data doesn't fit (ticket 39). The review of what is missing comes before or with the design session for mapped types in milestone 4.
6. **Optional: `NaN` and `Infinity` as union members** (ticket 06), so that `double` is finite and the type of an operation shows that it can fail

Until milestone 2, `xs[i]` is always `T | undefined`, and only `bigint` literal types convert to `double`.

## Testing

- A `static` suite in the existing runner, under `tsc/testdata/tests/cases/static/`, to which programs are added over time
- Each program records its errors, emitted JavaScript and printed output from Node. Recording printed output is new to the compiler suites.
- A model writes random programs and compares their exported values with the types in the `.d.ts` files (ticket 52)
- The first cases are the config program and these holes, all accepted by TypeScript today:
  - writing through a wider array, object or `readonly` type
  - regaining a forgotten property with another type, by conversion or by spread
  - narrowing invalidated by a function call
  - a false `x is T` predicate
  - method parameter bivariance
  - an overload whose implementation returns the wrong type
  - changing an optional parameter's type through two function conversions
  - undeclared properties leaking from a function result

## Later

Local marked mutability that closures cannot capture, generic classes, classes that define their own equality, npm access through an explicit unsafe boundary, async, `Map` and `Set`, a native backend, and a final name.
