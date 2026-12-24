// The playground's introduction shows this program.

type Person = { name: string; age: double };
type Ship = { name: string; age: double };

const celebrate = (person: Person): string =>
    `${person.name} turns ${person.age + 1.0}`;

const ship: Ship = { name: "Aurora", age: 99.0 };
console.log(celebrate(ship));
console.log(celebrate({ name: "Ada", age: 35.0 }));
