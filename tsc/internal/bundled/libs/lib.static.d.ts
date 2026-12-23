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
    [Symbol.iterator](): Iterator<string, undefined, unknown>;
}

interface Array<T> {
    readonly length: bigint;
    readonly [index: double]: T;
    [Symbol.iterator](): Iterator<T, undefined, unknown>;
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

// Output.

interface Console {
    /** Prints the values on one line, separated by spaces. */
    log(...values: readonly unknown[]): void;
}

declare const console: Console;
