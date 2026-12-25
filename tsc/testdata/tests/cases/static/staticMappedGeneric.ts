// Conversions to a mapped type over the keys of a type parameter that can be left out.
type Optional<T> = { [P in keyof T]?: T[P] };
type Numbers<T> = { [P in keyof T]?: bigint };

const empty = <T extends { a: string }>(): Optional<T> => ({});
console.log(empty<{ a: "x"; b: bigint }>());
const keys = <T, K extends keyof T>(): { [P in K]?: bigint } => ({});
console.log(keys<{ a: string }, "a">(), keys<string, "length">());
const names = <K extends string>(): { [P in K]?: bigint } => ({});
console.log(names<"a">(), names<string>());
const known = <T extends { a: string }>(v: { a?: bigint }): Numbers<T> => v;
console.log(known<{ a: string; b: string }>({ a: 1 }), known<{ a: string }>({}));
const itself = <T>(v: T): Optional<T> => v;
console.log(itself("text"), itself([1, 2]), itself({ a: "x" }));
