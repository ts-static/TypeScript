//// [tests/cases/static/staticHoles.ts] ////

//// [staticHoles.ts]
// Programs that TypeScript accepts although a type becomes false. Other tests cover the holes that are not here.

interface Animal { name: string; }
interface Dog { name: string; bark: string; }

// Writing through a wider type
const dogs: Dog[] = [{ name: "Rex", bark: "woof" }];
const animals: Animal[] = dogs;
animals.push({ name: "Tom" });
animals[0] = { name: "Tom" };

const box: { value: double } = { value: 1.0 };
const wider: { value: double | string } = box;
wider.value = "s";

const fixed: { readonly value: double } = box;
const writable: { value: double } = fixed;
writable.value = 2.0;

const pair: [double, double] = [1.0, 2.0];
const elements: (double | string)[] = pair;
elements[0] = "s";

// A function call that invalidates narrowing
const state: { value: string | undefined } = { value: "s" };
const clear = () => { state.value = undefined; };
const length = (): bigint => {
    if (state.value === undefined) return 0;
    clear();
    return state.value.length;
};

let variable: string | undefined = "s";
const clearVariable = () => { variable = undefined; };
const variableLength = (): bigint => {
    if (variable === undefined) return 0;
    clearVariable();
    return variable.length;
};
console.log(length(), variableLength());

export {};


//// [staticHoles.js]
// Programs that TypeScript accepts although a type becomes false. Other tests cover the holes that are not here.
// Writing through a wider type
const dogs = [{ name: "Rex", bark: "woof" }];
const animals = __convert_1(dogs);
animals.push({ name: "Tom" });
animals[0] = { name: "Tom" };
const box = { value: 1.0 };
const wider = box;
wider.value = "s";
const fixed = box;
const writable = fixed;
writable.value = 2.0;
const pair = [1.0, 2.0];
const elements = pair;
elements[0] = "s";
// A function call that invalidates narrowing
const state = { value: "s" };
const clear = () => { state.value = undefined; };
const length = () => {
    if (state.value === undefined)
        return 0n;
    clear();
    return BigInt(state.value.length);
};
let variable = "s";
const clearVariable = () => { variable = undefined; };
const variableLength = () => {
    if (variable === undefined)
        return 0n;
    clearVariable();
    return BigInt(variable.length);
};
console.log(length(), variableLength());
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return { name: v.name };
}
export {};
