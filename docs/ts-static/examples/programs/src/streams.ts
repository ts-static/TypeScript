// Hard without laziness in the language: endless lists. The rest of a list is a function, which is called only when needed.

interface Stream<T> {
    first: T;
    rest: () => Stream<T>;
}

const from = (n: bigint): Stream<bigint> => ({ first: n, rest: () => from(n + 1) });
const take = <T>(stream: Stream<T>, count: bigint): T[] => count === 0 ? [] : [stream.first, ...take(stream.rest(), count - 1)];
const filter = <T>(stream: Stream<T>, test: (value: T) => boolean): Stream<T> => test(stream.first) ? { first: stream.first, rest: () => filter(stream.rest(), test) } : filter(stream.rest(), test);

const sieve = ({ first, rest }: Stream<bigint>): Stream<bigint> => ({ first, rest: () => sieve(filter(rest(), n => n % first !== 0)) });
console.log(take(sieve(from(2)), 15).map(n => `${n}`).join(" "));

const fibonacci = (a: bigint, b: bigint): Stream<bigint> => ({ first: a, rest: () => fibonacci(b, a + b) });
console.log(take(fibonacci(0, 1), 15).map(n => `${n}`).join(" "));
