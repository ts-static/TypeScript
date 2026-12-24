//// [tests/cases/static/staticInterfaceErrors.ts] ////

//// [errors.ts]
interface Animal { name: string; }
interface Dog extends Animal { bark: string; }
interface Box<T> { value: T; next?: Box<T>; }
export interface Exported { x: double; }
export default interface Default { x: double; }

// Two declarations don't become one type.
interface Merged { a: double; }
interface Merged { b: string; }

// What an interface contains is still checked.
interface Content { x: any; f(x: string): string; f(x: double): double; }

const local = () => {
    interface Local { x: double; }
    const v: Local = { x: 1.0 };
    return v.x;
};

//// [types.ts]
type Animal = { name: string };
type Dog = Animal & { bark: string };
type Box<T> = { value: T; next?: Box<T> };
type Greet = { (name: string): string };

// The word can still be a name.
const interface_ = { interface: "a" };
const dog: Dog = { name: "Rex", bark: "woof" };
const animal: Animal = dog;
const box: Box<double> = { value: 1.0, next: { value: 2.0 } };
const greet: Greet = name => `Hello ${name}`;
console.log(animal, box, greet(interface_.interface));


//// [errors.js]
const local = () => {
    const v = { x: 1.0 };
    return v.x;
};
export {};
//// [types.js]
// The word can still be a name.
const interface_ = { interface: "a" };
const dog = { name: "Rex", bark: "woof" };
const animal = __convert_1(dog);
const box = { value: 1.0, next: { value: 2.0 } };
const greet = name => `Hello ${name}`;
console.log(animal, box, greet(interface_.interface));
function __convert_1(v) {
    return { name: v.name };
}
export {};
