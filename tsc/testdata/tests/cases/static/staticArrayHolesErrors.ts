// A hole in an array literal means the same as `undefined`, which isn't left out of a tuple.
const optional: [string?, bigint?] = [, 1];
const written: [string?, bigint?] = [undefined, 1];
const last: [string?, string?] = ["a", ,];
const required: [string, bigint] = [, 1];
const elements: bigint[] = [1, , 2];
const result = (): string[] => [, "a"];
const inferred: bigint | string = [, 1][1];
class Pair {
    first: string;
    second: string;
    constructor(values: [string, string, string]) {
        [this.first, , this.second] = values;
    }
}
