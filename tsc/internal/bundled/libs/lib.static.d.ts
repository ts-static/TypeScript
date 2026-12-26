/*! *****************************************************************************
Copyright (c) Microsoft Corporation. All rights reserved.
Licensed under the Apache License, Version 2.0 (the "License"); you may not use
this file except in compliance with the License. You may obtain a copy of the
License at http://www.apache.org/licenses/LICENSE-2.0

THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
MERCHANTABILITY OR NON-INFRINGEMENT.

See the Apache Version 2.0 License for specific language governing permissions
and limitations under the License.
***************************************************************************** */

/// <reference no-default-lib="true"/>

// The ts-static library. It replaces every other library when the "static" option is enabled.
//
// Each declaration must be true for every input: nothing here may use `any`, and a function that can
// fail must say so in its result type.

/** A 64-bit floating-point number. */
type double = number;

// Types that the compiler looks up by name.

interface Object {}

interface Function {}

interface CallableFunction extends Function {}

interface NewableFunction extends Function {}

interface IArguments {}

interface RegExp {}

interface Boolean {}

interface Number {}

interface BigInt {}

interface Symbol {}

interface SymbolConstructor {
    readonly iterator: unique symbol;
}

declare const Symbol: SymbolConstructor;

// The checker uses `bigint` for the index of a string, array or tuple.
interface String {
    readonly length: bigint;
    readonly [index: double]: string;
    /** Converts all letters to upper case. */
    toUpperCase(): string;
    [Symbol.iterator](): Iterator<string, undefined, undefined>;
}

interface Array<T> {
    readonly length: bigint;
    readonly [index: double]: T;
    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts
    // more arguments than its type mentions gets a wrapper when it is converted to that type.
    /** Returns an array with the result of a function for each element. */
    map<R>(f: (value: T) => R): R[];
    /** Returns an array of the elements for which a function returns `true`. */
    filter(f: (value: T) => boolean): T[];
    /** Joins the strings of an array, with a separator between them. */
    join(this: string[], separator: string): string;
    [Symbol.iterator](): Iterator<T, undefined, undefined>;
}

// Arrays are always immutable, so this is only another name for the same type.
type ReadonlyArray<T> = Array<T>;

// Iteration, as used by `for...of`.

interface IteratorYieldResult<T> {
    readonly done?: false;
    readonly value: T;
}

interface IteratorReturnResult<T> {
    readonly done: true;
    readonly value: T;
}

type IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;

interface Iterator<T, TReturn, TNext> {
    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;
}

interface Iterable<T, TReturn, TNext> {
    [Symbol.iterator](): Iterator<T, TReturn, TNext>;
}

// Exact numbers.

/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */
declare class decimal {
    private constructor();
    private readonly digits: string;
    private readonly exponent: bigint;
}

// Expected failures.

/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */
// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.
declare class Error {
    constructor(message: string);
    readonly message: string;
}

// JSON.

/** Everything that JSON can contain. */
type Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };

interface JSON {
    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */
    parse(text: string): Json | Error;
}

// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see
// checker/nominal.go.
declare const JSON: JSON;

// Conversions of exact numbers.

/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */
declare const toDouble: (value: decimal) => double;

/**
 * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an
 * `Error` only if it would have more than a million digits.
 */
declare const toBigint: (value: decimal) => bigint | Error;

// Input.

/** The arguments of the program, without the names of Node.js and the program itself. */
declare const commandLineArguments: string[];

/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */
declare const readTextFile: (path: string) => string | Error;

// Records in generic code.

/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, "y"> & { y: double }`. */
type Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };

// Telling values apart.

/**
 * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value
 * converted to this type. Every possible value must be covered.
 *
 * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without
 * a type. It then receives whatever is left.
 */
// The checker gives every call its own signature, and doesn't allow any other use.
declare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;

/**
 * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after
 * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`. It is the same after `v !== null`, and after `v ?? other` a `T` is an
 * `Unmatched<T, undefined | null>`.
 */
// The checker decides this by the rules of `match`, and not by assignability.
type Unmatched<T, Q> = T extends Q ? never : T;

// Comparing.

/**
 * Everything that `===` can compare: all values except functions, and records, arrays and classes that contain functions.
 * It can only be the constraint of a type parameter, as in `<T extends Data>` or `<T extends Data & { id: bigint }>`.
 */
// The checker knows what it means, see checker/equality.go.
type Data = intrinsic;

// Output.

/** Everything that can be printed: all values except functions, and records and arrays that contain functions. */
type Printable = null | undefined | boolean | bigint | double | decimal | string | Error | Printable[] | { [key: string]: Printable; };

interface Console {
    /** Prints the values on one line, separated by spaces. Texts are printed as they are: a `%` has no special meaning. */
    log(...values: readonly Printable[]): void;
}

declare const console: Console;
