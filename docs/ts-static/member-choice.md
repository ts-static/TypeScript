# Which member of a union takes a value

Examples for one core rule of the language: **if several members of a union could take a value, which one does?** The rules below were decided and built on 2026-12-26 (ticket 152). This document collects programs that every change to them has to be tried on, what they do today, and what they should do where that is still open.

## How to read the examples

Every program runs. `node .scratch/ts-static/members.mjs` compiles them all, and writes the results into this document:

- `// today:` is what the compiler of this repository does
- `// error:` is an error that it reports
- `// decided:` is written by hand, and says what the rules give: a value, or an `error`. It is missing where nothing changes. No compiler has confirmed it.
- `// decided: open` means that the rules don't settle the case yet, see "Open questions"

Programs in the language `typescript` instead of `ts` use features that don't exist yet, and don't run.

All programs start with these types and values:

```ts
type Animal = { name: string };
type Dog = { name: string; breed: string };
type OrDog<T> = T | Dog; // OrDog<Animal> has a later member that converts to an earlier one

type Person = { name: string; phone?: string };
type Company = { name: string; vat?: string }; // converts to Person, and Person to it

type Titled = { title: string };
type Numbered = { title?: string; id: bigint };
type Draft = Titled | Numbered; // neither converts to the other, so this union can be declared

const tom: Animal = { name: "Tom" };
const rex: Dog = { name: "Rex", breed: "Collie" };
const ann: Person = { name: "Ann", phone: "555" };
const acme: Company = { name: "Acme", vat: "U1" };
const full = { title: "Go", id: 7 }; // { title: string; id: bigint }, which is neither a Titled nor a Numbered
const either = <S, T>(first: boolean, left: S, right: T): S | T => first ? left : right;
const contact = either(false, ann, acme); // a Person | Company
```

## The rules

1. A value that already belongs to a member of the expected type stays as it is.
2. Otherwise, the first member that takes the value wins.
3. It is an error if a later member that could also take it would keep something that is lost.

`?:`, `??`, lists, `match`, spreads and inferred returns only **join** values. Each one keeps its type, so nothing is converted, and an error is never at the call of a generic function such as `either`. A plain type as the target is clear intent, so it can drop properties. To fix an error, name the member, as in `const typed: Numbered = full`, or swap the members in the declaration.

Rejected: that the member that keeps more takes the value without an error, that the compiler orders the members, that only an order that can't lose anything may be declared, and an error for every property that is dropped.

## 1. Inferred unions

Nobody wrote the order of these unions, and often nobody sees it.

### 1.1 Branches

```ts
const choose = (first: boolean, p: Person, c: Company) => first ? p : c;
console.log(choose(false, ann, acme));
// today: { name: 'Acme', vat: 'U1' }
const orElse = (p: Person | undefined, c: Company) => p ?? c;
console.log(orElse(undefined, acme));
// today: { name: 'Acme', vat: 'U1' }
const byNumber = (n: bigint) => match(n, (_: 1) => ann, _ => acme);
console.log(byNumber(2));
// today: { name: 'Acme', vat: 'U1' }
const returned = (b: boolean) => { if (b) return ann; return acme; };
console.log(returned(false));
// today: { name: 'Acme', vat: 'U1' }
```

### 1.2 Lists and spreads

```ts
console.log([tom, rex]);
// today: [ { name: 'Tom' }, { name: 'Rex', breed: 'Collie' } ]
const base = { pet: rex };
const change: { pet?: Animal } = {};
console.log({ ...base, ...change });
// today: { pet: { name: 'Rex', breed: 'Collie' } }
```

### 1.3 Reads already keep everything

The same union, `Animal | Dog`, comes from a read here. Nothing is lost, because the value isn't converted.

```ts
const pets = { first: tom, second: rex };
const read = (key: "first" | "second") => pets[key];
console.log(read("second"));
// today: { name: 'Rex', breed: 'Collie' }
const petOf = ({ pet }: { kind: "a"; pet: Animal } | { kind: "b"; pet: Dog }) => pet;
console.log(petOf({ kind: "b", pet: rex }));
// today: { name: 'Rex', breed: 'Collie' }
```

## 2. Declared unions

### 2.1 A detour changes the result

Both members of `Draft` can hold something of `full`, and the second one can hold all of it.

```ts
const direct: Draft = full;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(direct);
const typed: Numbered = full;
const detour: Draft = typed;
console.log(detour);
const same = (a: Draft, b: Draft) => a === b;
console.log(same(direct, detour));
```

### 2.2 The order of the declaration changes the result

```ts
const titledFirst: Titled | Numbered = full;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(titledFirst);
const numberedFirst: Numbered | Titled = full;
console.log(numberedFirst);
```

### 2.3 Inside of other types

```ts
const box: { item: Draft } = { item: full };
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(box);
const list: Draft[] = [full];
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(list);
const entries: { [key: string]: Draft } = { a: full };
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(entries);
const lists: Titled[] | Numbered[] = [full];
// error: TS18299: A value of type '{ title: string; id: bigint; }[]' would become member 'Titled[]' of this union and lose 'id', which the later member 'Numbered[]' keeps. Give it type 'Numbered[]' first, or write 'Numbered[]' before 'Titled[]'.
console.log(lists);
```

### 2.4 A tree loses all of its children

The worst case so far. The union is allowed, because a `Tree` without a `label` doesn't convert to `{ label: string }`.

```ts
type Tree = { label: string } | { label?: string; kids: Tree[] };
type Named = { label: string; kids: Named[] };
const root: Named = { label: "root", kids: [{ label: "leaf", kids: [] }] };
const tree: Tree = root;
// error: TS18299: A value of type 'Named' would become member '{ label: string; }' of this union and lose 'kids', which the later member '{ label?: string; kids: Tree[]; }' keeps. Give it type '{ label?: string; kids: Tree[]; }' first, or write '{ label?: string; kids: Tree[]; }' before '{ label: string; }'.
console.log(tree);
```

### 2.5 Members that keep different things

No choice of a member helps here, because each one loses something that the other keeps. By rule 3, this is an error too. The program has to say what it drops, for example with `const typed: Person = …`.

```ts
const found: { id: bigint } | { name: string; city: string } = { id: 1, name: "Ann", city: "Graz" };
// error: TS18299: A value of type '{ id: bigint; name: string; city: string; }' would become member '{ id: bigint; }' of this union and lose 'name', which the later member '{ name: string; city: string; }' keeps. Give it type '{ name: string; city: string; }' first, or write '{ name: string; city: string; }' before '{ id: bigint; }'.
console.log(found);
const both: typeof contact = { name: "Both", phone: "555", vat: "U1" };
// error: TS18299: A value of type '{ name: string; phone: string; vat: string; }' would become member 'Person' of this union and lose 'vat', which the later member 'Company' keeps. Give it type 'Company' first, or write 'Company' before 'Person'.
console.log(both);
```

### 2.6 Dictionaries and literals

```ts
const texts: { a: string } | { [key: string]: string } = { a: "1", b: "2" };
// error: TS18299: A value of type '{ a: string; b: string; }' would become member '{ a: string; }' of this union and lose 'b', which the later member '{ [key: string]: string; }' keeps. Give it type '{ [key: string]: string; }' first, or write '{ [key: string]: string; }' before '{ a: string; }'.
console.log(texts);
type Status = { kind: "ok" } | { kind: "ok" | "error"; message: string };
const status: Status = { kind: "ok", message: "fine" };
// error: TS18299: A value of type '{ kind: "ok"; message: string; }' would become member '{ kind: "ok"; }' of this union and lose 'message', which the later member '{ kind: "ok" | "error"; message: string; }' keeps. Give it type '{ kind: "ok" | "error"; message: string; }' first, or write '{ kind: "ok" | "error"; message: string; }' before '{ kind: "ok"; }'.
console.log(status);
```

### 2.7 Numbers

`3` can stay a `bigint` or become the `double` `3.0`. No property is lost, so the first member still takes it.

```ts
const amount: double | bigint = 3;
console.log(amount);
const pick = (b: boolean) => b ? 1.5 : 3;
console.log(pick(false));
const later: double | bigint = pick(false);
console.log(later);
const point: { x: double } | { x: bigint; y: string } = { x: 3, y: "y" };
// error: TS18299: A value of type '{ x: 3; y: string; }' would become member '{ x: double; }' of this union and lose 'y', which the later member '{ x: bigint; y: string; }' keeps. Give it type '{ x: bigint; y: string; }' first, or write '{ x: bigint; y: string; }' before '{ x: double; }'.
console.log(point);
```

## 3. Generic code

### 3.1 A generic function and the same function with its types written out

ADR 0006 says that they behave alike, with the choice of a member as the exception.

```ts
const orNumbered = <T>(v: T): T | Numbered => full;
console.log(orNumbered<Titled>({ title: "x" }));
const written = (v: Titled): Titled | Numbered => full;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(written({ title: "x" }));
```

```ts
const pet: OrDog<Animal> = rex;
console.log(pet);
// today: { name: 'Rex', breed: 'Collie' }
```

### 3.2 Where the type parameter hides the better member

Here it is the generic function that loses the `breed`. It can't know that `T` will be `Dog`, so this isn't an error, and stays an exception as in ADR 0004.

```ts
const forget = <T>(v: T, dog: Dog): T | Animal => dog;
console.log(forget<Dog>(rex, rex));
// today: { name: 'Rex' }
const written = (v: Dog, dog: Dog): Dog | Animal => dog;
console.log(written(rex, rex));
// today: { name: 'Rex', breed: 'Collie' }
```

### 3.3 The type argument decides

```ts
const same = <T>(v: T): T => v;
console.log(same(full));
console.log(same<Draft>(full));
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
```

If the type parameter has a constraint, the compiler doesn't report what gets lost yet (ticket 202):

```ts
const read = <T extends Draft>(v: T): Draft => v;
console.log(read(full));
// today: { title: 'Go' }
// decided: open
const item = <T extends { item: Draft }>(v: T) => v.item;
console.log(item({ item: full }));
// today: { title: 'Go' }
// decided: open
```

### 3.4 One type parameter for two values

`T` is inferred as one type, `Animal`, which is no union. So this isn't changed by any rule about members.

```ts
const one = <T>(a: T, b: T): T[] => [a, b];
console.log(one(tom, rex));
// today: [ { name: 'Tom' }, { name: 'Rex' } ]
const two = <S, T>(a: S, b: T): (S | T)[] => [a, b];
console.log(two(tom, rex));
// today: [ { name: 'Tom' }, { name: 'Rex', breed: 'Collie' } ]
```

### 3.5 What is left after a handler

```ts
const known = <T>(v: T) => match(v, (_: null) => "none", rest => rest);
console.log(known<Draft | null>(full));
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
const orDog = <T>(v: T | null, dog: Dog) => match(v, (_: null) => dog, rest => rest);
console.log(orDog<Animal>(null, rex));
```

## 4. Conditional and mapped types

These types create unions whose order is far away from the place where a value is converted.

### 4.1 A condition for each member of a type argument

```ts
type Boxed<T> = T extends string ? { title: T } : { title?: string; id: T };
const box: Boxed<string | bigint> = full;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member '{ title: string; }' of this union and lose 'id', which the later member '{ title?: string; id: bigint; }' keeps. Give it type '{ title?: string; id: bigint; }' first, or write '{ title?: string; id: bigint; }' before '{ title: string; }'.
console.log(box);
```

```ts
type Pet<T> = T extends "any" ? Animal : Dog;
const pet: Pet<"any" | "dog"> = rex;
console.log(pet);
// today: { name: 'Rex', breed: 'Collie' }
const swapped: Pet<"dog" | "any"> = rex;
console.log(swapped);
// today: { name: 'Rex', breed: 'Collie' }
```

`Pet` creates a union that would be error 18219 if it were written. With `Boxed<bigint | string>`, the order is wrong, see F1 in `.scratch/ts-static/findings.md`.

### 4.2 Removing members

```ts
type Without<T, U> = T extends U ? never : T;
const pet: Without<OrDog<Animal> | null, null> = rex;
console.log(pet);
// today: { name: 'Rex', breed: 'Collie' }
```

```ts
type Without<T, U> = T extends U ? never : T;
const draft: Without<Titled | null | Numbered, null> = full;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(draft);
```

### 4.3 Mapped types and `T[keyof T]`

```ts
type OrDogs<T> = { [K in keyof T]: T[K] | Dog };
const pets: OrDogs<{ pet: Animal }> = { pet: rex };
console.log(pets);
// today: { pet: { name: 'Rex', breed: 'Collie' } }
type Values<T> = T[keyof T];
const value: Values<{ a: Animal; b: Dog }> = rex;
console.log(value);
// today: { name: 'Rex', breed: 'Collie' }
```

The order of the *properties* of a record decides here.

## 5. Types that grow

The choice can differ on every level, because the type arguments do. In the first program, `Animal | Dog` is only on the first level. The next one has `Animal[] | Dog`.

```ts
type Deep<T> = { v: T | Dog; n?: Deep<T[]> };
const deep: Deep<Animal> = { v: rex, n: { v: rex } };
console.log(deep);
// today: { v: { name: 'Rex', breed: 'Collie' }, n: { v: { name: 'Rex', breed: 'Collie' } } }
```

Here, the source grows as well. Each level has to choose between `{ title: T }` and `{ title?: T; id: bigint }`.

```ts
type Deep<T> = { v: { title: T } | { title?: T; id: bigint }; n?: Deep<T[]> };
type Exact<T> = { v: { title: T; id: bigint }; n?: Exact<T[]> };
const exact: Exact<string> = { v: full, n: { v: { title: ["a"], id: 8 } } };
const deep: Deep<string> = exact;
// error: TS18299: A value of type '{ title: T; id: bigint; }' would become member '{ title: T; }' of this union and lose 'id', which the later member '{ title?: T; id: bigint; }' keeps. Give it type '{ title?: T; id: bigint; }' first, or write '{ title?: T; id: bigint; }' before '{ title: T; }'.
console.log(deep.v);
console.log(deep.n?.v);
```

This one was an error before ticket 152, because the levels needed different code:

```ts
type Deep<T> = { v: T | Dog; n?: Deep<T[]> };
type Dogs<T> = { v: Dog; n?: Dogs<T[]> };
const dogs: Dogs<Animal> = { v: rex, n: { v: rex } };
const deep: Deep<Animal> = dogs;
console.log(deep.v);
// today: { name: 'Rex', breed: 'Collie' }
```

By rule 1, a `Dog` stays a `Dog` on every level, so the levels need the same code. Whether a later member keeps more is one more question about types that grow. If it is undecided, it is an error.

## 6. Parameters

An argument is converted to the type of the parameter. So **a parameter is a place where a member is chosen**, like a variable.

### 6.1 The parameter decides before `match` does

`kind` asks for `Numbered` first, and still never sees the `id`. The parameter has already dropped it.

```ts
const kind = (d: Draft) => match(d, (n: Numbered) => "numbered", (t: Titled) => "titled");
console.log(kind(full));
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
const typed: Numbered = full;
console.log(kind(typed));
```

### 6.2 A conversion that nobody sees

If a function is passed on, its parameter converts later, when it is called. Nothing at the place of the loss mentions `Draft`.

```ts
const kind = (d: Draft) => match(d, (n: Numbered) => "numbered", _ => "titled");
const kindOfFull: (d: { title: string; id: bigint }) => string = kind;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(kindOfFull(full));
const apply = <T>(v: T, f: (v: T) => string) => f(v);
console.log(apply(full, kind));
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
const keep = (d: Draft) => d;
console.log([full].map(keep));
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
const makeFull = () => full;
const make: () => Draft = makeFull;
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(make());
```

### 6.3 A parameter that needs less

This drops the `id` too, but there is only one member, and `titleOf` says that it doesn't need more. No rule about unions changes it, and the caller still has the whole value.

```ts
const titleOf = (d: Titled) => d;
console.log(titleOf(full));
// today: { title: 'Go' }
console.log(full);
// today: { title: 'Go', id: 7n }
```

### 6.4 A type in both directions

`T` is the type of a property, a parameter and a result here. `ann` has to become a `Company` on the way in, which only has one member, so the `phone` is lost with every rule.

```ts
type Cell<T> = { value: T; same: (v: T) => T };
const cell: Cell<Company> = { value: acme, same: v => v };
const wide: Cell<typeof contact> = cell;
console.log(wide.value);
// today: { name: 'Acme', vat: 'U1' }
console.log(wide.same(acme));
// today: { name: 'Acme', vat: 'U1' }
console.log(wide.same(ann));
// today: { name: 'Ann' }
```

## 7. Functions as members

The members are functions now, so the direction of their parameters is turned around.

### 7.1 The function that needs less is the more precise one

A function that needs a `title` also works where one gets a `title` and an `id`. So `NeedsTitle` converts to `NeedsAll`, although `Titled` has fewer properties. The function itself loses nothing. What gets lost is that it may be called with only a `title`, and `match` can see that.

```ts
type NeedsAll = (d: { title: string; id: bigint }) => string;
type NeedsTitle = (d: Titled) => string;
const all: NeedsAll = d => `${d.title} ${d.id}`;
const less: NeedsTitle = d => d.title;
const slot = either(true, all, less); // a NeedsAll | NeedsTitle
const later: typeof slot = less;
console.log(match(later, (f: NeedsTitle) => f({ title: "x" }), _ => "needs all"));
// today: x
```

So it isn't enough to count which properties a member keeps. A function loses something if a property of its result no longer arrives, if it no longer receives a property of an argument, or if callers can no longer pass something that a later member would allow.

### 7.2 The same with the number of parameters

```ts
const hello: (name: string) => string = name => name;
const hi: () => string = () => "hi";
const slot = either(true, hello, hi);
const later: typeof slot = hi;
console.log(match(later, (f: () => string) => "short", _ => "long"));
// today: short
```

`either(false, hello, hi)` is `short` too, because each function gets the label of its own type.

### 7.3 Parameters that convert to each other

`forCompany` becomes a function for a `Person`, so its argument goes from `Company` to `Person` and back, and loses the `vat` on the way. This is `choose` from 1.1 with the direction turned around.

```ts
const forPerson = (p: Person) => p.phone ?? "no phone";
const forCompany = (c: Company) => c.vat ?? "no vat";
const choose = (b: boolean) => b ? forPerson : forCompany;
console.log(choose(false)(acme));
// today: U1
const asPerson: (p: Person) => string = forCompany;
const back: (c: Company) => string = asPerson;
console.log(back(acme));
// today: no vat
```

`back` loses it with every rule, because `asPerson` has only one type, and the program names it.

For this result, a call of such a union also has to pass everything that any member declares.

### 7.4 A function that isn't a member

```ts
type Load = (() => Titled) | (() => Numbered);
const makeFull = () => full;
const load: Load = makeFull;
// error: TS18299: A value of type '() => { title: string; id: bigint; }' would become member '() => Titled' of this union and lose 'id', which the later member '() => Numbered' keeps. Give it type '() => Numbered' first, or write '() => Numbered' before '() => Titled'.
console.log(load());
const swapped: (() => Numbered) | (() => Titled) = makeFull;
console.log(swapped());
const plain: () => Titled = makeFull;
console.log(plain());
```

`describe` never receives the `id` of `full`, although it would use it:

```ts
type Handler = ((d: Titled) => string) | ((d: Numbered) => string);
const describe = (d: { title?: string; id?: bigint }) => `${d.title ?? "none"} ${d.id ?? "none"}`;
const handler: Handler = describe;
// error: TS18303: A function of type '(d: { title?: string; id?: bigint; }) => string' would become member '(d: Titled) => string' of this union and could no longer be called like the later member '(d: Numbered) => string'. Give it type '(d: Numbered) => string' first, or write '(d: Numbered) => string' before '(d: Titled) => string'.
console.log(match(handler, (f: (d: Titled) => string) => f(full), _ => "numbered"));
```

`silent` ignores its argument, but each member allows a call that the other one doesn't:

```ts
type Listener = ((name: string) => string) | ((count: bigint) => string);
const silent = () => "silent";
const listener: Listener = silent;
// error: TS18303: A function of type '() => string' would become member '(name: string) => string' of this union and could no longer be called like the later member '(count: bigint) => string'. Give it type '(count: bigint) => string' first, or write '(count: bigint) => string' before '(name: string) => string'.
console.log(match(listener, (f: (name: string) => string) => "takes a name", _ => "takes a count"));
```

## 8. `match`

### 8.1 The first handler wins, also if a later one would get more

The value isn't lost here: each handler gets what it asks for, and `typed` still exists. The programmer has written the handlers in this order.

```ts
const typed: Numbered = full;
const titledFirst = (n: Numbered) => match(n, (t: Titled) => "titled", _ => "numbered");
console.log(titledFirst(typed));
// today: titled
const numberedFirst = (n: Numbered) => match(n, (m: Numbered) => "numbered");
console.log(numberedFirst(typed));
// today: numbered
```

### 8.2 A handler that can't be reached is an error

So `match` has a safeguard that a conversion to a union doesn't have. It reports the case of `full`, which section 2 loses silently.

```ts
console.log(match(full, (t: Titled) => t, (n: Numbered) => n));
// error: TS18231: This handler can never be reached, because the earlier handlers cover every value.
```

`Person` and `Company` can't be told apart in either order:

```ts
console.log(match(contact, (p: Person) => "person", (c: Company) => "company"));
// error: TS18231: This handler can never be reached, because the earlier handlers cover every value.
```

### 8.3 A handler whose parameter is a union

Two choices follow each other: `match` chooses the handler, and then the handler's parameter chooses a member, like any other conversion.

```ts
const orText = (v: { title: string; id: bigint } | string) => match(v, (d: Draft) => d, _ => "text");
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
console.log(orText(full));
```

### 8.4 A value whose type converts to no member

`Loose` doesn't convert to `Draft`, because its `id` may be a text. This value still fits, so the contents decide, at runtime. The rules compare types, so they don't say anything here.

```ts
type Loose = { title: string | bigint; id: bigint };
const asDraft = (v: Loose) => match(v, (d: Titled | { title?: string | null; id: bigint }) => d, _ => "other");
console.log(asDraft({ title: "Go", id: 7 }));
// today: { title: 'Go' }
// decided: open
```

## 9. Overloaded functions

They don't exist yet (ticket 17), so nothing here runs. An overloaded function is the counterpart of a union: a union value belongs to *one* of the members, and an overloaded function has *all* of the signatures. A function for `A | B` has the type `((v: A) => R) & ((v: B) => R)`.

### 9.1 Bodies in an order

```typescript
function describe({ title }: Titled) { return title; }
function describe({ id }: Numbered) { return id; }
describe(full); // decided: error
```

The type theory says that this means the same as a `match` with these bodies as its handlers. For a `match`, the first handler wins:

```ts
const describe = (d: { title: string; id: bigint }) => match(d, (t: Titled) => t.title);
console.log(describe(full));
// today: Go
```

A call follows the rules for unions, so `describe(full)` is an error: `Numbered` would keep the `id`. The two other ways to write it are errors too: `match` with both handlers (8.2), and a parameter of type `Draft` (6.1). With `Numbered` first, it is fine.

### 9.2 A union as the argument

```typescript
declare const draft: Draft;
describe(draft); // string | bigint, one signature for each member
describe(typed); // string | bigint: a Numbered can have a title, and then the first body takes it
```

### 9.3 As a value

```typescript
[full].map(describe); // decided: error, for the same reason as describe(full)
const f: ((t: Titled) => string) | ((n: Numbered) => string | bigint) = describe; // converts to both members, and neither is better
```

## 10. What stays as it is

A class has no subtypes and no value in common with a record, so there is always at most one member that takes it. Its fields are ordinary places for a value:

```ts
class Cat { readonly name: string; constructor(name: string) { this.name = name; } }
const pick = (b: boolean) => b ? tom : new Cat("Tom");
console.log(match(pick(false), (c: Cat) => "cat", _ => "animal"));
class Shelf { readonly item: Draft; constructor(item: Draft) { this.item = item; } }
console.log(new Shelf(full).item);
// error: TS18299: A value of type '{ title: string; id: bigint; }' would become member 'Titled' of this union and lose 'id', which the later member 'Numbered' keeps. Give it type 'Numbered' first, or write 'Numbered' before 'Titled'.
```

## 11. A joined value meets an expected type

`?:`, lists, `match` and generic functions join values of several types, and each value belongs to the member that it came from. `contact` is such a value. If it meets another type later, a conversion has to find this member, and then a place for it.

### 11.1 The same union with one more member

Nothing has to be chosen here: the `Company` is a member of both unions, so it stays as it is.

```ts
const again: typeof contact = contact;
console.log(again);
// today: { name: 'Acme', vat: 'U1' }
const orNull: typeof contact | null = contact;
console.log(orNull);
// today: { name: 'Acme', vat: 'U1' }
const orText = (v: typeof contact): typeof contact | string => v;
console.log(orText(contact));
// today: { name: 'Acme', vat: 'U1' }
```

### 11.2 A value that hasn't been joined

`acme` has the type of a member, but no union around it.

```ts
const show = (v: typeof contact) => v;
console.log(show(contact));
// today: { name: 'Acme', vat: 'U1' }
console.log(show(acme));
// today: { name: 'Acme', vat: 'U1' }
const joined = (b: boolean): typeof contact => either(b, ann, acme);
console.log(joined(false));
// today: { name: 'Acme', vat: 'U1' }
const returned = (b: boolean): typeof contact => { if (b) return ann; return acme; };
console.log(returned(false));
// today: { name: 'Acme', vat: 'U1' }
```

### 11.3 A type that takes every member

```ts
const all: { name: string; phone?: string; vat?: string } = contact;
console.log(all);
// today: { name: 'Acme', vat: 'U1' }
const person: Person = contact;
console.log(person);
// today: { name: 'Acme' }
```

### 11.4 The contents don't show the member

`part` is a `Part`, but its contents also belong to `Full`, which comes first in the joined union. The two would be converted differently, so joining changes the result today. Every type is still true.

Decided: a wrapper around `part` contains the index of its member. Then joining first gives the same as converting directly. The label isn't part of the value, so `===`, `match` and `console.log` don't see it.

```ts
type Full = { title: string; note: string };
type Part = { title: string; note?: string };
type Target = { title: string; note: string } | { title: string };
const whole: Full = { title: "Go", note: "new" };
const part: Part = { title: "Go", note: "new" };
const direct: Target = part;
console.log(direct);
// today: { title: 'Go' }
const joined: Target = either(false, whole, part);
console.log(joined);
// today: { title: 'Go', note: 'new' }
// decided: { title: 'Go' }
```

It is the same for a literal next to its base type, and there the value changes:

```ts
const count: { x: bigint } = { x: 1 };
const direct: { x: double } | { x: bigint } = count;
console.log(direct);
// today: { x: 1n }
const one: { x: 1 } = { x: 1 };
const joined: { x: double } | { x: bigint } = either(false, one, count);
console.log(joined);
// today: { x: 1 }
// decided: { x: 1n }
```

### 11.5 Functions carry their member

A label says which member a function belongs to (ADR 0007), so nothing has to be guessed. A stored generic function can't set it today, and is error 18244. With an index for `S | T` that the caller translates, it can:

```ts
const tools = { either };
const hi: () => string = () => "hi";
const hello: (name: string) => string = name => name;
const slot = tools.either(false, hi, hello);
// error: TS18244: With these type arguments, type 'S | T' becomes '(() => string) | ((name: string) => string)', which this generic function cannot produce.
console.log(match(slot, (s: () => string) => "short", _ => "long"));
// decided: long
```

With `either` itself, it works:

```ts
const hi: () => string = () => "hi";
const hello: (name: string) => string = name => name;
const kind = (f: (() => string) | ((name: string) => string)) => match(f, (s: () => string) => "short", _ => "long");
console.log(kind(either(true, hi, hello)));
// today: short
console.log(kind(either(false, hi, hello)));
// today: long
```

## What the examples show

**Covariance and contravariance are related, but they aren't the cause.** They say which of two types is the source and which is the target. A result, a property and an element convert in the direction of the whole type, and a parameter in the other one. In both cases, a value then arrives at a type, and if that is a union, the same question comes up. So:

- **Parameters need no rule of their own.** Sections 6.1 and 6.2 have the same loss as 2.1, and the same rules cover it. It is only harder to see there.
- **Functions as members need their own meaning of "lost".** For data, a more precise type has more properties. For a function, it accepts more, so its parameter has *fewer* (7.1).

**Conditional types state the intent.** With `T extends "any" ? Animal : Dog` as the result type, each handler of a `match` converts to its own branch, so the condition names the member (tickets 134 and 136).

## Open questions

| Question | Examples |
| --- | --- |
| Which member counts for a `T` whose constraint is a union, and where `match` goes by contents? | 3.3, 8.4 |
