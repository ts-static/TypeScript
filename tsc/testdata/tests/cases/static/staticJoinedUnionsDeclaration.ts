// The return type that is inferred for a joined value can always be written down, also in a declaration file and as the result of a
// function type. A parameter and a variable can't have such a type.

// @module: esnext
// @declaration: true

type Animal = { name: string };
type Dog = { name: string; breed: string };
export const choose = (first: boolean, animal: Animal, dog: Dog) => first ? animal : dog;
export function written(first: boolean, animal: Animal, dog: Dog): Animal | Dog {
    return first ? animal : dog;
}
export const text = (b: boolean) => b ? "x" : {};
export const one = (b: boolean, count: string) => b ? "a" : count;
type Make = () => Animal | Dog;
export const make = (dog: Dog): Make => () => dog;
