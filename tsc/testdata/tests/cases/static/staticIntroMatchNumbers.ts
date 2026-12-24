// The playground's introduction shows this program.

const describe = (status: bigint): string => match(status,
    (_: 200) => "OK",
    (_: 404) => "Not found",
    other => `Status ${other}`);

console.log(describe(200));
console.log(describe(404));
console.log(describe(500));
