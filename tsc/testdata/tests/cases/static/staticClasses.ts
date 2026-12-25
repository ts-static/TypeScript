// The features that a class has.

// @module: esnext
// @target: es2021,esnext

type Point = { x: double; y: double };

export class Email {
    private constructor(public domain: string, private text: string) {}
    static parse(text: string): Email | Error {
        return text === "" ? new Error("empty") : new Email("example.org", text);
    }
    static readonly(): string { return "a static function"; }
    show(): string { return this.text; }
    withDomain(domain: string): Email { return new Email(domain, this.text); }
    isSameText(other: Email): boolean { return this.text === other.text; }
}

const email = Email.parse("me@example.org");
console.log(match(email, (e: Email) => `${e.show()} at ${e.domain}`, e => e.message));
console.log(match(Email.parse(""), (e: Email) => e.show(), e => e.message));
console.log(match(email, (e: Email) => e.withDomain("a.at").domain, e => e.message));
console.log(match(email, (e: Email) => e.isSameText(e.withDomain("b")), _ => false), Email.readonly());

// Every assignment of a field converts the value, so only `x` is left.
class Fields {
    initial: { x: bigint } = { x: 1 };
    computed = [1, 2].map(n => n + 1);
    assigned: { x: double };
    optional?: string;
    readonly last: double;
    private secret = "s";
    constructor(point: Point, public size: double = 3, { y }: Point = { x: 5.5, y: 6.5 }) {
        this.assigned = point;
        if (this.assigned.x === 1.5) {
            this.last = y;
        } else {
            this.last = 0;
        }
    }
    reveal() { return this.secret; }
}
const wide = { x: 7, z: "dropped" };
const point = { x: 1.5, y: 2.5 };
const fields = new Fields(point);
console.log(fields.initial, fields.computed, fields.assigned, fields.optional, fields.last, fields.size, fields.reveal());
console.log(new Fields({ x: 0.5, y: 1.5 }, 4, point).last);

class FromWide {
    constructor(public narrow: { x: bigint }) {}
    field: { x: bigint } = wide;
}
console.log(new FromWide(wide).narrow, new FromWide(wide).field);

// `this` in arrow functions of a method, and methods that are read without being called.
class Counter {
    constructor(private start: bigint) {}
    get(): bigint { return this.start; }
    addAll(numbers: bigint[]): bigint[] { return numbers.map(n => n + this.start); }
    later(): () => bigint { return () => this.get() + match(this.start, (one: 1) => 100, _ => this.start); }
    itself(): Counter { return this; }
    unbound(): () => bigint { return this.get; }
    fromPattern(): bigint {
        const { get, start } = this;
        return get() + start;
    }
}
const counter = new Counter(1);
const { get } = counter;
const read = counter.get;
console.log(counter.addAll([1, 2]), counter.later()(), counter.itself().get(), counter.unbound()(), counter.fromPattern(), get(), read());

// A field can hold a function, which is not a method.
class Button {
    constructor(public label: string, public onClick: (at: { x: bigint }) => string) {}
    click(at: { x: bigint }): string { return this.onClick(at); }
}
const button = new Button("ok", ({ x }) => `clicked at ${x}`);
console.log(button.click(wide), button.onClick(wide), button.onClick({ x: 2 }));

// Classes that refer to each other, and one without a constructor
class Empty {
    next(): Node2 { return new Node2("n", undefined); }
}
class Node2 {
    constructor(public name: string, public next: Node2 | undefined) {}
    length(): bigint { return this.next === undefined ? 1 : 1 + this.next.length(); }
}
console.log(new Empty().next().name, new Node2("a", new Node2("b", undefined)).length());

// A generic method for which one version is enough
class Box {
    constructor(private n: bigint) {}
    pair<T>(v: T): { n: bigint; v: T } { return { n: this.n, v }; }
}
console.log(new Box(1).pair("a"), new Box(2).pair({ x: 1.5 }).v.x);

// JavaScript objects inherit a method with this name.
class Named {
    constructor(private name: string) {}
    toString(): string { return this.name; }
}
console.log(new Named("n").toString());
