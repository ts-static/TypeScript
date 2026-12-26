// Declaration files have the type `[]`.

// @declaration: true
// @module: esnext

export const empty = [];
export const nested = [[], []];
export const state = { items: [], n: 1 };
export const make = () => [];
export const pick = (use: boolean) => use ? [] : ["x"];
export const list: string[] = [];
