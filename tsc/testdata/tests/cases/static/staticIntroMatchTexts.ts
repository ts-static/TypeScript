// The playground's introduction shows this program.

type Light = "red" | "green" | "yellow";

const next = (light: Light): Light => match(light,
    (_: "red") => "green",
    (_: "green") => "yellow",
    (_: "yellow") => "red");

console.log(next("red"));
console.log(next(next("red")));
