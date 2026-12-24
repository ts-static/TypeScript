currentDirectory::/home/src/workspaces/project
useCaseSensitiveFileNames::true
Input::
//// [/home/src/tslibs/TS/Lib/lib.static.d.ts] *new* 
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
    [Symbol.iterator](): Iterator<string, undefined, unknown>;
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
 * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.
 */
// The checker decides this by the rules of `match`, and not by assignability.
type Unmatched<T, Q> = T extends Q ? never : T;

// Output.

interface Console {
    /** Prints the values on one line, separated by spaces. */
    log(...values: readonly unknown[]): void;
}

declare const console: Console;

//// [/home/src/workspaces/project/main.ts] *new* 
import { through } from "./through.js";
console.log(through(() => "f"), through("s"));
//// [/home/src/workspaces/project/show.ts] *new* 
export const show = <T>(v: T): string => match(v, rest => "same");
//// [/home/src/workspaces/project/stored.ts] *new* 
import { through } from "./through.js";
export const stored = { through };
//// [/home/src/workspaces/project/through.ts] *new* 
import { show } from "./show.js";
export const through = <T>(v: T): string => show(v);
//// [/home/src/workspaces/project/tsconfig.json] *new* 
{"compilerOptions":{"static":true,"incremental":true,"module":"esnext","target":"esnext","outDir":"out"},"files":["main.ts","stored.ts"]}

tsc 
ExitStatus:: Success
Output::
//// [/home/src/workspaces/project/out/main.js] *new* 
import { through } from "./through.js";
console.log(through(() => "f"), through("s"));

//// [/home/src/workspaces/project/out/show.js] *new* 
export const show = (v) => (rest => "same")(v);

//// [/home/src/workspaces/project/out/stored.js] *new* 
import { through } from "./through.js";
export const stored = { through };

//// [/home/src/workspaces/project/out/through.js] *new* 
import { show } from "./show.js";
export const through = (v) => show(v);

//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo] *new* 
{"version":"FakeTSVersion","root":[[4,5]],"fileNames":["lib.static.d.ts","../show.ts","../through.ts","../main.ts","../stored.ts"],"fileInfos":[{"version":"7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n","affectsGlobalScope":true,"impliedNodeFormat":1},"8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");","81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);","997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));","e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };"],"fileIdsList":[[3],[2]],"options":{"module":99,"outDir":"./","static":true,"target":99},"referencedMap":[[4,1],[5,1],[3,2]]}
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo.readable.baseline.txt] *new* 
{
  "version": "FakeTSVersion",
  "root": [
    {
      "files": [
        "../main.ts",
        "../stored.ts"
      ],
      "original": [
        4,
        5
      ]
    }
  ],
  "fileNames": [
    "lib.static.d.ts",
    "../show.ts",
    "../through.ts",
    "../main.ts",
    "../stored.ts"
  ],
  "fileInfos": [
    {
      "fileName": "lib.static.d.ts",
      "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "signature": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "affectsGlobalScope": true,
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
        "affectsGlobalScope": true,
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../show.ts",
      "version": "8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");",
      "signature": "8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");",
      "impliedNodeFormat": "CommonJS"
    },
    {
      "fileName": "../through.ts",
      "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "signature": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "impliedNodeFormat": "CommonJS"
    },
    {
      "fileName": "../main.ts",
      "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "signature": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "impliedNodeFormat": "CommonJS"
    },
    {
      "fileName": "../stored.ts",
      "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "signature": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "impliedNodeFormat": "CommonJS"
    }
  ],
  "fileIdsList": [
    [
      "../through.ts"
    ],
    [
      "../show.ts"
    ]
  ],
  "options": {
    "module": 99,
    "outDir": "./",
    "static": true,
    "target": 99
  },
  "referencedMap": {
    "../main.ts": [
      "../through.ts"
    ],
    "../stored.ts": [
      "../through.ts"
    ],
    "../through.ts": [
      "../show.ts"
    ]
  },
  "size": 7385
}

tsconfig.json::
SemanticDiagnostics::
*refresh*    /home/src/tslibs/TS/Lib/lib.static.d.ts
*refresh*    /home/src/workspaces/project/show.ts
*refresh*    /home/src/workspaces/project/through.ts
*refresh*    /home/src/workspaces/project/main.ts
*refresh*    /home/src/workspaces/project/stored.ts
Signatures::


Edit [0]:: one version is still enough
//// [/home/src/workspaces/project/show.ts] *modified* 
export const show = <T>(v: T): string => match(v, (s: string) => s, rest => "other");

tsc 
ExitStatus:: Success
Output::
//// [/home/src/workspaces/project/out/main.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/show.js] *modified* 
export const show = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => "other")(v);

//// [/home/src/workspaces/project/out/stored.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/through.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo] *modified* 
{"version":"FakeTSVersion","root":[[4,5]],"fileNames":["lib.static.d.ts","../show.ts","../through.ts","../main.ts","../stored.ts"],"fileInfos":[{"version":"7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n","affectsGlobalScope":true,"impliedNodeFormat":1},{"version":"40d2b6445d621eeb73123dfd24a57437-export const show = <T>(v: T): string => match(v, (s: string) => s, rest => \"other\");","signature":"09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);","signature":"ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));","signature":"abe7d9981d6018efb6b2b794f40a1607-export {};\n","impliedNodeFormat":1},{"version":"e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };","signature":"29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n","impliedNodeFormat":1}],"fileIdsList":[[3],[2]],"options":{"module":99,"outDir":"./","static":true,"target":99},"referencedMap":[[4,1],[5,1],[3,2]]}
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo.readable.baseline.txt] *modified* 
{
  "version": "FakeTSVersion",
  "root": [
    {
      "files": [
        "../main.ts",
        "../stored.ts"
      ],
      "original": [
        4,
        5
      ]
    }
  ],
  "fileNames": [
    "lib.static.d.ts",
    "../show.ts",
    "../through.ts",
    "../main.ts",
    "../stored.ts"
  ],
  "fileInfos": [
    {
      "fileName": "lib.static.d.ts",
      "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "signature": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "affectsGlobalScope": true,
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
        "affectsGlobalScope": true,
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../show.ts",
      "version": "40d2b6445d621eeb73123dfd24a57437-export const show = <T>(v: T): string => match(v, (s: string) => s, rest => \"other\");",
      "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "40d2b6445d621eeb73123dfd24a57437-export const show = <T>(v: T): string => match(v, (s: string) => s, rest => \"other\");",
        "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../through.ts",
      "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
        "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../main.ts",
      "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
        "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../stored.ts",
      "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
        "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
        "impliedNodeFormat": 1
      }
    }
  ],
  "fileIdsList": [
    [
      "../through.ts"
    ],
    [
      "../show.ts"
    ]
  ],
  "options": {
    "module": 99,
    "outDir": "./",
    "static": true,
    "target": 99
  },
  "referencedMap": {
    "../main.ts": [
      "../through.ts"
    ],
    "../stored.ts": [
      "../through.ts"
    ],
    "../through.ts": [
      "../show.ts"
    ]
  },
  "size": 7954
}

tsconfig.json::
SemanticDiagnostics::
*refresh*    /home/src/workspaces/project/show.ts
*refresh*    /home/src/workspaces/project/through.ts
*refresh*    /home/src/workspaces/project/main.ts
*refresh*    /home/src/workspaces/project/stored.ts
Signatures::
(computed .d.ts) /home/src/workspaces/project/show.ts
(computed .d.ts) /home/src/workspaces/project/through.ts
(computed .d.ts) /home/src/workspaces/project/main.ts
(computed .d.ts) /home/src/workspaces/project/stored.ts


Edit [1]:: several versions are needed
//// [/home/src/workspaces/project/show.ts] *modified* 
export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");

tsc 
ExitStatus:: DiagnosticsPresent_OutputsGenerated
Output::
[96mstored.ts[0m:[93m2[0m:[93m25[0m - [91merror[0m[90m TS18241: [0mA function that is still generic cannot be stored or passed if its behavior depends on the type arguments.

[7m2[0m export const stored = { through };
[7m [0m [91m                        ~~~~~~~[0m


Found 1 error in stored.ts[90m:2[0m

//// [/home/src/workspaces/project/out/main.js] *modified* 
import { through } from "./through.js";
console.log(through_1(() => "f"), through_2("s"));
function through_1(v) { return show_1(v); }
function show_1(v) { return (f => f())(v); }
function through_2(v) { return show_2(v); }
function show_2(v) { return (rest => "other")(v); }

//// [/home/src/workspaces/project/out/show.js] *modified* 
export const show = () => { };

//// [/home/src/workspaces/project/out/stored.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/through.js] *modified* 
import { show } from "./show.js";
export const through = () => { };
export { show as __show };

//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo] *modified* 
{"version":"FakeTSVersion","root":[[4,5]],"fileNames":["lib.static.d.ts","../show.ts","../through.ts","../main.ts","../stored.ts"],"fileInfos":[{"version":"7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n","affectsGlobalScope":true,"impliedNodeFormat":1},{"version":"1d2bb2c14a10341e8a1f754523644fba-export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => \"other\");","signature":"09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);","signature":"ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));","signature":"abe7d9981d6018efb6b2b794f40a1607-export {};\n","impliedNodeFormat":1},{"version":"e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };","signature":"29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n","impliedNodeFormat":1}],"fileIdsList":[[3],[2]],"options":{"module":99,"outDir":"./","static":true,"target":99},"referencedMap":[[4,1],[5,1],[3,2]],"semanticDiagnosticsPerFile":[[5,[{"pos":64,"end":71,"code":18241,"category":1,"messageKey":"A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_argu_18241"}]]]}
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo.readable.baseline.txt] *modified* 
{
  "version": "FakeTSVersion",
  "root": [
    {
      "files": [
        "../main.ts",
        "../stored.ts"
      ],
      "original": [
        4,
        5
      ]
    }
  ],
  "fileNames": [
    "lib.static.d.ts",
    "../show.ts",
    "../through.ts",
    "../main.ts",
    "../stored.ts"
  ],
  "fileInfos": [
    {
      "fileName": "lib.static.d.ts",
      "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "signature": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "affectsGlobalScope": true,
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
        "affectsGlobalScope": true,
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../show.ts",
      "version": "1d2bb2c14a10341e8a1f754523644fba-export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => \"other\");",
      "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "1d2bb2c14a10341e8a1f754523644fba-export const show = <T>(v: T): string => match(v, (f: () => string) => f(), rest => \"other\");",
        "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../through.ts",
      "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
        "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../main.ts",
      "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
        "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../stored.ts",
      "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
        "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
        "impliedNodeFormat": 1
      }
    }
  ],
  "fileIdsList": [
    [
      "../through.ts"
    ],
    [
      "../show.ts"
    ]
  ],
  "options": {
    "module": 99,
    "outDir": "./",
    "static": true,
    "target": 99
  },
  "referencedMap": {
    "../main.ts": [
      "../through.ts"
    ],
    "../stored.ts": [
      "../through.ts"
    ],
    "../through.ts": [
      "../show.ts"
    ]
  },
  "semanticDiagnosticsPerFile": [
    [
      "../stored.ts",
      [
        {
          "pos": 64,
          "end": 71,
          "code": 18241,
          "category": 1,
          "messageKey": "A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_argu_18241"
        }
      ]
    ]
  ],
  "size": 8167
}

tsconfig.json::
SemanticDiagnostics::
*refresh*    /home/src/workspaces/project/show.ts
*refresh*    /home/src/workspaces/project/through.ts
*refresh*    /home/src/workspaces/project/main.ts
*refresh*    /home/src/workspaces/project/stored.ts
Signatures::
(computed .d.ts) /home/src/workspaces/project/show.ts
(computed .d.ts) /home/src/workspaces/project/through.ts
(computed .d.ts) /home/src/workspaces/project/main.ts
(computed .d.ts) /home/src/workspaces/project/stored.ts


Edit [2]:: only the body changes
//// [/home/src/workspaces/project/show.ts] *modified* 
export const show = <T>(v: T): string => match(v, (f: () => string) => "new " + f(), rest => "other");

tsc 
ExitStatus:: DiagnosticsPresent_OutputsGenerated
Output::
[96mstored.ts[0m:[93m2[0m:[93m25[0m - [91merror[0m[90m TS18241: [0mA function that is still generic cannot be stored or passed if its behavior depends on the type arguments.

[7m2[0m export const stored = { through };
[7m [0m [91m                        ~~~~~~~[0m


Found 1 error in stored.ts[90m:2[0m

//// [/home/src/workspaces/project/out/main.js] *modified* 
import { through } from "./through.js";
console.log(through_1(() => "f"), through_2("s"));
function through_1(v) { return show_1(v); }
function show_1(v) { return (f => "new " + f())(v); }
function through_2(v) { return show_2(v); }
function show_2(v) { return (rest => "other")(v); }

//// [/home/src/workspaces/project/out/show.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/stored.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/through.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo] *modified* 
{"version":"FakeTSVersion","root":[[4,5]],"fileNames":["lib.static.d.ts","../show.ts","../through.ts","../main.ts","../stored.ts"],"fileInfos":[{"version":"7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n","affectsGlobalScope":true,"impliedNodeFormat":1},{"version":"7a107b1d06d3d4f450f563f84c1fd487-export const show = <T>(v: T): string => match(v, (f: () => string) => \"new \" + f(), rest => \"other\");","signature":"09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);","signature":"ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));","signature":"abe7d9981d6018efb6b2b794f40a1607-export {};\n","impliedNodeFormat":1},{"version":"e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };","signature":"29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n","impliedNodeFormat":1}],"fileIdsList":[[3],[2]],"options":{"module":99,"outDir":"./","static":true,"target":99},"referencedMap":[[4,1],[5,1],[3,2]],"semanticDiagnosticsPerFile":[[5,[{"pos":64,"end":71,"code":18241,"category":1,"messageKey":"A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_argu_18241"}]]]}
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo.readable.baseline.txt] *modified* 
{
  "version": "FakeTSVersion",
  "root": [
    {
      "files": [
        "../main.ts",
        "../stored.ts"
      ],
      "original": [
        4,
        5
      ]
    }
  ],
  "fileNames": [
    "lib.static.d.ts",
    "../show.ts",
    "../through.ts",
    "../main.ts",
    "../stored.ts"
  ],
  "fileInfos": [
    {
      "fileName": "lib.static.d.ts",
      "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "signature": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "affectsGlobalScope": true,
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
        "affectsGlobalScope": true,
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../show.ts",
      "version": "7a107b1d06d3d4f450f563f84c1fd487-export const show = <T>(v: T): string => match(v, (f: () => string) => \"new \" + f(), rest => \"other\");",
      "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7a107b1d06d3d4f450f563f84c1fd487-export const show = <T>(v: T): string => match(v, (f: () => string) => \"new \" + f(), rest => \"other\");",
        "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../through.ts",
      "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
        "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../main.ts",
      "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
        "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../stored.ts",
      "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
        "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
        "impliedNodeFormat": 1
      }
    }
  ],
  "fileIdsList": [
    [
      "../through.ts"
    ],
    [
      "../show.ts"
    ]
  ],
  "options": {
    "module": 99,
    "outDir": "./",
    "static": true,
    "target": 99
  },
  "referencedMap": {
    "../main.ts": [
      "../through.ts"
    ],
    "../stored.ts": [
      "../through.ts"
    ],
    "../through.ts": [
      "../show.ts"
    ]
  },
  "semanticDiagnosticsPerFile": [
    [
      "../stored.ts",
      [
        {
          "pos": 64,
          "end": 71,
          "code": 18241,
          "category": 1,
          "messageKey": "A_function_that_is_still_generic_cannot_be_stored_or_passed_if_its_behavior_depends_on_the_type_argu_18241"
        }
      ]
    ]
  ],
  "size": 8178
}

tsconfig.json::
SemanticDiagnostics::
*refresh*    /home/src/workspaces/project/show.ts
*refresh*    /home/src/workspaces/project/through.ts
*refresh*    /home/src/workspaces/project/main.ts
*refresh*    /home/src/workspaces/project/stored.ts
Signatures::
(computed .d.ts) /home/src/workspaces/project/show.ts
(computed .d.ts) /home/src/workspaces/project/through.ts
(computed .d.ts) /home/src/workspaces/project/main.ts
(computed .d.ts) /home/src/workspaces/project/stored.ts


Edit [3]:: one version is enough again
//// [/home/src/workspaces/project/show.ts] *modified* 
export const show = <T>(v: T): string => match(v, rest => "same");

tsc 
ExitStatus:: Success
Output::
//// [/home/src/workspaces/project/out/main.js] *modified* 
import { through } from "./through.js";
console.log(through(() => "f"), through("s"));

//// [/home/src/workspaces/project/out/show.js] *modified* 
export const show = (v) => (rest => "same")(v);

//// [/home/src/workspaces/project/out/stored.js] *rewrite with same content*
//// [/home/src/workspaces/project/out/through.js] *modified* 
import { show } from "./show.js";
export const through = (v) => show(v);

//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo] *modified* 
{"version":"FakeTSVersion","root":[[4,5]],"fileNames":["lib.static.d.ts","../show.ts","../through.ts","../main.ts","../stored.ts"],"fileInfos":[{"version":"7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n","affectsGlobalScope":true,"impliedNodeFormat":1},{"version":"8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");","signature":"09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);","signature":"ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n","impliedNodeFormat":1},{"version":"997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));","signature":"abe7d9981d6018efb6b2b794f40a1607-export {};\n","impliedNodeFormat":1},{"version":"e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };","signature":"29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n","impliedNodeFormat":1}],"fileIdsList":[[3],[2]],"options":{"module":99,"outDir":"./","static":true,"target":99},"referencedMap":[[4,1],[5,1],[3,2]]}
//// [/home/src/workspaces/project/out/tsconfig.tsbuildinfo.readable.baseline.txt] *modified* 
{
  "version": "FakeTSVersion",
  "root": [
    {
      "files": [
        "../main.ts",
        "../stored.ts"
      ],
      "original": [
        4,
        5
      ]
    }
  ],
  "fileNames": [
    "lib.static.d.ts",
    "../show.ts",
    "../through.ts",
    "../main.ts",
    "../stored.ts"
  ],
  "fileInfos": [
    {
      "fileName": "lib.static.d.ts",
      "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "signature": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
      "affectsGlobalScope": true,
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "7d9536f4791b753b702bfcacf1e4bb83-/*! *****************************************************************************\nCopyright (c) Microsoft Corporation. All rights reserved.\nLicensed under the Apache License, Version 2.0 (the \"License\"); you may not use\nthis file except in compliance with the License. You may obtain a copy of the\nLicense at http://www.apache.org/licenses/LICENSE-2.0\n\nTHIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY\nKIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED\nWARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,\nMERCHANTABILITY OR NON-INFRINGEMENT.\n\nSee the Apache Version 2.0 License for specific language governing permissions\nand limitations under the License.\n***************************************************************************** */\n\n/// <reference no-default-lib=\"true\"/>\n\n// The ts-static library. It replaces every other library when the \"static\" option is enabled.\n//\n// Each declaration must be true for every input: nothing here may use `any`, and a function that can\n// fail must say so in its result type.\n\n/** A 64-bit floating-point number. */\ntype double = number;\n\n// Types that the compiler looks up by name.\n\ninterface Object {}\n\ninterface Function {}\n\ninterface CallableFunction extends Function {}\n\ninterface NewableFunction extends Function {}\n\ninterface IArguments {}\n\ninterface RegExp {}\n\ninterface Boolean {}\n\ninterface Number {}\n\ninterface BigInt {}\n\ninterface Symbol {}\n\ninterface SymbolConstructor {\n    readonly iterator: unique symbol;\n}\n\ndeclare const Symbol: SymbolConstructor;\n\n// The checker uses `bigint` for the index of a string, array or tuple.\ninterface String {\n    readonly length: bigint;\n    readonly [index: double]: string;\n    /** Converts all letters to upper case. */\n    toUpperCase(): string;\n    [Symbol.iterator](): Iterator<string, undefined, unknown>;\n}\n\ninterface Array<T> {\n    readonly length: bigint;\n    readonly [index: double]: T;\n    // JavaScript also passes the index and the array to a callback. It doesn't see them, because a function that accepts\n    // more arguments than its type mentions gets a wrapper when it is converted to that type.\n    /** Returns an array with the result of a function for each element. */\n    map<R>(f: (value: T) => R): R[];\n    /** Returns an array of the elements for which a function returns `true`. */\n    filter(f: (value: T) => boolean): T[];\n    /** Joins the strings of an array, with a separator between them. */\n    join(this: string[], separator: string): string;\n    [Symbol.iterator](): Iterator<T, undefined, unknown>;\n}\n\n// Arrays are always immutable, so this is only another name for the same type.\ntype ReadonlyArray<T> = Array<T>;\n\n// Iteration, as used by `for...of`.\n\ninterface IteratorYieldResult<T> {\n    readonly done?: false;\n    readonly value: T;\n}\n\ninterface IteratorReturnResult<T> {\n    readonly done: true;\n    readonly value: T;\n}\n\ntype IteratorResult<T, TReturn> = IteratorYieldResult<T> | IteratorReturnResult<TReturn>;\n\ninterface Iterator<T, TReturn, TNext> {\n    next(...value: readonly [] | readonly [TNext]): IteratorResult<T, TReturn>;\n}\n\ninterface Iterable<T, TReturn, TNext> {\n    [Symbol.iterator](): Iterator<T, TReturn, TNext>;\n}\n\n// Exact numbers.\n\n/** An exact decimal number of any size and precision, but not `NaN` or infinity. Only literals convert to it. */\ndeclare class decimal {\n    private constructor();\n    private readonly digits: string;\n    private readonly exponent: bigint;\n}\n\n// Expected failures.\n\n/** An expected failure, which a function returns as in `string | Error`. No object has this type, whatever its properties are. */\n// A class is a kind of its own. Those of the library are in compiler/staticruntime.mjs.\ndeclare class Error {\n    constructor(message: string);\n    readonly message: string;\n}\n\n// JSON.\n\n/** Everything that JSON can contain. */\ntype Json = null | boolean | decimal | string | Json[] | { [key: string]: Json; };\n\ninterface JSON {\n    /** Reads JSON without rounding any number. The result is an `Error` only if the text isn't valid JSON. */\n    parse(text: string): Json | Error;\n}\n\n// Like the classes, it is in compiler/staticruntime.mjs. So are the functions below. The checker knows their names, see\n// checker/nominal.go.\ndeclare const JSON: JSON;\n\n// Conversions of exact numbers.\n\n/** Converts to the nearest `double`. A number that is too large becomes `Infinity` or `-Infinity`. */\ndeclare const toDouble: (value: decimal) => double;\n\n/**\n * Rounds to the nearest whole number, and halves away from zero: `2.5` becomes `3`, and `-2.5` becomes `-3`. The result is an\n * `Error` only if it would have more than a million digits.\n */\ndeclare const toBigint: (value: decimal) => bigint | Error;\n\n// Input.\n\n/** The arguments of the program, without the names of Node.js and the program itself. */\ndeclare const commandLineArguments: string[];\n\n/** Reads a UTF-8 file. The result is an `Error` if this fails, or if the file contains anything else. */\ndeclare const readTextFile: (path: string) => string | Error;\n\n// Records in generic code.\n\n/** The type `T` without the properties `K`. For `v: T`, `{ ...v, y: 1.5 }` has type `Omit<T, \"y\"> & { y: double }`. */\ntype Omit<T, K> = { [P in keyof T as P extends K ? never : P]: T[P]; };\n\n// Telling values apart.\n\n/**\n * Calls the first handler whose parameter type the value fits, and returns its result. The handler receives the value\n * converted to this type. Every possible value must be covered.\n *\n * Every handler is a function with one parameter that is written in the call. The parameter of the last one can do without\n * a type. It then receives whatever is left.\n */\n// The checker gives every call its own signature, and doesn't allow any other use.\ndeclare const match: <T, R>(value: T, ...handlers: readonly ((value: never) => R)[]) => R;\n\n/**\n * The values of type `T` that don't fit `Q`. In generic code, the later handlers of `match` receive this type: after\n * `(n: null) => ...`, a `T` is an `Unmatched<T, null>`.\n */\n// The checker decides this by the rules of `match`, and not by assignability.\ntype Unmatched<T, Q> = T extends Q ? never : T;\n\n// Output.\n\ninterface Console {\n    /** Prints the values on one line, separated by spaces. */\n    log(...values: readonly unknown[]): void;\n}\n\ndeclare const console: Console;\n",
        "affectsGlobalScope": true,
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../show.ts",
      "version": "8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");",
      "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "8cf5b02a75461d4df76adaa21e1b5c85-export const show = <T>(v: T): string => match(v, rest => \"same\");",
        "signature": "09265af47207f3a9c8434a8a37e70d8b-export declare const show: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../through.ts",
      "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
      "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "81a206ba592252ed98a88f82bd60f358-import { show } from \"./show.js\";\nexport const through = <T>(v: T): string => show(v);",
        "signature": "ef57a42f2e3fb899b5eac88cc3d36726-export declare const through: <T>(v: T) => string;\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../main.ts",
      "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
      "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "997b5d7e2268203872c5b0e223af7b65-import { through } from \"./through.js\";\nconsole.log(through(() => \"f\"), through(\"s\"));",
        "signature": "abe7d9981d6018efb6b2b794f40a1607-export {};\n",
        "impliedNodeFormat": 1
      }
    },
    {
      "fileName": "../stored.ts",
      "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
      "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
      "impliedNodeFormat": "CommonJS",
      "original": {
        "version": "e3505986dfb1c072b0fcab4c23be53be-import { through } from \"./through.js\";\nexport const stored = { through };",
        "signature": "29125807df49d6858e081a419e029c96-import { through } from \"./through.js\";\nexport declare const stored: {\n    through: typeof through;\n};\n",
        "impliedNodeFormat": 1
      }
    }
  ],
  "fileIdsList": [
    [
      "../through.ts"
    ],
    [
      "../show.ts"
    ]
  ],
  "options": {
    "module": 99,
    "outDir": "./",
    "static": true,
    "target": 99
  },
  "referencedMap": {
    "../main.ts": [
      "../through.ts"
    ],
    "../stored.ts": [
      "../through.ts"
    ],
    "../through.ts": [
      "../show.ts"
    ]
  },
  "size": 7935
}

tsconfig.json::
SemanticDiagnostics::
*refresh*    /home/src/workspaces/project/show.ts
*refresh*    /home/src/workspaces/project/through.ts
*refresh*    /home/src/workspaces/project/main.ts
*refresh*    /home/src/workspaces/project/stored.ts
Signatures::
(computed .d.ts) /home/src/workspaces/project/show.ts
(computed .d.ts) /home/src/workspaces/project/through.ts
(computed .d.ts) /home/src/workspaces/project/main.ts
(computed .d.ts) /home/src/workspaces/project/stored.ts


Edit [4]:: no change

tsc 
ExitStatus:: Success
Output::

tsconfig.json::
SemanticDiagnostics::
Signatures::
