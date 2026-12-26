//// [tests/cases/static/staticPresentDeclaration.ts] ////

//// [staticPresentDeclaration.ts]
// The types of values after a comparison with `undefined` or `null` in declaration files


export const list = <T>(v: T | undefined) => v !== undefined ? [v] : [];
export const orElse = <T, U>(v: T | null, other: U) => v ?? other;
export const both = <T>(v: T) => v !== undefined && v !== null ? { v } : null;
export const matched = <T>(v: T) => match(v, (n: null) => null, (u: undefined) => null, rest => ({ v: rest }));
export const property = <T extends { a?: string }>(v: T, a: T["a"]) => a !== undefined ? a : v.a ?? "none";
export const byKey = <T, K extends keyof T>(v: T | undefined, k: K) => v?.[k];
export const fixed = (v: string | undefined) => v ?? "none";
export const called = list("a");
export const records = <T>(v: T & {}) => ({ ...v, y: 2.0 });


//// [staticPresentDeclaration.js]
// The types of values after a comparison with `undefined` or `null` in declaration files
export const list = (v) => v !== undefined ? [v] : [];
export const orElse = (v, other) => v ?? other;
export const both = (v) => v !== undefined && v !== null ? { v } : null;
export const matched = (v) => v === null ? ((n) => null)(v) : v === void 0 ? ((u) => null)(v) : (rest => ({ v: rest }))(v);
export const property = (v, a) => a !== undefined ? a : v.a ?? "none";
export const byKey = () => { };
export const fixed = (v) => v ?? "none";
export const called = list("a");
export const records = (v) => ({ ...v, y: 2.0 });


//// [staticPresentDeclaration.d.ts]
export declare const list: <T>(v: T | undefined) => Unmatched<T, undefined>[] | [];
export declare const orElse: <T, U>(v: T | null, other: U) => Unmatched<T, null | undefined> | U;
export declare const both: <T>(v: T) => {
    v: Unmatched<T, null | undefined>;
} | null;
export declare const matched: <T>(v: T) => {
    v: Unmatched<T, null | undefined>;
} | null;
export declare const property: <T extends {
    a?: string;
}>(v: T, a: T["a"]) => string | Unmatched<T["a"], undefined> | "none";
export declare const byKey: <T, K extends keyof T>(v: T | undefined, k: K) => Unmatched<T, null | undefined>[K] | undefined;
export declare const fixed: (v: string | undefined) => string | "none";
export declare const called: string[] | [];
export declare const records: <T>(v: T & {}) => Omit<T, "y"> & {
    y: double;
};


//// [DtsFileErrors]


error TS18192: File 'staticPresentDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticPresentDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticPresentDeclaration.d.ts (0 errors) ====
    export declare const list: <T>(v: T | undefined) => Unmatched<T, undefined>[] | [];
    export declare const orElse: <T, U>(v: T | null, other: U) => Unmatched<T, null | undefined> | U;
    export declare const both: <T>(v: T) => {
        v: Unmatched<T, null | undefined>;
    } | null;
    export declare const matched: <T>(v: T) => {
        v: Unmatched<T, null | undefined>;
    } | null;
    export declare const property: <T extends {
        a?: string;
    }>(v: T, a: T["a"]) => string | Unmatched<T["a"], undefined> | "none";
    export declare const byKey: <T, K extends keyof T>(v: T | undefined, k: K) => Unmatched<T, null | undefined>[K] | undefined;
    export declare const fixed: (v: string | undefined) => string | "none";
    export declare const called: string[] | [];
    export declare const records: <T>(v: T & {}) => Omit<T, "y"> & {
        y: double;
    };
    