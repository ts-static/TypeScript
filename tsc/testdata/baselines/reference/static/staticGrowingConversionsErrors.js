//// [tests/cases/static/staticGrowingConversionsErrors.ts] ////

//// [staticGrowingConversionsErrors.ts]
// Conversions between types that contain ever larger versions of themselves, where every level needs other code. See
// staticGrowingConversions.ts for those that compile.

type Nested<T> = { v: T; n?: Nested<T[]> };

// The first level drops `q` from a record, the second one from each record in an array, and so on.
const drop = (x: Nested<{ p: string; q: string }>): Nested<{ p: string }> => x;
const double = (x: Nested<3>): Nested<double> => x;
const dropAll = (x: Nested<{ p: string }>): Nested<{}> => x;

// Recursion through the type argument
type Friends<T> = { list: T[]; n?: Friends<T[]> };
type User = { name: string; mail: string; friends: Friends<User> };
type Public = { name: string; friends: Friends<Public> };
const publish = (x: User): Public => x;

// On the first level, `{ p: string }` takes the value and drops `q`. On the others, the second member takes it.
type Either<T> = { v: { p: string } | T; n?: Either<T[]> };
const either = (x: Nested<{ p: string; q: string; r: string }>): Either<{ q: string }> => x;

// Functions need labels.
type One<T> = { f: (x: T) => string; n?: One<T[]> };
type Two<T> = { f: ((x: T) => string) | ((x: boolean) => string); n?: Two<T[]> };
const label = (x: One<string>): Two<string> => x;

// In generic code, too
const dropGeneric = <T>(x: Nested<{ p: T; q: T }>): Nested<{ p: T }> => x;

export {};


//// [staticGrowingConversionsErrors.js]
// Conversions between types that contain ever larger versions of themselves, where every level needs other code. See
// staticGrowingConversions.ts for those that compile.
// The first level drops `q` from a record, the second one from each record in an array, and so on.
const drop = (x) => x;
const double = (x) => x;
const dropAll = (x) => x;
const publish = (x) => x;
const either = (x) => x;
const label = (x) => x;
// In generic code, too
const dropGeneric = (x) => x;
export {};
