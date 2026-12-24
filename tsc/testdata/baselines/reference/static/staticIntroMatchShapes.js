//// [tests/cases/static/staticIntroMatchShapes.ts] ////

//// [staticIntroMatchShapes.ts]
// The playground's introduction shows this program.

type Shape =
    | { kind: "circle"; radius: double }
    | { kind: "square"; side: double };

const area = (shape: Shape): double => match(shape,
    ({ radius }) => 3.14 * radius * radius,
    ({ side }) => side * side);

console.log(area({ kind: "circle", radius: 2.0 }));
console.log(area({ kind: "square", side: 3.0 }));


//// [staticIntroMatchShapes.js]
// The playground's introduction shows this program.
const area = (shape) => shape.kind === "circle" ? (({ radius }) => 3.14 * radius * radius)(shape) : (({ side }) => side * side)(shape);
console.log(area({ kind: "circle", radius: 2.0 }));
console.log(area({ kind: "square", side: 3.0 }));
export {};
