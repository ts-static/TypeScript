//// [tests/cases/static/staticJoinedKeysDeclaration.ts] ////

//// [staticJoinedKeysDeclaration.ts]
// The type of a known key next to a computed one is the same in the declaration file, also if it was written as `{}`.


type Note = { text: string };
const key = (name: "first" | "second"): string => name;
const note: Note = { text: "call back" };
const start = { first: {} };
export const notes = { ...start, [key("first")]: note };
export const first = notes.first;
export const get = () => ({ list: [{ first: {}, [key("first")]: note }] });
export const joined = (b: boolean) => ({ v: b ? {} : note });


//// [staticJoinedKeysDeclaration.js]
// The type of a known key next to a computed one is the same in the declaration file, also if it was written as `{}`.
const key = (name) => name;
const note = { text: "call back" };
const start = { first: {} };
export const notes = { ...start, [key("first")]: note };
export const first = notes.first;
export const get = () => ({ list: [{ first: {}, [key("first")]: note }] });
export const joined = (b) => ({ v: b ? {} : note });


//// [staticJoinedKeysDeclaration.d.ts]
type Note = {
    text: string;
};
export declare const notes: {
    [x: string]: Note | {};
    first: Note | {};
};
export declare const first: Note | {};
export declare const get: () => {
    list: {
        [x: string]: {} | Note;
        first: {} | Note;
    }[];
};
export declare const joined: (b: boolean) => {
    v: {} | Note;
};
export {};


//// [DtsFileErrors]


error TS18192: File 'staticJoinedKeysDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticJoinedKeysDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticJoinedKeysDeclaration.d.ts (0 errors) ====
    type Note = {
        text: string;
    };
    export declare const notes: {
        [x: string]: Note | {};
        first: Note | {};
    };
    export declare const first: Note | {};
    export declare const get: () => {
        list: {
            [x: string]: {} | Note;
            first: {} | Note;
        }[];
    };
    export declare const joined: (b: boolean) => {
        v: {} | Note;
    };
    export {};
    