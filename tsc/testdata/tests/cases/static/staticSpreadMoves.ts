// An element after the spread of an optional one moves to its place if that one is missing, so it adds its type to all places
// that it can move to.
type A = [string?];
type B = [bigint?];

const both = (a: A, b: B) => [...a, ...b] as const;
const typed = (a: A, b: B): [...A, ...B] => [...a, ...b];
const wide: [(string | bigint)?, bigint?][] = [both([], [1]), typed(["a"], [1]), typed([], [])];
const first: string | bigint | undefined = both([], [1])[0];
console.log(wide, first);

// Required elements move too. The first place is never empty, but the second one can be.
const one = (a: A): [string | bigint, bigint?] => [...a, 1];
const [x, y] = one([]);
console.log(x, y, one(["a"]));
const array = (a: A): (string | bigint | undefined)[] => [...a, 1];
console.log(array([]));

// Rest elements
const rest = (a: A, b: bigint[]): [(string | bigint)?, ...bigint[]] => [...a, ...b];
const middle = (a: A, b: [bigint, ...boolean[]]): [string | bigint, (bigint | boolean)?, ...boolean[]] => [...a, ...b];
const atEnd = (a: A, b: bigint[]) => [...a, ...b, true] as const;
const last: [...(string | bigint)[], true] = atEnd([], [1]);
console.log(rest([], [1, 2]), rest(["a"], [1]), middle([], [1, true]), middle(["a"], [1]), last.length);

// Three spreads, and elements that can't move
const three = (a: [boolean, string?], b: B, c: A): [boolean, (string | bigint)?, (string | bigint)?, string?] => [...a, ...b, ...c];
const unmoved = (a: [string, bigint], b: A): [boolean, string, bigint, string?] => [true, ...a, ...b];
const alone = (a: [string?, bigint?]): [string?, bigint?] => [...a];
console.log(three([true], [], ["c"]), three([true, "a"], [1], ["c"]), unmoved(["a", 1], []), alone(["a"]));

// In generic code, the places depend on the type arguments.
type Values = (string | bigint | undefined)[];
type Join<X extends Values, Y extends Values> = [...X, ...Y];
const join = <X extends Values, Y extends Values>(x: X, y: Y): Join<X, Y> => [...x, ...y];
const joined: [(string | bigint)?, bigint?] = join<A, B>([], [1]);
const before = <T extends bigint[]>(a: A, t: T): [...A, ...T] => [...a, ...t];
const fixed: [string | bigint, bigint?] = before<[bigint]>([], [1]);
const open: [(string | bigint)?, ...bigint[]] = before([], [1, 2]);
const between = <T extends bigint[]>(a: A, t: T): string | bigint => ([...a, ...t, "end"] as const)[0];
console.log(joined, fixed, open, between([], []), between([], [1]), between(["a"], [1]));

// The moved elements are converted at their new places.
type Point = { x: bigint; y: bigint };
type Named = { x: bigint; name: string };
const points = (a: [Point?], b: [Named?]): [{ x: bigint }?, { x: bigint }?] => [...a, ...b];
const parts = (a: [Point?], b: [Named?]): [({ y: bigint } | { name: string })?, { name: string }?] => [...a, ...b];
console.log(points([], [{ x: 1, name: "a" }]), parts([], [{ x: 1, name: "a" }]), parts([{ x: 1, y: 2 }], [{ x: 3, name: "b" }]));
const doubles = (a: A): [string | double, double?] => [...a, 1];
console.log(doubles([]), doubles(["a"]));

// Parameters
const parameters = (...values: [...A, ...B]): string | bigint | undefined => values[0];
console.log(parameters(), parameters(1), parameters("a", 1));
