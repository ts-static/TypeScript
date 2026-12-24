// Hard without variables: state that changes. Every function returns the next state along with its result.

// Random numbers: the generator is a value, so the same one always gives the same number.
interface Random {
    seed: bigint;
}
const roll = ({ seed }: Random): [bigint, Random] => {
    const next = (seed * 1103515245 + 12345) % 2147483648;
    return [next % 6 + 1, { seed: next }];
};
const rolls = (count: bigint, random: Random): [bigint[], Random] => {
    if (count === 0) return [[], random];
    const [first, afterFirst] = roll(random);
    const [others, afterAll] = rolls(count - 1, afterFirst);
    return [[first, ...others], afterAll];
};
const [dice] = rolls(8, { seed: 42 });
console.log(dice.map(n => `${n}`).join(" "));

// Results that are remembered: without them, this would take more than 10^20 calls.
type Known = { [n: string]: bigint; };
const fibonacci = (n: bigint, known: Known): [bigint, Known] => {
    if (n < 2) return [n, known];
    const result = known[`${n}`];
    if (result !== undefined) return [result, known];
    const [a, afterA] = fibonacci(n - 1, known);
    const [b, afterB] = fibonacci(n - 2, afterA);
    return [a + b, { ...afterB, [`${n}`]: a + b }];
};
console.log(fibonacci(100, {})[0]);

// An object that changes: each click returns the next object.
interface Counter {
    count: bigint;
    click: () => Counter;
}
const counter = (count: bigint): Counter => ({ count, click: () => counter(count + 1) });
console.log(counter(0).click().click().count);
