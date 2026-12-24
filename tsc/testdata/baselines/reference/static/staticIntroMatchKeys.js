//// [tests/cases/static/staticIntroMatchKeys.ts] ////

//// [staticIntroMatchKeys.ts]
// The playground's introduction shows this program.

type Key = "up" | "down" | "left" | "right" | "enter" | "space";

const act = (key: Key): string => match(key,
    (direction: "up" | "down" | "left" | "right") => `Move ${direction}`,
    (_: "enter" | "space") => "Select");

console.log(act("left"));
console.log(act("space"));


//// [staticIntroMatchKeys.js]
// The playground's introduction shows this program.
const act = (key) => key === "up" || key === "down" || key === "left" || key === "right" ? ((direction) => `Move ${direction}`)(key) : ((_) => "Select")(key);
console.log(act("left"));
console.log(act("space"));
export {};
