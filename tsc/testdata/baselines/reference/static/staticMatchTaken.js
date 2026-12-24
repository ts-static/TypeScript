//// [tests/cases/static/staticMatchTaken.ts] ////

//// [staticMatchTaken.ts]
// A handler is unreachable if earlier handlers take every value that fits it, also where the type of the value can't say
// which values are taken.

const literal = (v: string) => match(v, (o: "a" | "b") => 1, (o: "a") => 2, rest => 3);
const property = (v: { x: string }) => match(v, (o: { x: "a" }) => 1, (o: { x: "a" }) => 2, rest => 3);
const twoProperties = (v: { x: string; y: string }) => match(v, (o: { x: "a"; y: string }) => 1, (o: { x: "a"; y: "b" }) => 2, rest => 3);
const generic = <T>(v: T) => match(v, (o: { x: "a"; y: string }) => 1, (o: { x: "a"; y: "b" }) => 2, rest => 3);

const double = (v: double) => match(v, (o: 1.5) => 1, (o: 1.5) => 2, rest => 3);
const bigint = (v: bigint) => match(v, (o: 1 | 2) => 1, (o: 2) => 2, rest => 3);
// Several handlers together.
const together = (v: string) => match(v, (o: "a") => 1, (o: "b") => 2, (o: "a" | "b") => 3, rest => 4);
const propertyTogether = (v: { x: string; y: string }) => match(v, (o: { x: "a" }) => 1, (o: { x: "b" }) => 2, (o: { x: "a" | "b"; y: "c" }) => 3, rest => 4);
const genericTogether = <T>(v: T) => match(v, (o: "a") => 1, (o: "b") => 2, (o: "a" | "b") => 3, rest => 4);
// The value is never a `double`, so this doesn't make the handler reachable.
const otherMember = (v: string) => match(v, (o: "a") => 1, (o: "a" | double) => 2, rest => 3);
const element = (v: string[]) => match(v, (o: ["a", ...string[]]) => 1, (o: ["a", "b"]) => 2, rest => 3);
const nested = (v: { o: { x: string }[] }) => match(v, (o: { o: { x: "a" }[] }) => 1, (o: { o: [{ x: "a" }] }) => 2, rest => 3);
type Json = string | double | boolean | null | Json[] | { [key: string]: Json };
const json = (v: Json) => match(v, (o: { port: double }) => 1, (o: { port: double; host: string }) => 2, rest => 3);
// Every handler that is unreachable gets an error.
const each = (v: string) => match(v, (o: "a") => 1, (o: "a") => 2, (o: "a") => 3, rest => 4);
const withFunction = (v: { x: string; f: () => string }) => match(v, (o: { x: "a"; f: () => string }) => 1, (o: { x: "a"; f: () => string }) => 2, rest => 3);

export {};


//// [staticMatchTaken.js]
// A handler is unreachable if earlier handlers take every value that fits it, also where the type of the value can't say
// which values are taken.
const literal = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const property = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const twoProperties = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const generic = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const double = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const bigint = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
// Several handlers together.
const together = (v) => match(v, (o) => 1n, (o) => 2n, (o) => 3n, rest => 4n);
const propertyTogether = (v) => match(v, (o) => 1n, (o) => 2n, (o) => 3n, rest => 4n);
const genericTogether = (v) => match(v, (o) => 1n, (o) => 2n, (o) => 3n, rest => 4n);
// The value is never a `double`, so this doesn't make the handler reachable.
const otherMember = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const element = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const nested = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const json = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
// Every handler that is unreachable gets an error.
const each = (v) => match(v, (o) => 1n, (o) => 2n, (o) => 3n, rest => 4n);
const withFunction = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
export {};
