// @declaration: true

// Literal types keep the digits that a `double` rounds.
export const precise = 0.10000000000000000001;
export const huge = -1e999;
export const tiny = 1e-999;
export const power = 1152921504606846976.0;
export const usual = 1.50;
export const record = { precise: 0.10000000000000000001, usual: 1.5 } as const;
export type Union = 0.1 | 0.2 | 1e-999 | -0.20000000000000000001;
console.log(precise, huge, tiny, power, usual, record);
