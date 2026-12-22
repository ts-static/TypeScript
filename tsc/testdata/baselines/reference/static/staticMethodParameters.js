//// [tests/cases/static/staticMethodParameters.ts] ////

//// [staticMethodParameters.ts]
// Method parameters are compared contravariantly, like those of other functions.

interface Animal {
    name: string;
}

interface Dog extends Animal {
    bark: string;
}

interface MethodHandler<T> {
    handle(value: T): void;
}

interface PropertyHandler<T> {
    handle: (value: T) => void;
}

interface CallbackHandler<T> {
    handle(callback: (value: T) => void): void;
}

interface GenericHandler<T> {
    handle<U extends T>(value: U): void;
}

const dogGeneric: GenericHandler<Dog> = { handle: value => console.log(value.bark) };
const animalGeneric: GenericHandler<Animal> = { handle: value => console.log(value.name) };
const dogMethod: MethodHandler<Dog> = { handle(value) { console.log(value.bark); } };
const animalMethod: MethodHandler<Animal> = { handle(value) { console.log(value.name); } };
const dogProperty: PropertyHandler<Dog> = { handle: value => console.log(value.bark) };
const dogCallback: CallbackHandler<Dog> = { handle(callback) { callback({ name: "Rex", bark: "woof" }); } };
const animalCallback: CallbackHandler<Animal> = { handle(callback) { callback({ name: "cat" }); } };

const badMethod: MethodHandler<Animal> = dogMethod;
const badLiteral: MethodHandler<Animal> = { handle(value: Dog) { console.log(value.bark); } };
const badProperty: PropertyHandler<Animal> = dogProperty;
const badMixed: MethodHandler<Animal> = dogProperty;
const badCallback: CallbackHandler<Dog> = { handle(callback: (value: Animal) => void) { callback({ name: "x" }); } } satisfies CallbackHandler<Animal>;
const badGeneric: GenericHandler<Animal> = dogGeneric;
const badDogs: Dog[] = [{ name: "a" }] satisfies Animal[];

interface BadDogHandler extends MethodHandler<Animal> {
    handle(value: Dog): void;
}

// These directions are sound.
const goodMethod: MethodHandler<Dog> = animalMethod;
const goodCallback: CallbackHandler<Animal> = dogCallback;
const goodGeneric: GenericHandler<Dog> = animalGeneric;
const fewerParameters: MethodHandler<Animal> = { handle() {} };


//// [staticMethodParameters.js]
"use strict";
// Method parameters are compared contravariantly, like those of other functions.
const dogGeneric = { handle: value => console.log(value.bark) };
const animalGeneric = { handle: value => console.log(value.name) };
const dogMethod = { handle(value) { console.log(value.bark); } };
const animalMethod = { handle(value) { console.log(value.name); } };
const dogProperty = { handle: value => console.log(value.bark) };
const dogCallback = { handle(callback) { callback({ name: "Rex", bark: "woof" }); } };
const animalCallback = { handle(callback) { callback({ name: "cat" }); } };
const badMethod = dogMethod;
const badLiteral = { handle(value) { console.log(value.bark); } };
const badProperty = dogProperty;
const badMixed = dogProperty;
const badCallback = { handle(callback) { callback({ name: "x" }); } };
const badGeneric = dogGeneric;
const badDogs = [{ name: "a" }];
// These directions are sound.
const goodMethod = __convert_125ebafe_1(animalMethod);
const goodCallback = __convert_125ebafe_4(dogCallback);
const goodGeneric = animalGeneric;
const fewerParameters = { handle() { } };
function __convert_125ebafe_1(v) {
    return { handle: __convert_125ebafe_2(v.handle) };
}
function __convert_125ebafe_2(f) {
    return a1 => f(__convert_125ebafe_3(a1));
}
function __convert_125ebafe_3(v) {
    return { name: v.name };
}
function __convert_125ebafe_4(v) {
    return { handle: __convert_125ebafe_5(v.handle) };
}
function __convert_125ebafe_5(f) {
    return a1 => f(__convert_125ebafe_6(a1));
}
function __convert_125ebafe_6(f) {
    return a1 => f(__convert_125ebafe_3(a1));
}
