// `Json` holds only what JSON can contain, and `JSON.parse` can fail.

const parsed: Json = JSON.parse("1");
const n: bigint = JSON.parse("1");
JSON.parse(1);
JSON.parse("1", (key: string, value: Json) => value);
JSON.stringify({});

const ofBigint = (v: bigint): Json => v;
const ofDouble = (v: double): Json => ({ v });
const ofUndefined: Json = [undefined];
const ofFunction: Json = { f: () => 1 };
const ofError: Json = new Error("a");

const j = (): Json => null;
match(j(), (d: double) => 1, rest => 2);
match(j(), (_: { port: bigint }) => 1, rest => 2);
match(j(), (_: null) => 1, (_: decimal) => 2);
