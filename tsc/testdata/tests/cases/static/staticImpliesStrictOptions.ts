// "static" turns on noUncheckedIndexedAccess, which "strict" does not. Optional elements of a tuple are exact. An optional property
// accepts `undefined`, and is left out.
const xs = ["a"];
const first: string = xs[0];

const element: [string?] = [undefined];
const optional: { readonly name?: string } = { name: undefined };

console.log(first, element, optional);
