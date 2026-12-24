//// [tests/cases/static/staticIntroMatchArray.ts] ////

//// [staticIntroMatchArray.ts]
// The playground's introduction shows this program.

const greet = (names: string[]): string => match(names,
    (_: []) => "Nobody is here.",
    ([name]: [string]) => `Hello, ${name}!`,
    ([one, two]: [string, string]) => `Hello, ${one} and ${two}!`,
    ([first, ...others]: [string, ...string[]]) =>
        `Hello, ${first} and ${others.length} others!`);

console.log(greet([]));
console.log(greet(["Ada"]));
console.log(greet(["Ada", "Bob"]));
console.log(greet(["Ada", "Bob", "Cleo"]));


//// [staticIntroMatchArray.js]
// The playground's introduction shows this program.
const greet = (names) => names.length <= 0 ? ((_) => "Nobody is here.")(names) : names.length <= 1 ? (([name]) => `Hello, ${name}!`)(names) : names.length <= 2 ? (([one, two]) => `Hello, ${one} and ${two}!`)(names) : (([first, ...others]) => `Hello, ${first} and ${BigInt(others.length)} others!`)(names);
console.log(greet([]));
console.log(greet(["Ada"]));
console.log(greet(["Ada", "Bob"]));
console.log(greet(["Ada", "Bob", "Cleo"]));
export {};
