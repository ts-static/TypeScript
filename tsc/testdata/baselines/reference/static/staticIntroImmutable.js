//// [tests/cases/static/staticIntroImmutable.ts] ////

//// [staticIntroImmutable.ts]
// The playground's introduction shows this program.

type Cart = { owner: string; items: string[] };

const cart: Cart = { owner: "Ada", items: ["tea"] };
const fuller: Cart = { ...cart, items: [...cart.items, "milk"] };

console.log(cart);
console.log(fuller);


//// [staticIntroImmutable.js]
// The playground's introduction shows this program.
const cart = { owner: "Ada", items: ["tea"] };
const fuller = { ...cart, items: [...cart.items, "milk"] };
console.log(cart);
console.log(fuller);
export {};
