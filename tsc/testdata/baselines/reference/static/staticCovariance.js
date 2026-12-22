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
"use strict";
// Data that can't change is covariant.
const dogs = [{ name: "Rex", bark: "woof" }, { name: "Fido", bark: "arf" }];
const animals = dogs;
const nested = [{ group: dogs }];
const tuple = [dogs[0] ?? { name: "nobody", bark: "" }, dogs];
const kennel = { main: { name: "c", bark: "d" }, others: dogs, find: () => undefined };
const shelter = kennel;
for (const animal of animals) {
    console.log(animal.name);
}
console.log(nested[0]?.group[1]?.name, tuple[0].name, shelter.others[0]?.name);
