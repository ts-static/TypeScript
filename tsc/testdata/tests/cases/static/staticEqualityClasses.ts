// @static: true
// @module: esnext

// @filename: email.ts
export class Email {
    private constructor(public domain: string, private name: string, private tags: string[]) {}
    static create(name: string, domain: string, tags: string[]): Email { return new Email(domain, name, tags); }
    show(): string { return `${this.name}@${this.domain}`; }
    equals(other: Email): boolean { return this === other; }
    withName(name: string): boolean { return this.name === name; }
}
export class Other {
    constructor(public domain: string, private name: string, private tags: string[]) {}
}

// @filename: main.ts
import { Email, Other } from "./email.js";

const same = (a: Email, b: Email): boolean => a === b;
const ann = Email.create("ann", "a.at", ["x"]);
console.log(same(ann, ann), same(ann, Email.create("ann", "a.at", ["x"])), same(ann, Email.create("bob", "a.at", ["x"])), same(ann, Email.create("ann", "a.at", [])));
console.log(ann.equals(Email.create("ann", "a.at", ["x"])), ann.withName("ann"));

// Classes with the same fields are different, and so is a record.
type All = Email | Other | { domain: string } | string;
const sameAll = (a: All, b: All): boolean => a === b;
console.log(sameAll(ann, new Other("a.at", "ann", ["x"])), sameAll({ domain: "a.at" }, ann), sameAll(new Other("a", "b", []), new Other("a", "b", [])));

const contains = <T extends Data>(list: T[], value: T): boolean => list.filter(v => v === value).length > 0;
console.log(contains([ann], Email.create("ann", "a.at", ["x"])), contains<All>([ann, "a"], { domain: "a.at" }));
