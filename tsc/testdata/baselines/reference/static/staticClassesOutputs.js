//// [tests/cases/static/staticClassesOutputs.ts] ////

//// [email.classes.mts]
export const x = 1;

//// [email.ts]
export class Email { constructor(public text: string) {} }


//// [email.js]
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Email = void 0;
const email_classes_mjs_1 = require("./email.classes.mjs");
class Email extends email_classes_mjs_1.Email {
    text;
    constructor(text) {
        super();
        this.text = text;
    }
}
exports.Email = Email;
