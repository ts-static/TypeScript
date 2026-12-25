// A class is told apart by its declaration, not by its members.

// @module: esnext

export {};

class Meter { constructor(public value: double) {} }
class Second { constructor(public value: double) {} }
type Value = { value: double };
type Dictionary = { [key: string]: double };

const kind = (v: Meter | Second | Value | bigint[] | null) => match(v,
    (m: Meter) => `meter ${m.value}`,
    (s: Second) => `second ${s.value}`,
    (r: Value) => `record ${r.value}`,
    (xs: bigint[]) => "array",
    _ => "null");
console.log(kind(new Meter(1)), kind(new Second(2)), kind({ value: 3 }), kind([1]), kind(null));

const inDictionary = (v: Dictionary | Meter) => match(v, (d: Dictionary) => "dictionary", m => `meter ${m.value}`);
console.log(inDictionary({ value: 1 }), inDictionary(new Meter(1)));

// Conversions of a union leave the values of classes as they are.
type Wide = { value: double; extra: string };
const narrow = (v: Wide | Meter | Second): Value | Second | Meter => v;
console.log(kind(narrow({ value: 1, extra: "e" })), kind(narrow(new Meter(1))), kind(narrow(new Second(1))));
const wide: Wide = { value: 1, extra: "e" };
const list: (Meter | Value)[] = [new Meter(1), wide].map(v => v);
console.log(list.map(kind).join(", "));
const inRecord: { v: Meter | Value } = { v: wide };
console.log(kind(inRecord.v));

// A pattern without a type selects the classes with a public member of this name, and binds methods.
class Circle {
    constructor(public radius: double, private name: string) {}
    area(): double { return this.radius * this.radius * 3; }
}
class Named { constructor(public name: string) {} }
const describe = (v: Circle | Named | { side: double }) => match(v,
    ({ name }) => `named ${name}`,
    ({ side }) => `square ${side}`,
    ({ area, radius }) => `circle ${area()} ${radius}`);
console.log(describe(new Circle(2, "c")), describe(new Named("n")), describe({ side: 2 }));
const annotated = (v: Circle | string) => match(v, ({ area }: Circle) => area(), _ => 0.0);
console.log(annotated(new Circle(1, "c")));

// In generic code, where the type of the value is only known as `T`
const isMeter = <T>(v: T): boolean => match(v, (_: Meter) => true, _ => false);
const isValue = <T>(v: T): boolean => match(v, (_: Value) => true, _ => false);
console.log(isMeter(new Meter(1)), isMeter(new Second(1)), isMeter({ value: 1.5 }), isMeter("a"), isMeter(null));
console.log(isValue(new Meter(1)), isValue(new Error("a")), isValue({ value: 1.5 }), isValue(undefined));
const same = <T extends Meter>(v: T): T => v;
console.log(same(new Meter(4)).value);

// A discriminant narrows classes too.
class Cat { constructor(public lives: bigint) {} kind: "cat" = "cat"; }
class Dog { kind: "dog" = "dog"; bark(): string { return "wau"; } }
const speak = (v: Cat | Dog) => v.kind === "cat" ? `${v.lives}` : v.bark();
console.log(speak(new Cat(9)), speak(new Dog()));

// Fields with functions that need labels
class Labelled { constructor(public f: (() => string) | (() => double)) {} }
const call = (v: Labelled) => match(v.f, (s: () => string) => s(), d => `${d()}`);
console.log(call(new Labelled(() => "text")), call(new Labelled(() => 1.5)));
const fromField = (v: Labelled | { f: (() => double) | (() => string) }) => match(v.f, (s: () => string) => s(), d => `${d()}`);
console.log(fromField(new Labelled(() => "text")), fromField({ f: () => "record" }), fromField(new Labelled(() => 2.5)));
const viaPattern = ({ f }: Labelled) => match(f, (s: () => string) => s(), d => `${d()}`);
console.log(viaPattern(new Labelled(() => "text")), viaPattern(new Labelled(() => 1.5)));

// The names of the program don't matter to the emitted tests, and neither does the order of the declarations.
const before = (v: Later | string) => match(v, (Later: Later) => Later.x, s => s);
console.log(before("before"));
class Later { x: string = "later"; }
console.log(before(new Later()));
class decimal { digits: string = "own"; }
const own = (v: decimal | { digits: string }) => match(v, (d: decimal) => "class", r => "record");
console.log(own(new decimal()), own({ digits: "1" }));
class Class { x: bigint = 1; }
class __Class { x: bigint = 2; }
const which = (v: Class | __Class | { x: bigint }) => match(v, (c: Class) => "Class", (c: __Class) => "__Class", r => "record");
console.log(which(new Class()), which(new __Class()), which({ x: 3 }));
class Error2 { x: bigint = 1; }
const __Error2 = "a variable of the program";
console.log(match(new Error2(), ({ x }) => x), __Error2);
