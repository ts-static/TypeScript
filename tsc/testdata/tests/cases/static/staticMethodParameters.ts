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
