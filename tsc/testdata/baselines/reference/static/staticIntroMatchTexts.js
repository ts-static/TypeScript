//// [tests/cases/static/staticIntroMatchTexts.ts] ////

//// [staticIntroMatchTexts.ts]
// The playground's introduction shows this program.

type Light = "red" | "green" | "yellow";

const next = (light: Light): Light => match(light,
    (_: "red") => "green",
    (_: "green") => "yellow",
    (_: "yellow") => "red");

console.log(next("red"));
console.log(next(next("red")));


//// [staticIntroMatchTexts.js]
// The playground's introduction shows this program.
const next = (light) => light === "red" ? ((_) => "green")(light) : light === "green" ? ((_) => "yellow")(light) : ((_) => "red")(light);
console.log(next("red"));
console.log(next(next("red")));
export {};
