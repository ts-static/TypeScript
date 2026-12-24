// Hard without `while`: a loop with many steps. Until tail calls compile to loops, a function that calls itself for each step
// overflows the stack after some thousand steps. Here the calls nest only 64 deep, whatever the number of steps is.

type Step<S, R> = { next: S; } | { done: R; };

/** Takes up to two to the power of `depth` steps. */
const advance = <S, R>(depth: bigint, state: Step<S, R>, step: (state: S) => Step<S, R>): Step<S, R> =>
    match(
        state,
        ({ next }) => depth === 0 ? step(next) : advance(depth - 1, advance(depth - 1, state, step), step),
        done => done,
    );

const loop = <S, R>(start: S, step: (state: S) => Step<S, R>): R =>
    match(
        advance(64, { next: start }, step),
        ({ done }) => done,
        _ => {
            throw new Error("the loop didn't end");
        },
    );

interface Sum {
    n: bigint;
    total: bigint;
}
console.log(loop<Sum, bigint>({ n: 1, total: 0 }, ({ n, total }) => n > 100000 ? { done: total } : { next: { n: n + 1, total: total + n } }));

// The greatest common divisor, and the steps of the Collatz sequence
const gcd = (a: bigint, b: bigint): bigint => loop<[bigint, bigint], bigint>([a, b], ([a, b]) => b === 0 ? { done: a } : { next: [b, a % b] });
console.log(gcd(1071, 462));
