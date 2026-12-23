//// [tests/cases/static/staticMatchHandlerErrors.ts] ////

//// [staticMatchHandlerErrors.ts]
// Errors in the value, the types and the results of the handlers.

const recursive = (v: string | double) => match(v, (s: string) => recursive(1.0), d => d);
// The variable itself isn't narrowed.
const notNarrowed = (v: string | double): string => match(v, (s: string) => v, d => "");
const wrongResult = (v: string | double): { a: double } => match(v, (s: string) => ({ a: 1.0 }), d => ({ b: d }));
const missingType = match(1.0, (a: Missing) => a, b => b);
const missingValue = match(missing, (s: string) => s, rest => rest);
const wrongUse = (v: string | double) => match(v, (s: string) => s.missing, d => d.missing);

export {};


//// [staticMatchHandlerErrors.js]
// Errors in the value, the types and the results of the handlers.
const recursive = (v) => typeof v === "string" ? ((s) => recursive(1.0))(v) : (d => d)(v);
// The variable itself isn't narrowed.
const notNarrowed = (v) => typeof v === "string" ? ((s) => v)(v) : (d => "")(v);
const wrongResult = (v) => typeof v === "string" ? ((s) => ({ a: 1.0 }))(v) : (d => ({ b: d }))(v);
const missingType = match(1.0, (a) => a, b => b);
const missingValue = match(missing, (s) => s, rest => rest);
const wrongUse = (v) => typeof v === "string" ? ((s) => s.missing)(v) : (d => d.missing)(v);
export {};
