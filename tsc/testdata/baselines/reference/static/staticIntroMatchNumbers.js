//// [tests/cases/static/staticIntroMatchNumbers.ts] ////

//// [staticIntroMatchNumbers.ts]
// The playground's introduction shows this program.

const describe = (status: bigint): string => match(status,
    (_: 200) => "OK",
    (_: 404) => "Not found",
    other => `Status ${other}`);

console.log(describe(200));
console.log(describe(404));
console.log(describe(500));


//// [staticIntroMatchNumbers.js]
// The playground's introduction shows this program.
const describe = (status) => status === 200n ? ((_) => "OK")(status) : status === 404n ? ((_) => "Not found")(status) : (other => `Status ${other}`)(status);
console.log(describe(200n));
console.log(describe(404n));
console.log(describe(500n));
export {};
