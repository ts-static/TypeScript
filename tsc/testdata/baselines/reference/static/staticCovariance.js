//// [tests/cases/static/staticCovariance.ts] ////

//// [staticCovariance.ts]
// Data that can't change is covariant.

interface Animal {
    name: string;
}

interface Dog extends Animal {
    bark: string;
}

interface Kennel<T> {
    main: T;
    others: T[];
    find: (name: string) => T | undefined;
}

const dogs: Dog[] = [{ name: "Rex", bark: "woof" }, { name: "Fido", bark: "arf" }];
const animals: Animal[] = dogs;
const nested: { group: Animal[] }[] = [{ group: dogs }];
const tuple: [Animal, Animal[]] = [dogs[0] ?? { name: "nobody", bark: "" }, dogs];

const kennel: Kennel<Dog> = { main: { name: "c", bark: "d" }, others: dogs, find: () => undefined };
const shelter: Kennel<Animal> = kennel;

for (const animal of animals) {
    console.log(animal.name);
}
console.log(nested[0]?.group[1]?.name, tuple[0].name, shelter.others[0]?.name);



//// [staticCovariance.js]
// Data that can't change is covariant.
const dogs = [{ name: "Rex", bark: "woof" }, { name: "Fido", bark: "arf" }];
const animals = __convert_1(dogs);
const nested = __convert_3([{ group: dogs }]);
const tuple = __convert_5([dogs[0] ?? { name: "nobody", bark: "" }, dogs]);
const kennel = { main: { name: "c", bark: "d" }, others: dogs, find: () => undefined };
const shelter = __convert_6(kennel);
for (const animal of animals) {
    console.log(animal.name);
}
console.log(nested[0]?.group[1]?.name, tuple[0].name, shelter.others[0]?.name);
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return { name: v.name };
}
function __convert_3(v) {
    return v.map(__convert_4);
}
function __convert_4(v) {
    return { group: __convert_1(v.group) };
}
function __convert_5(v) {
    return v.map((e, i) => i === 0 ? __convert_2(e) : i === 1 ? __convert_1(e) : e);
}
function __convert_6(v) {
    return { main: __convert_2(v.main), others: __convert_1(v.others), find: __convert_7(v.find) };
}
function __convert_7(f) {
    return a1 => __convert_8(f(a1));
}
function __convert_8(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
export {};
