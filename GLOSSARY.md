# ts-static

A sound, fully static language based on TypeScript, developed in this local fork. "ts-static" is a working name.

## Language

**Sound**:
The property that an expression of type `T` only ever holds a value of type `T` at runtime. A feature that can break this is not part of the language.
_Avoid_: Strict, type-safe

**Fully static**:
The property that every type is proven at compile time: the programmer cannot assert an unproven type, and the compiler inserts no type checks.
_Avoid_: Statically typed, statically checked

**Kind test**:
A test in source code that separates the members of a union by a difference JavaScript itself can observe: primitive type, `null`, `undefined`, `NaN`, `Infinity`, being an array, being an error, or a discriminant property.
_Avoid_: Type test, type guard, type predicate

**Value**:
Immutable data without identity. Two values with equal contents are the same value, and a value has exactly the properties its type declares. A value of a union type has one or more views.
_Avoid_: Reference, instance

**Conversion**:
Using a value where a different type is expected, which yields a new value with exactly the properties of that type.
_Avoid_: Cast, coercion, upcast

**View**:
A value of a union type as seen by one of the members it matches, with exactly the properties of that member. A kind test drops the views that don't pass it.
_Avoid_: Alternative, variant, branch

**Double**:
A finite 64-bit floating-point number, written `double`. `NaN` and `Infinity` are not doubles, but separate members of a union type wherever they can occur.
_Avoid_: Number, float

**Error**:
A built-in kind of value describing an expected failure, returned as a member of a union (`T | Error`) and never confusable with an object of the same shape.
_Avoid_: Exception, Result

**Panic**:
Stopping the program with `throw` because of a bug in the program itself. It cannot be caught.
_Avoid_: Exception, error
