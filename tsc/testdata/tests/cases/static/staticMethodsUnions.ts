// A function that is stored in a record isn't a method. It isn't bound, and keeps its label.

// @module: esnext

export {};

type Same = string | { toUpperCase: () => string; };
const readSame = (v: Same): () => string => v.toUpperCase;
const callSame = (v: Same): string => v.toUpperCase();
const destructureSame = ({ toUpperCase }: Same): string => toUpperCase();
const record = { toUpperCase: () => "record" };
console.log(readSame("abc")(), readSame(record)());
console.log(callSame("abc"), callSame(record));
console.log(destructureSame("abc"), destructureSame(record));

// The type of the result is a union of functions, which need labels.
type Other = string | { toUpperCase: () => bigint; };
const show = (f: (() => string) | (() => bigint)): string =>
    match(f, (f: () => string) => "string " + f(), (f: () => bigint) => "bigint " + `${f() + 1}`);
const readOther = (v: Other): string => show(v.toUpperCase);
const callOther = (v: Other): string | bigint => v.toUpperCase();
const destructureOther = ({ toUpperCase }: Other): string => show(toUpperCase);
const other = { toUpperCase: () => 3 };
console.log(readOther("abc"), readOther(other));
console.log(callOther("abc"), callOther(other));
console.log(destructureOther("abc"), destructureOther(other));

// The function in the record has a label of its own.
type Labelled = string | { toUpperCase: (() => bigint) | (() => string); };
const readLabelled = (v: Labelled): string => show(v.toUpperCase);
const destructureLabelled = ({ toUpperCase }: Labelled): string => show(toUpperCase);
console.log(readLabelled("abc"), readLabelled({ toUpperCase: () => 3 }), readLabelled({ toUpperCase: () => "x" }));
console.log(destructureLabelled("abc"), destructureLabelled({ toUpperCase: () => 3 }), destructureLabelled({ toUpperCase: () => "x" }));

// Each function gets only the properties that it declares.
type Taking = string | { toUpperCase: (p?: { x: bigint; }) => string; };
const callTaking = (v: Taking): string => v.toUpperCase();
console.log(callTaking("abc"), callTaking({ toUpperCase: p => p === undefined ? "none" : "some" }));
