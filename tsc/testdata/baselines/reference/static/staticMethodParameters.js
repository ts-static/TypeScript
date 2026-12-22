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

declare const dogGeneric: GenericHandler<Dog>;
declare const animalGeneric: GenericHandler<Animal>;
declare const dogMethod: MethodHandler<Dog>;
declare const animalMethod: MethodHandler<Animal>;
declare const dogProperty: PropertyHandler<Dog>;
declare const dogCallback: CallbackHandler<Dog>;
declare const animalCallback: CallbackHandler<Animal>;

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
const badMethod = dogMethod;
const badLiteral = { handle(value) { console.log(value.bark); } };
const badProperty = dogProperty;
const badMixed = dogProperty;
const badCallback = { handle(callback) { callback({ name: "x" }); } };
const badGeneric = dogGeneric;
const badDogs = [{ name: "a" }];
// These directions are sound.
const goodMethod = __convert_d7026792_1(animalMethod);
const goodCallback = __convert_d7026792_4(dogCallback);
const goodGeneric = animalGeneric;
const fewerParameters = { handle() { } };
function __convert_d7026792_1(v) {
    return { handle: __convert_d7026792_2(v.handle) };
}
function __convert_d7026792_2(f) {
    return a1 => f(__convert_d7026792_3(a1));
}
function __convert_d7026792_3(v) {
    return { name: v.name };
}
function __convert_d7026792_4(v) {
    return { handle: __convert_d7026792_5(v.handle) };
}
function __convert_d7026792_5(f) {
    return a1 => f(__convert_d7026792_6(a1));
}
function __convert_d7026792_6(f) {
    return a1 => f(__convert_d7026792_3(a1));
}
