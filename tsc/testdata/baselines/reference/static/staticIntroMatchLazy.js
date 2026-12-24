//// [tests/cases/static/staticIntroMatchLazy.ts] ////

//// [staticIntroMatchLazy.ts]
// The playground's introduction shows this program.

type Text = string | (() => string);

const read = (text: Text): string => match(text,
    (compute: () => string) => compute(),
    ready => ready);

console.log(read("ready"));
console.log(read(() => "computed"));


//// [staticIntroMatchLazy.js]
// The playground's introduction shows this program.
const read = (text) => typeof text === "function" ? ((compute) => compute())(text) : (ready => ready)(text);
console.log(read("ready"));
console.log(read(() => "computed"));
export {};
