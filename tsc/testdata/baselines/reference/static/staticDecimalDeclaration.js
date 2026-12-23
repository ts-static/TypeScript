//// [tests/cases/static/staticDecimalDeclaration.ts] ////

//// [staticDecimalDeclaration.ts]
// Literal types keep the digits that a `double` rounds.
export const precise = 0.10000000000000000001;
export const huge = -1e999;
export const tiny = 1e-999;
export const power = 1152921504606846976.0;
export const usual = 1.50;
export const record = { precise: 0.10000000000000000001, usual: 1.5 } as const;
export type Union = 0.1 | 0.2 | 1e-999 | -0.20000000000000000001;
console.log(precise, huge, tiny, power, usual, record);


//// [staticDecimalDeclaration.js]
// Literal types keep the digits that a `double` rounds.
export const precise = 0.10000000000000000001;
export const huge = -1e999;
export const tiny = 1e-999;
export const power = 1152921504606846976.0;
export const usual = 1.50;
export const record = { precise: 0.10000000000000000001, usual: 1.5 };
console.log(precise, huge, tiny, power, usual, record);


//// [staticDecimalDeclaration.d.ts]
export declare const precise = 0.10000000000000000001;
export declare const huge = -1e+999;
export declare const tiny = 1e-999;
export declare const power = 1152921504606846976.0;
export declare const usual = 1.5;
export declare const record: {
    readonly precise: 0.10000000000000000001;
    readonly usual: 1.5;
};
export type Union = 0.1 | 0.2 | 1e-999 | -0.20000000000000000001;


//// [DtsFileErrors]


error TS18192: File 'staticDecimalDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
  The file is in the program because:
    Root file specified for compilation


!!! error TS18192: File 'staticDecimalDeclaration.d.ts' cannot be used when option 'static' is enabled. The project can contain only its own TypeScript source files.
!!! error TS18192:   The file is in the program because:
!!! error TS18192:     Root file specified for compilation
==== staticDecimalDeclaration.d.ts (0 errors) ====
    export declare const precise = 0.10000000000000000001;
    export declare const huge = -1e+999;
    export declare const tiny = 1e-999;
    export declare const power = 1152921504606846976.0;
    export declare const usual = 1.5;
    export declare const record: {
        readonly precise: 0.10000000000000000001;
        readonly usual: 1.5;
    };
    export type Union = 0.1 | 0.2 | 1e-999 | -0.20000000000000000001;
    