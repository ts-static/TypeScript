//// [tests/cases/static/staticEmptyListDeclaration.ts] ////

//// [staticEmptyListDeclaration.ts]
// Declaration files have the type `[]`.


export const empty = [];
export const nested = [[], []];
export const state = { items: [], n: 1 };
export const make = () => [];
export const pick = (use: boolean) => use ? [] : ["x"];
export const list: string[] = [];


//// [staticEmptyListDeclaration.js]
// Declaration files have the type `[]`.
export const empty = [];
export const nested = [[], []];
export const state = { items: [], n: 1n };
export const make = () => [];
export const pick = (use) => use ? [] : ["x"];
export const list = [];


//// [staticEmptyListDeclaration.d.ts]
export declare const empty: [];
export declare const nested: [][];
export declare const state: {
    items: [];
    n: bigint;
};
export declare const make: () => [];
export declare const pick: (use: boolean) => [] | string[];
export declare const list: string[];


//// [DtsFileErrors]


error TS18192: File 'staticEmptyListDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticEmptyListDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticEmptyListDeclaration.d.ts (0 errors) ====
    export declare const empty: [];
    export declare const nested: [][];
    export declare const state: {
        items: [];
        n: bigint;
    };
    export declare const make: () => [];
    export declare const pick: (use: boolean) => [] | string[];
    export declare const list: string[];
    