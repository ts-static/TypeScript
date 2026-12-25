// In generic code, every member of a handler's type rules out more values of T. There is no limit of ten.

type Letter = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l";

const inOneHandler = <T>(v: T) => match(v, (l: Letter) => "letter", (o: { x: string }) => o.x, rest => "rest");
console.log(inOneHandler("l"), inOneHandler({ x: "record" }), inOneHandler("m"), inOneHandler(null));

const inManyHandlers = <T>(v: T) =>
    match(
        v,
        (l: "a") => 1,
        (l: "b") => 2,
        (l: "c") => 3,
        (l: "d") => 4,
        (l: "e") => 5,
        (l: "f") => 6,
        (l: "g") => 7,
        (l: "h") => 8,
        (l: "i") => 9,
        (l: "j") => 10,
        (l: "k") => 11,
        (o: { x: string }) => 12,
        rest => 13,
    );
console.log(inManyHandlers("a"), inManyHandlers("k"), inManyHandlers({ x: "" }), inManyHandlers("l"));

// Found by model 7.
type Json = string | double | null | Json[] | { [key: string]: Json };
const dictionary = <T>(v: T) =>
    match(v, (a: bigint | { y: string } | boolean) => 1, (a: { z: "a" } | Json | true[]) => 2, (a: { [key: string]: {} }) => 3, rest => 4);
console.log(dictionary({ y: "" }), dictionary({ x: "" }), dictionary({ x: { x: true } }), dictionary({ x: true }));

// What is left is still a T, and what its constraint leaves.
const restIsT = <T>(v: T, other: T): T => match(v, (l: Letter) => other, rest => rest);
console.log(restIsT<string>("a", "other"), restIsT<string>("m", "other"));
const restOfConstraint = <T extends Letter | { x: string }>(v: T): string => match(v, (l: Letter) => l, rest => rest.x);
console.log(restOfConstraint("l"), restOfConstraint({ x: "record" }));

export {};
