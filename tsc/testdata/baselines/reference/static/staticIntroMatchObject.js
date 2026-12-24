//// [tests/cases/static/staticIntroMatchObject.ts] ////

//// [staticIntroMatchObject.ts]
// The playground's introduction shows this program.

type Point = { x: double; y: double };

const locate = (point: Point): string => match(point,
    (_: { x: 0.0; y: 0.0 }) => "the origin",
    ({ y }: { x: 0.0; y: double }) => `on the y axis, at ${y}`,
    ({ x }: { x: double; y: 0.0 }) => `on the x axis, at ${x}`,
    ({ x, y }) => `at ${x} and ${y}`);

console.log(locate({ x: 0.0, y: 0.0 }));
console.log(locate({ x: 0.0, y: 1.5 }));
console.log(locate({ x: 2.5, y: 1.5 }));


//// [staticIntroMatchObject.js]
// The playground's introduction shows this program.
const locate = (point) => point.x === 0 && point.y === 0 ? ((_) => "the origin")(point) : point.x === 0 ? (({ y }) => `on the y axis, at ${y}`)(point) : point.y === 0 ? (({ x }) => `on the x axis, at ${x}`)(point) : (({ x, y }) => `at ${x} and ${y}`)(point);
console.log(locate({ x: 0.0, y: 0.0 }));
console.log(locate({ x: 0.0, y: 1.5 }));
console.log(locate({ x: 2.5, y: 1.5 }));
export {};
