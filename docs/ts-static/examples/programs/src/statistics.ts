// Hard while the library is small: arithmetic that mixes `bigint` and `double`. The only way from one to the other goes through
// `JSON.parse`, which gives a `decimal`. Ticket 24 adds functions for this.

const toNumber = (n: bigint): double => match(JSON.parse(`${n}`), (d: decimal) => toDouble(d), _ => 0.0);
const round = (n: double): bigint | Error => match(JSON.parse(`${n}`), (d: decimal) => toBigint(d), _ => new Error(`${n} can't be rounded`));

const sum = (values: double[]): double => match(values, ([first, ...rest]: [double, ...double[]]) => first + sum(rest), _ => 0.0);
const average = (values: double[]): double | undefined => values.length === 0 ? undefined : sum(values) / toNumber(values.length);

/** Newton's method */
const squareRoot = (n: double, guess: double, steps: bigint): double => steps === 0 ? guess : squareRoot(n, (guess + n / guess) / 2.0, steps - 1);
const deviation = (values: double[]): double | undefined => {
    const mean = average(values);
    if (mean === undefined) return undefined;
    const variance = average(values.map(v => (v - mean) * (v - mean)));
    return variance === undefined ? undefined : squareRoot(variance, 1.0, 20);
};

/** Division of positive whole numbers. `/` would give a `double`. */
const divide = (a: bigint, b: bigint): bigint => {
    if (a < b) return 0;
    const half = divide(a, b * 2) * 2;
    return a - half * b < b ? half : half + 1;
};

const values = [2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0];
console.log(average(values), deviation(values), average([]));
console.log(round(2.5), round(0.0 / 0.0), divide(10n ** 30n, 7));
