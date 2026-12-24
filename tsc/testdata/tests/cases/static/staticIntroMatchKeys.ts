// The playground's introduction shows this program.

type Key = "up" | "down" | "left" | "right" | "enter" | "space";

const act = (key: Key): string => match(key,
    (direction: "up" | "down" | "left" | "right") => `Move ${direction}`,
    (_: "enter" | "space") => "Select");

console.log(act("left"));
console.log(act("space"));
