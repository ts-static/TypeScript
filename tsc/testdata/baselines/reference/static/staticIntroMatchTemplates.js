//// [tests/cases/static/staticIntroMatchTemplates.ts] ////

//// [staticIntroMatchTemplates.ts]
// The playground's introduction shows this program.

const width = (text: string) => match(text,
    (_: "auto") => "as wide as needed",
    (size: `${double}px`) => `${size} on the screen`,
    (share: `${bigint}%`) => `${share} of the page`,
    other => `no width: ${other}`);

console.log(width("auto"));
console.log(width("1.50px"));
console.log(width("80%"));
console.log(width("wide"));


//// [staticIntroMatchTemplates.js]
// The playground's introduction shows this program.
const width = (text) => text === "auto" ? ((_) => "as wide as needed")(text) : /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(text) ? ((size) => `${size} on the screen`)(text) : /^(?:[+-]?\d+)%$/.test(text) ? ((share) => `${share} of the page`)(text) : (other => `no width: ${other}`)(text);
console.log(width("auto"));
console.log(width("1.50px"));
console.log(width("80%"));
console.log(width("wide"));
export {};
