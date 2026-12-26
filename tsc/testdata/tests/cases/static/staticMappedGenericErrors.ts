// A mapped type over `keyof T` is `T` itself for a string and other primitive types, and an array for an array.
type Optional<T> = { [P in keyof T]?: T[P] };
type Numbers<T> = { [P in keyof T]?: bigint };
class C {
    constructor(readonly a: string) {}
}

const a1 = <T>(): Optional<T> => ({});
const a2 = <T extends string[]>(): Optional<T> => ({});
const a3 = <T extends C>(): Optional<T> => ({});
const a4 = <T extends { length: bigint } | string[]>(): Optional<T> => ({});
const a5 = <T extends { a: string } | string>(): Optional<T> => ({});
const a6 = <T>(v: {}): Optional<T> => v;

// The value has a property that the type may not declare
const b1 = <T>(v: { a?: bigint }): Numbers<T> => v;
const b2 = <T extends { b: string }>(v: { a?: bigint }): Numbers<T> => v;
const b3 = <K extends "a" | "b">(v: { a?: bigint }): { [P in K]?: bigint } => v;
