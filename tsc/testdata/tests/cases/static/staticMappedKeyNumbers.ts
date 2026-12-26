// A number that converts to `{ [P in K | "a"]: double }["a"]` becomes a `double`, as for `double` itself. With the key `K`, only a value
// that already has the type converts, see staticMappedNeverKeysErrors.

// @module: esnext

export {};

type Record<K extends string, V> = { [P in K]: V };
type Name = "a" | "b";

const result = <K extends Name>(key: K): Record<K | "a", double>["a"] => 0;
const parameter = <K extends Name>(key: K, n: 5): Record<K | "a", double>["a"] => n;
const inRecord = <K extends Name>(key: K): { value: Record<K | "a", double>["a"] } => ({ value: 0 });
const inValue = <K extends Name>(key: K): Record<K | "a", { value: double }>["a"] => ({ value: 0 });
const orText = <K extends Name>(key: K): Record<K | "a", double>["a"] | string => 0;
const inTuple = <K extends Name>(key: K): [Record<K | "a", double>["a"]] => [0];
const argument = <K extends Name>(key: K, f: (value: Record<K | "a", double>["a"]) => string): string => f(0);
const exact = <K extends Name>(key: K): Record<K | "a", decimal>["a"] => 0.10000000000000000001;
const exactList = <K extends Name>(key: K): Record<K | "a", decimal>["a"][] => [1, 2.5];
const whole = <K extends Name>(key: K): Record<K | "a", bigint>["a"] => 7;
const compared = <K extends Name>(key: K, values: Record<K, double>): boolean => values[key] === 1;

console.log(result("a") + 0.5, parameter("a", 5) + 0.5, inRecord("a").value + 0.5, inValue("a").value + 0.5);
console.log(match(orText("a"), (n: double) => n + 0.5, (s: string) => s), inTuple("a")[0] + 0.5, argument("a", value => `${value + 0.5}`));
console.log(exact("a"), exactList("a"), whole("a") + 1, compared("a", { a: 1 }));
