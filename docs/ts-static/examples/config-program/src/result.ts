/** Continues with a success, and passes on a failure. */
export const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));

/** The first failure, or else every success. */
export const all = <T>(results: (T | Error)[]): T[] | Error =>
    match(
        results,
        ([first, ...others]: [T | Error, ...(T | Error)[]]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])),
        _ => [],
    );
