// Which member of a union takes a value: its own type if that is a member, and otherwise the first one that it converts to.
// See docs/ts-static/member-choice.md and ADR 0004.

// @module: esnext

export {};

type Animal = { name: string };
type Dog = { name: string; breed: string };
type OrDog<T> = T | Dog;
type Person = { name: string; phone?: string };
type Company = { name: string; vat?: string };

const tom: Animal = { name: "Tom" };
const rex: Dog = { name: "Rex", breed: "Collie" };
const ann: Person = { name: "Ann", phone: "555" };
const acme: Company = { name: "Acme", vat: "U1" };
const choose = (b: boolean) => b ? ann : acme;
const contact = choose(false);

// A value whose type is a member stays whole.
const pet: OrDog<Animal> = rex;
const list: OrDog<Animal>[] = [tom, rex];
const box: { pet: OrDog<Animal> } = { pet: rex };
const entries: { [key: string]: OrDog<Animal> } = { a: rex };
const tuple: [OrDog<Animal>, bigint] = [rex, 1];
const make: () => OrDog<Animal> = () => rex;
const show = (v: OrDog<Animal>) => v;
console.log(pet, list, box, entries, tuple, make(), show(rex));

// A type that is written again is the same member.
const again: OrDog<Animal> = ((dog: { breed: string; name: string }) => dog)(rex);
console.log(again);

// So does each member of a joined value.
const orNull: typeof contact | null = contact;
const orText = (v: typeof contact): typeof contact | string => v;
const back: typeof contact = acme;
const inside: { item: typeof contact | null }[] = [{ item: contact }];
console.log(orNull, orText(contact), orText(acme), back, inside);

// A return type can be such a union, also inside of another type.
const written = (b: boolean): Person | Company => b ? ann : acme;
const twoReturns = (b: boolean): Person | Company => { if (b) return ann; return acme; };
type Make = (b: boolean) => Person | Company;
const made: Make = written;
console.log(written(false), twoReturns(false), made(false));

// Conditional and mapped types can create such unions, too.
type Pet<T> = T extends "any" ? Animal : Dog;
const conditional: Pet<"any" | "dog"> = rex;
type OrDogs<T> = { [K in keyof T]: T[K] | Dog };
const mapped: OrDogs<{ pet: Animal }> = { pet: rex };
type Values<T> = T[keyof T];
const value: Values<{ a: Animal; b: Dog }> = rex;
console.log(conditional, mapped, value);

// Types that grow choose the same on every level.
type Deep<T> = { v: T | Dog; n?: Deep<T[]> };
type Dogs<T> = { v: Dog; n?: Dogs<T[]> };
const deep: Deep<Animal> = { v: rex, n: { v: rex } };
const dogs: Dogs<Animal> = { v: rex, n: { v: rex, n: { v: rex } } };
const deepDogs: Deep<Animal> = dogs;
console.log(deep, deepDogs);

// The type parameter hides the better member.
const forget = <T>(v: T, dog: Dog): T | Animal => dog;
console.log(forget<Dog>(rex, rex));

// Literals keep their value next to their base type. Otherwise, the first member decides.
type Size = 1 | double;
const added = (v: Size): Size | bigint => v;
const generic = <T>(v: T): T | bigint => v;
const kind = (v: bigint | double): string => match(v, (b: bigint) => "bigint", rest => "double");
const one: Size = 1;
console.log(kind(one), kind(added(one)), kind(generic<Size>(one)), kind(3));
const amount: double | bigint = 3;
console.log(amount, kind(amount));
type Price = 1.5 | decimal;
const priced = (v: Price): Price | double => v;
const kindOfPrice = (v: Price | double): string => match(v, (d: decimal) => "decimal", rest => "double");
console.log(kindOfPrice(priced(1.5)), kindOfPrice(priced(((d: decimal) => d)(2.5))));
const record = (v: { size: Size }): { size: Size | bigint } => v;
console.log(record({ size: 1 }));

// Functions: a label for each member, also if an earlier one is more general.
const hello: (name: string) => string = name => name;
const hi: () => string = () => "hi";
const either = <S, T>(b: boolean, left: S, right: T): S | T => b ? left : right;
const branch = (b: boolean) => b ? hello : hi;
const functions = branch(true);
const slot: typeof functions = hi;
const kindOf = (f: typeof functions) => match(f, (s: () => string) => "short", _ => "long");
console.log(kindOf(slot), kindOf(branch(true)), kindOf(branch(false)), kindOf(either(false, hello, hi)), kindOf(either(true, hello, hi)));
console.log([hello, hi].map(f => match(f, (s: () => string) => "short", _ => "long")));
const orHello = (f: typeof hello | undefined) => f ?? hi;
console.log(kindOf(orHello(undefined)), kindOf(orHello(hello)));
const withShort: { f?: () => string } = { f: hi };
const spread = { f: hello, ...withShort };
const spreadNone = { f: hello, ...(((v: { f?: () => string }) => v)({})) };
console.log(kindOf(spread.f), kindOf(spreadNone.f));

// A call passes everything that some member declares.
const forPerson = (p: Person) => p.phone ?? "no phone";
const forCompany = (c: Company) => c.vat ?? "no vat";
const run = (b: boolean) => b ? forPerson : forCompany;
console.log(run(false)(acme), run(true)(ann), either(false, forPerson, forCompany)(acme));
