// A handler can be unreachable for every T.

const again = <T>(v: T) => match(v, (s: string) => 1, (s: string) => 2, rest => 3);
const smaller = <T>(v: T) => match(v, (s: string) => 1, (a: "a") => 2, rest => 3);
const smallerRecord = <T>(v: T) => match(v, (o: { x: string }) => 1, (o: { x: "a"; y: string }) => 2, rest => 3);
const constraint = <T extends { x: 1 }>(v: T) => match(v, (s: string) => 1, rest => 2);
const covered = <T extends double | string>(v: T) => match(v, (s: string) => 1, (d: double) => 2, rest => 3);
const uncovered = <T extends double | string | null>(v: T) => match(v, (s: string) => 1, (d: double) => 2);
const uncoveredAny = <T>(v: T) => match(v, (s: string) => 1, (d: double) => 2);

// What is left isn't a string, and what is matched isn't a T.
const wrongRest = <T extends double | string>(v: T): string => match(v, (s: string) => s, rest => rest);
const wrongLiteral = <T>(v: T): T => match(v, (s: string) => "x", rest => rest);
const wrongUnmatched = <T>(v: T): Unmatched<T, null> => v;
const wrongResult: string = (<T>(v: T) => match(v, (n: null) => "none", rest => rest))<double | null>(null);

// Also after more than ten members.
type Letter = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l";
const wrongAfterMany = <T>(v: T): string => match(v, (l: Letter) => l, rest => rest);
const wrongConstraintAfterMany = <T extends string | double>(v: T): boolean => match(v, (l: Letter) => true, rest => rest);
const smallerAfterMany = <T>(v: T) => match(v, (l: Letter) => 1, (l: "l") => 2, rest => 3);

// Without the first member, the functions would need other labels, so it stays.
type Changed = { k: "a"; f: () => string } | { k: string; f: () => double } | { k: string; f: () => boolean };
const cut = <T>(v: T) => match(v, (o: { k: "a" }) => null, rest => rest);
const wrongLabels = (v: Changed): { k: string; f: () => double } | { k: string; f: () => boolean } | null => cut<Changed>(v);

// These need versions of the function, which is no error.
const parameter = <T>(v: string | T, w: T) => match(v, (t: T) => 1, rest => 2);
const inRecord = <T>(v: string | T, w: T) => match(v, (o: { x: T }) => 1, rest => 2);
const functions = <T>(v: T) => match(v, (f: () => string) => 1, rest => 2);
const functionInRecord = <T>(v: T) => match(v, (o: { f: () => string }) => 1, rest => 2);

// A `bigint` is no `double`, also if its type is a literal.
const literal = (v: 3 | string) => match(v, (d: double) => 1, rest => 2);
const literalInRecord = (v: { x: 3 }) => match(v, (o: { x: double }) => 1, rest => 2);

export {};
