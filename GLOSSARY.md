# ts-static

A sound, fully static language based on TypeScript, developed in this local fork. "ts-static" is a working name.

## Language

**Sound**:
The property that an expression of type `T` only ever holds a value of type `T` at runtime. A feature that can break this is not part of the language.
_Avoid_: Strict, type-safe

**Fully static**:
The property that every type is either proven at compile time or tested by the source code: the programmer cannot assert an unproven type, and the compiler inserts no check that can fail.
_Avoid_: Statically typed, statically checked

**Nominal type**:
A type told apart by its declaration instead of its members, such as `string`, `decimal`, `Error` or a class. It never converts to or from a structural type.
_Avoid_: Opaque type, branded type, newtype

**Kind**:
The group of values that a value belongs to, as JavaScript can observe it. Each nominal type is a kind, and so are `null`, `undefined`, records, arrays and functions. Every value has exactly one.
_Avoid_: Class, tag, runtime type

**Class**:
A nominal type that a program declares with `class`. It can hide members, and has no subtypes.
_Avoid_: Opaque type, object type

**Comparison**:
A test with `===` or `!==` against `null`, `undefined` or a literal, also of a discriminant property. It narrows a variable in `if` and conditional expressions, and can make a key of a dictionary known. Every other question about a type is a match.
_Avoid_: Kind test, type guard, type predicate

**Equality**:
Two values are equal, written `===`, if they have the same kind and equal contents. Every value equals itself, also `NaN`.
_Avoid_: Identity, sameness, deep equality

**Data**:
A value that contains no function, so that it can be compared with `===`. As a constraint, written `Data`, it accepts every type with only such values.
_Avoid_: Comparable, Eq, plain object

**Fit**:
A value fits a type when it could be converted to it. Data is judged by its contents, and a function by its current type, which is the type it was last converted to. The exception is a literal that converts to another value: `3` doesn't fit `double`, and no literal fits `decimal`.
_Avoid_: Instance of, conform, satisfy

**Match**:
Choosing the first of several handlers whose parameter type a value fits, written `match(...)`. It is the only way to test the kind of a value, and can tell any types apart, including function types.
_Avoid_: Switch, type switch, case

**Label**:
The index of a function's current type in a union, stored with the function when it enters a union in which only its type tells two members apart. Data needs none, because its contents show which member it belongs to.
_Avoid_: Tag, type description, runtime type

**Value**:
Immutable data without identity. Two values with equal contents are the same value, and a value has exactly the properties its type declares. A value of a union type belongs to one of its members.
_Avoid_: Reference, instance

**Conversion**:
Using a value where a different type is expected, which yields a new value with exactly the properties of that type.
_Avoid_: Cast, coercion, upcast

**Record**:
A type that declares every property its values can have, by name, or a value of such a type.
_Avoid_: Object, struct

**Dictionary**:
A type with an index signature, whose values can have entries under any key, or a value of such a type. Only the types tell dictionaries and records apart, and no value shows the difference.
_Avoid_: Map, index signature, hash

**Known key**:
A key that every value of a dictionary type certainly has, such as `a` in `{ a: string; [key: string]: string }`. It is never optional.
_Avoid_: Required property, named property

**Member**:
One of the types in a union, in the order in which they are written. A value whose type is a member stays as it is. Any other value belongs to the first member that its type converts to, and has exactly the properties of that member.
_Avoid_: Constituent, alternative, variant, view

**Version**:
One of several emitted copies of a generic function, created only where its behaviour depends on the type argument.
_Avoid_: Instantiation, monomorphisation

**Double**:
A 64-bit floating-point number, written `double`, including `NaN` and both infinities.
_Avoid_: Number, float

**Decimal**:
An exact decimal number of any size and precision, written `decimal`. It holds every number that JSON can contain, but not `NaN` or the infinities.
_Avoid_: Number, big decimal

**Error**:
A built-in nominal type describing an expected failure, returned as a member of a union (`T | Error`) and never confusable with an object of the same shape.
_Avoid_: Exception, Result

**Panic**:
Stopping the program because of a bug in the program itself, with `throw` or by an operation such as `bigint` `%` by zero. It cannot be caught.
_Avoid_: Exception, error
