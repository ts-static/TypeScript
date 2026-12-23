//// [tests/cases/static/staticModules.ts] ////

//// [first.mts]
const name = "first";
console.log(name, new Error(name));

//// [values.mts]
export const failed = (): string | Error => new Error("from another module");

//// [second.cts]
import "./first.mjs";
import { failed } from "./values.mjs";
const name = "second";
const text = (v: string | Error) => match(v, (e: Error) => e.message, rest => rest);
console.log(name, text(failed()), text(new Error(name)), new ({ Error }.Error)("b"));


//// [first.mjs]
import { Error as __Error } from "./ts-static-runtime.mjs";
const name = "first";
console.log(name, new __Error(name));
//// [values.mjs]
import { Error as __Error } from "./ts-static-runtime.mjs";
export const failed = () => new __Error("from another module");
//// [second.cjs]
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ts_static_runtime_mjs_1 = require("./ts-static-runtime.mjs");
require("./first.mjs");
const values_mjs_1 = require("./values.mjs");
const name = "second";
const text = (v) => v instanceof ts_static_runtime_mjs_1.Error ? ((e) => e.message)(v) : (rest => rest)(v);
console.log(name, text((0, values_mjs_1.failed)()), text(new ts_static_runtime_mjs_1.Error(name)), new ({ Error: ts_static_runtime_mjs_1.Error }.Error)("b"));
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error {
    constructor(message) {
        this.message = message;
    }
}
