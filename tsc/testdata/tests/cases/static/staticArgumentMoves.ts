// An argument after the spread of an array, or of a tuple with optional elements, can reach an earlier parameter.
const label = (first?: string, second?: string): string => `${first ?? "-"} ${second ?? "-"}`;
const none: [string?] = [];
const ann: [string?] = ["Ann"];
const strings: string[] = ["a", "b", "c"];
console.log(label(...none, "c"), label(...ann, "c"), label(...none, ...ann), label(...ann, ...none));
console.log(label(...strings, "z"), label("x", ...strings), label(...strings));

// A spread at the end
console.log(label(...ann), label(...none), label("x", ...ann));
const pair: [string, string?] = ["a"];
console.log(label(...pair));

// A single element keeps the others in their places.
const greet = (name?: string, age?: bigint): string => `${name ?? "nobody"} ${age ?? "?"}`;
console.log(greet(none[0], 1), greet(ann[0], 1));

// Rest parameters
const mixed = (first?: string | bigint, ...rest: bigint[]): void => console.log(first, rest);
mixed(...none, 1, 2);
mixed(...ann, 1, 2);
mixed(...none, ...[1, 2]);
const all = <T extends (string | bigint | undefined)[]>(...values: T): T => values;
const ages: [bigint?] = [1];
const t1: [(string | bigint)?, bigint?] = all(...none, ...ages);
const t2: [string, string | bigint, bigint?] = all("a", ...none, 1);
const t3: [string?] = all(...none);
const t4: [...string[], bigint] = all(...strings, 1);
const t5: [string?, ...string[]] = all(...ann, ...strings);
console.log(t1, t2, t3, t3.length, t4.length, t5);
const later = <T extends (string | bigint | undefined)[]>(first?: string | bigint, ...rest: T): T => rest;
const t6: [string | bigint, string?] = later(...none, 1, "x");
console.log(t6);
const last = (...values: [...string[], bigint]): bigint | string | undefined => values[values.length - 1];
console.log(last(...strings, 1), last(1));
const optional = (...texts: string[]): bigint => texts.length;
console.log(optional(...none), optional(...none, ...ann));

// The argument has to be converted in the same way for each parameter.
type Point = { x: bigint; y: bigint };
const p: Point = { x: 1, y: 2 };
const noPoints: [Point?] = [];
const points: Point[] = [p, p, p];
const onlyX = (a?: { x: bigint }, b?: { x: bigint }): void => console.log(a, b);
onlyX(...noPoints, p);
onlyX(p, ...noPoints);
onlyX(...noPoints, ...points);
const both = (a?: { x: bigint }, b?: { y: bigint }): void => console.log(a, b);
both(...points); // Each element has a known place.
const doubles = (a?: double, ...rest: double[]): void => console.log(a, rest);
const noDoubles: [double?] = [];
doubles(...noDoubles, 1, 2);
const calls = (a?: (x: bigint) => bigint, b?: (x: bigint) => bigint): void => console.log(a?.(1), b?.(1));
const noCalls: [((x: bigint) => bigint)?] = [];
calls(...noCalls, x => x + 5);

// Constructors
class Names {
    first: string | undefined;
    second: string | undefined;
    constructor(first?: string, second?: string) {
        this.first = first;
        this.second = second;
    }
}
const names = new Names(...none, "b");
console.log(names.first, names.second);

// Generic code
const g1 = <X extends [string?]>(x: X): string => label(...x, "g");
console.log(g1<[]>([]), g1<[string]>(["q"]));
const g2 = <X extends Point[]>(x: X): void => {
    onlyX(...x);
    onlyX(...noPoints, ...x);
};
g2([p]);
g2<[Point, Point]>([p, p]);
const g3 = <T extends { x: bigint }>(a: [T?], t: T): void => onlyX(...a, t);
g3<Point>([], p);
g3<Point>([p], p);
const g4 = <X extends [Point], Y extends Point[]>(x: X, y: Y): void => both(...x, ...y);
g4([p], [p]);
const g5 = <X extends (string | bigint | undefined)[]>(x: X): [...X, string] => all(...x, "end");
console.log(g5<[]>([]), g5<[bigint?]>([]), g5<[bigint?]>([1]));

// Functions that need a label
type F = () => string;
type G = () => bigint;
const f: F = () => "text";
const g: G = () => 1;
const show = (v: F | G | undefined): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (u: undefined) => "none");
const functions = (a?: F | G, b?: F | G): void => console.log(show(a), show(b));
const noF: [F?] = [];
functions(...noF, g);
functions(...([f] satisfies [F?]), g);
const fs: F[] = [f];
functions(...fs, g);

console.log(...none, 1, ...strings);
