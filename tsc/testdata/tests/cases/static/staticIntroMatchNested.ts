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
