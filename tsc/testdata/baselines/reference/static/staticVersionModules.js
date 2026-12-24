//// [tests/cases/static/staticVersionModules.ts] ////

//// [first.mts]
const prefix = "first ";
const plain = (): string => prefix;
export const first = <T,>(v: T): string => match(v, (f: () => string) => plain() + prefix + f(), rest => plain());

//// [second.cts]
import { first } from "./lib/first.mjs";
import * as all from "./lib/first.mjs";
const prefix = "second ";
function hoisted(): string { return prefix; }
export const second = <T,>(v: T): string => match(v, (f: () => string) => hoisted() + prefix + f() + first(v), rest => prefix + all.first(v));
console.log(first(() => "f"), all.first("s"));

//// [main.mts]
import { second } from "./second.cjs";
console.log(second(() => "f"), second("s"));

//// [main.cts]
import "./main.mjs";
import { second } from "./second.cjs";
console.log(second(() => "f"), second("s"));


//// [first.mjs]
const prefix = "first ";
const plain = () => prefix;
export const first = () => { };
export { plain as __plain, prefix as __prefix };
//// [second.cjs]
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.__all = exports.__first = exports.__prefix = exports.second = void 0;
exports.__hoisted = hoisted;
const first_mjs_1 = require("./lib/first.mjs");
Object.defineProperty(exports, "__first", { enumerable: true, get: function () { return first_mjs_1.first; } });
const all = __importStar(require("./lib/first.mjs"));
exports.__all = all;
const first_mjs_2 = require("./lib/first.mjs");
const prefix = "second ";
exports.__prefix = prefix;
function hoisted() { return prefix; }
const second = () => { };
exports.second = second;
console.log(first_1(() => "f"), first_2("s"));
function first_1(v) { return (f => (0, first_mjs_2.__plain)() + first_mjs_2.__prefix + f())(v); }
function first_2(v) { return (rest => (0, first_mjs_2.__plain)())(v); }
//// [main.mjs]
import { second } from "./second.cjs";
import { __hoisted as __hoisted, __prefix as __prefix } from "./second.cjs";
import { __plain as __plain, __prefix as __prefix_1 } from "./lib/first.mjs";
console.log(second_1(() => "f"), second_2("s"));
function second_1(v) { return (f => __hoisted() + __prefix + f() + first_1(v))(v); }
function first_1(v) { return (f => __plain() + __prefix_1 + f())(v); }
function second_2(v) { return (rest => __prefix + first_2(v))(v); }
function first_2(v) { return (rest => __plain())(v); }
//// [main.cjs]
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("./main.mjs");
const second_cjs_1 = require("./second.cjs");
const second_cjs_2 = require("./second.cjs");
const first_mjs_1 = require("./lib/first.mjs");
console.log(second_1(() => "f"), second_2("s"));
function second_1(v) { return (f => (0, second_cjs_2.__hoisted)() + second_cjs_2.__prefix + f() + first_1(v))(v); }
function first_1(v) { return (f => (0, first_mjs_1.__plain)() + first_mjs_1.__prefix + f())(v); }
function second_2(v) { return (rest => second_cjs_2.__prefix + first_2(v))(v); }
function first_2(v) { return (rest => (0, first_mjs_1.__plain)())(v); }
