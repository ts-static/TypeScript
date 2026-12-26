// The playground's introduction shows this program.

const grains = (field: bigint): bigint => 2 ** field;
const average = (a: double, b: double): double => (a + b) / 2;
const price: decimal = 0.1000000000000000000001;

console.log(grains(100));
console.log(average(1, 2));
console.log(price);
