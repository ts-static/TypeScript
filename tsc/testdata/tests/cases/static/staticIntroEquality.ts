// The playground's introduction shows this program.

type Point = { x: double; y: double };
type Line = { from: Point; to: Point; label?: string };

const start: Point = { x: 0.0, y: 0.0 };
const line: Line = { from: start, to: { x: 3.0, y: 4.0 } };

console.log(line.from === { x: 0, y: 0 });
console.log(line === { from: start, to: { x: 3, y: 4 } });
console.log([line.from, line.to] === [line.to, line.from]);
