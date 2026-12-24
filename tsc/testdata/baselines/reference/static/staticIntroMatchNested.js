//// [tests/cases/static/staticIntroMatchNested.ts] ////

//// [staticIntroMatchNested.ts]
// The playground's introduction shows this program.

type Order = {
    total: double;
    address: { country: string; city: string };
};

const shipping = (order: Order): string => match(order,
    ({ address }: { address: { country: "AT"; city: string } }) =>
        `by bike to ${address.city}`,
    ({ address }) => `by plane to ${address.country}`);

console.log(shipping({ total: 20.5, address: { country: "AT", city: "Graz" } }));
console.log(shipping({ total: 99.5, address: { country: "JP", city: "Osaka" } }));


//// [staticIntroMatchNested.js]
// The playground's introduction shows this program.
const shipping = (order) => order.address.country === "AT" ? (({ address }) => `by bike to ${address.city}`)(__convert_1(order)) : (({ address }) => `by plane to ${address.country}`)(order);
console.log(shipping({ total: 20.5, address: { country: "AT", city: "Graz" } }));
console.log(shipping({ total: 99.5, address: { country: "JP", city: "Osaka" } }));
function __convert_1(v) {
    return { address: v.address };
}
export {};
