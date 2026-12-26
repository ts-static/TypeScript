//// [tests/cases/static/staticUnionMembers.ts] ////

//// [staticUnionMembers.ts]
// A later member of a written union must not convert to an earlier one, because it would lose its own values:
// see docs/ts-static/type-theory.md.

type Animal = { name: string };
type Dog = { name: string; bark: string };
type Cat = { name: string; purr: string };

// Errors.
type A1 = Animal | Dog;
type A2 = { x: double } | { x: double; z: double };
type A3 = { x: double; y?: string } | { x: double; z?: string };
type A4 = Cat | Animal | undefined | Dog;
type A5 = Animal | (Cat | Dog);
type A6 = ((name: string) => string) | (() => string);
type A7 = Animal[] | Dog[];
type A8 = { pet: Animal } | { pet: Dog };
type A9 = { [key: string]: double } | { x: double };
const a10 = (v: Animal | Dog) => [v];
type A11 = { pet: Animal | Dog };

// Aliases, which are reported where they are written.
type V = Cat | Animal;
type B1 = V | Dog;
type B2 = Animal | V;
type B3 = Dog | V;
type B4 = V | (Dog | Cat);
type B5 = A1 | string;
type Reversed = Dog | Animal;
type B6 = Reversed | V;

// Type parameters. Only the declaration is reported.
type C1<T extends Dog> = Dog | T;
type C2<T extends Dog> = T | Dog;
type OrDog<T> = T | Dog;
type C3 = OrDog<Animal>;
type C4 = OrDog<Animal> | string;
type C5<T> = T | T[] | undefined;

// Allowed.
type D1 = Dog | Animal;
type D2 = Dog | Cat | Animal | undefined;
type D3 = { x: double } | { y: double };
type D4 = string | "a" | double | 1.0;
type D5 = { kind: "a"; x: double } | { kind: "b"; x: double; y: double };
type D6 = Animal | { name: string };
type D7 = { length: double } | string | double[] | (() => void);
type D8 = { kind: "a" } | { kind: "a" | "b"; x: double };
type D9 = { x: double; y?: string } | { x: double; z: double; y: double };
type D10 = (() => string) | ((name: string) => string);

// Allowed as a result, because an inferred type can be such a union.
const e1 = (b: boolean, animal: Animal, dog: Dog): Animal | Dog => b ? animal : dog;
const e2 = (b: boolean, animal: Animal, dog: Dog): { pets: (Animal | Dog)[] } => ({ pets: [animal, dog] });
type E3 = () => Animal | Dog;
type E4 = { get: () => Animal | Dog };
function e5(dog: Dog): Animal | Dog { return dog; }
type E6 = (b: boolean) => { x: double; y?: string } | { x: double; z?: string };
type E7 = (f: () => Animal | Dog) => string;

// But not as the parameter of a function in a result.
type F1 = () => (v: Animal | Dog) => string;

export {};


//// [staticUnionMembers.js]
// A later member of a written union must not convert to an earlier one, because it would lose its own values:
// see docs/ts-static/type-theory.md.
const a10 = (v) => [v];
// Allowed as a result, because an inferred type can be such a union.
const e1 = (b, animal, dog) => b ? animal : dog;
const e2 = (b, animal, dog) => ({ pets: [animal, dog] });
function e5(dog) { return dog; }
export {};
