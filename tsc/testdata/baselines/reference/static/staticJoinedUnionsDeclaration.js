//// [tests/cases/static/staticJoinedUnionsDeclaration.ts] ////

//// [staticJoinedUnionsDeclaration.ts]
// The return type that is inferred for a joined value can always be written down, also in a declaration file and as the result of a
// function type. A parameter and a variable can't have such a type.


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


//// [staticJoinedUnionsDeclaration.js]
// The return type that is inferred for a joined value can always be written down, also in a declaration file and as the result of a
// function type. A parameter and a variable can't have such a type.
export const choose = (first, animal, dog) => first ? animal : dog;
export function written(first, animal, dog) {
    return first ? animal : dog;
}
export const text = (b) => b ? "x" : {};
export const one = (b, count) => b ? "a" : count;
export const make = (dog) => () => dog;


//// [staticJoinedUnionsDeclaration.d.ts]
type Animal = {
    name: string;
};
type Dog = {
    name: string;
    breed: string;
};
export declare const choose: (first: boolean, animal: Animal, dog: Dog) => Animal | Dog;
export declare function written(first: boolean, animal: Animal, dog: Dog): Animal | Dog;
export declare const text: (b: boolean) => "x" | {};
export declare const one: (b: boolean, count: string) => string | "a";
type Make = () => Animal | Dog;
export declare const make: (dog: Dog) => Make;
export {};


//// [DtsFileErrors]


error TS18192: File 'staticJoinedUnionsDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticJoinedUnionsDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticJoinedUnionsDeclaration.d.ts (0 errors) ====
    type Animal = {
        name: string;
    };
    type Dog = {
        name: string;
        breed: string;
    };
    export declare const choose: (first: boolean, animal: Animal, dog: Dog) => Animal | Dog;
    export declare function written(first: boolean, animal: Animal, dog: Dog): Animal | Dog;
    export declare const text: (b: boolean) => "x" | {};
    export declare const one: (b: boolean, count: string) => string | "a";
    type Make = () => Animal | Dog;
    export declare const make: (dog: Dog) => Make;
    export {};
    