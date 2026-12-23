// `JSON.parse` returns every number as an exact `decimal`, and an `Error` only for invalid JSON.

const show = (text: string) => console.log(JSON.parse(text));

// Data that looks like an error isn't one.
const describe = (v: Json | Error) => match(v, (e: Error) => "error", (j: Json) => "json");
console.log(describe(JSON.parse(`{"kind":"error"}`)), describe(JSON.parse(`{"message":"x"}`)), describe(JSON.parse("{")), describe(JSON.parse("")));
show(`{"kind":"error"}`);
show(`{"message":"x"}`);

// Every digit is kept.
show("[1e999, 9007199254740993, 0.10000000000000000001, -0.10000000000000000001]");
show("[1, 1.0, 10e-1, 100E-2, 0.01e2]");
show("[0, -0, 0.0, 0e999, -0E-5]");
show("[1e20, 1e21, 123456789012345678901, 1234567890123456789012, 12e20, 1.5e300, 0.000001, 0.0000001, 0.00000123, -1.25e-7]");
show("[1e999999999, 1e-999999999, 1.5e99999999999999999999999999, 100e99999999999999999999999998]");

// Every member can be reached.
const kind = (j: Json): string => match(j,
    (_: null) => "null", (b: boolean) => b ? "true" : "false", (d: decimal) => "decimal", (s: string) => "string " + s,
    (list: Json[]) => match(list, ([first]: [Json, ...Json[]]) => "array of " + kind(first), rest => "empty array"),
    (o: { [key: string]: Json }) => "object");
const kindOf = (text: string) => match(JSON.parse(text), (e: Error) => "error", (j: Json) => kind(j));
console.log(kindOf("null"), kindOf("true"), kindOf("false"), kindOf("1"), kindOf(`"a"`), kindOf("[]"), kindOf("[1.5]"), kindOf("[[null]]"), kindOf("{}"), kindOf(`{"digits":"1","exponent":0}`));

// Decoding.
type Server = { host: string; port: decimal; tags?: string[] };
const decode = (text: string): Server | Error => match(JSON.parse(text),
    (e: Error) => e,
    (s: Server) => s,
    _ => new Error("not a server"));
console.log(decode(`{"host":"a","port":8080}`), decode(`{"host":"a","port":1,"tags":["x"]}`), decode(`{"host":"a","port":"1"}`), decode("[1]"));

// Literals become `Json`.
const config: Json = { port: 8080, rate: 1.5, precise: 0.10000000000000000001, list: [1, -2, [3]], nested: { none: null, yes: true, text: "a" } };
console.log(config);
const known = { port: 8080, list: [1, "a"] } as const;
const fromKnown: Json = known;
console.log(fromKnown, kind(1), kind([2]));

// Unusual text.
show(`{"__proto__":1,"constructor":2,"a":3,"a":4}`);
show(` [ "\\u0041" , 1 ] `);
console.log(JSON.parse("01"), JSON.parse("NaN"), JSON.parse("[1,]"));

// The object is a value, and a program can use its name.
const other = { JSON };
const { parse } = JSON;
console.log(other.JSON.parse("1"), parse("2"));
const shadowed = (JSON: { parse: (text: string) => string }) => JSON.parse("text");
console.log(shadowed({ parse: text => text + "!" }));
