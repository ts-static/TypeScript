# Each nominal type is its own kind

A nominal type is told apart by its declaration, not by its members: `string`, `double`, `decimal`, `Error`, and classes that a program declares. Each one is its own kind, so testing the kind of a value is matching it against a nominal type (ADR 0005). JavaScript can see the answer, so nominal types need neither labels (ADR 0007) nor versions of generic functions (ADR 0006).

A nominal type and a structural type never convert to each other, also not to `{}` or a dictionary: `{ message: e.message }` makes a record from an `Error`. This keeps `Json | Error` unambiguous. The compiler already did this for `string`, which doesn't convert to `{ length: bigint }`.

Programs declare nominal types with `class`, because new syntax is ruled out (ADR 0001). A class has fields, private members, a constructor, methods and static functions, but no `extends`. Its values are immutable and have no identity, like all others (ADR 0002), and are equal when all their fields are, including private ones. Methods aren't part of the contents.

`this` is allowed in classes only. Without subtypes it always has exactly the type of its class, and two rules close the other holes:

- Reading a method without calling it gives a function bound to its value. Nobody can observe the binding, because the value is immutable and functions can't be compared.
- While a value is being created, `this` can only be used directly as `this.field`, and not inside a function. TypeScript reports a field that is read there before it was assigned, but not when `this` is passed on, captured, or used to call a method.

## Considered Options

- **`extends`**: a value would have several kinds, and converting it to the base class would have to drop its members or hide them. A method could also run before the fields of the subclass exist.
- **A type that defines its own equality**: equal values could then behave differently, and a wrong definition might not be symmetric. A constructor can normalise instead, as `decimal` does for `1` and `1.0`. Postponed, because types without a normal form can't be expressed well this way.
- **Static functions instead of methods**: needs no `this`, but every use is longer, as in `Email.show(e)`. The library has methods anyway.
- **Reading a method as an error**: simpler to emit, but rejects harmless programs such as `const { map } = xs`.
- **Convert to a record with the public members**: `Error | { message: string }` would be ambiguous.
- **Test for a class by importing it**: a file that matches a class would have to import it, also if the program only imports its type. That can close a circle of files that crashes when the program starts.
- **Test for a class by a name** made of the path of its file and its own name: needs no import, but files that were built at different times can disagree about the path, and then a class silently counts as a record. Packages would also need their name and version in it.
- **Labels, as functions have** (ADR 0007): need neither files nor names, but a value would be copied when it enters a union of several classes, and so would an array of them. Generic functions that match a class would need versions. Unlike the type of a function, JavaScript can see the class of a value.

## Consequences

A class can only be declared at the top level of a file. Inside a function, each call would create another class in JavaScript, but there would be only one type, and `match` couldn't recognise its values.

At runtime, every class extends a hidden class of its own, and a test for the class is `instanceof` with the hidden one. The hidden classes of a file are in a second file, which imports only the runtime and so can't be part of a circle:

```js
// email.classes.mjs
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Email extends __Class {}

// email.js
import { Email as __Email } from "./email.classes.mjs";
export class Email extends __Email { … }
```

All hidden classes extend `Class` of the runtime, so the test for a record doesn't need to know the classes of the program. A program that uses several copies of the runtime, such as one with packages that each bring their own, would take a class or an `Error` of another copy for a record. So packages will need one shared runtime.

Spreading a nominal value into a record is an error, because JavaScript would also copy private fields, which the type doesn't mention.

Generic classes are postponed. Converting `Set<{ x; y }>` to `Set<{ x }>` member by member could create duplicates that the class rules out, so such a conversion would only be right for classes in which everything is public. A method could also need several versions, while a value has only one method of a name.

Whether specific errors are written as `Error<Cause>`, as classes or in another way is open (ticket 24).
