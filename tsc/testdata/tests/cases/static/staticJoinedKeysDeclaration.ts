// The type of a known key next to a computed one is the same in the declaration file, also if it was written as `{}`.

// @module: esnext
// @declaration: true

type Note = { text: string };
const key = (name: "first" | "second"): string => name;
const note: Note = { text: "call back" };
const start = { first: {} };
export const notes = { ...start, [key("first")]: note };
export const first = notes.first;
export const get = () => ({ list: [{ first: {}, [key("first")]: note }] });
export const joined = (b: boolean) => ({ v: b ? {} : note });
