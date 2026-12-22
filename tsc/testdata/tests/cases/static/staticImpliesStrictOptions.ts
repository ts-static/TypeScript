// "static" turns on noUncheckedIndexedAccess and exactOptionalPropertyTypes, which "strict" does not.
const xs = ["a"];
const first: string = xs[0];

const optional: { readonly name?: string } = { name: undefined };

console.log(first, optional);
