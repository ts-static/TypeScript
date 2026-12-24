//// [tests/cases/static/staticIntroBlocks.ts] ////

//// [staticIntroBlocks.ts]
// The playground's introduction shows this program.

type Point = { x: double; y: double };      // an object
type Route = Point[];                       // an array of any length
type Leg = [Point, Point];                  // an array of exactly two points
type Describe = (point: Point) => string;   // a function
type Speed = "slow" | "fast" | double;      // one of several types

const home: Point = { x: 0.0, y: 0.0 };
const route: Route = [home, { x: 3.0, y: 4.0 }, { x: 3.0, y: 0.5 }];
const leg: Leg = [home, { x: 3.0, y: 4.0 }];
const describe: Describe = ({ x, y }) => `${x}/${y}`;
const speeds: Speed[] = ["slow", 4.5];

console.log(route.map(describe));
console.log(leg.map(describe));
console.log(speeds);


//// [staticIntroBlocks.js]
// The playground's introduction shows this program.
const home = { x: 0.0, y: 0.0 };
const route = [home, { x: 3.0, y: 4.0 }, { x: 3.0, y: 0.5 }];
const leg = [home, { x: 3.0, y: 4.0 }];
const describe = ({ x, y }) => `${x}/${y}`;
const speeds = ["slow", 4.5];
console.log(route.map(describe));
console.log(leg.map(describe));
console.log(speeds);
export {};
