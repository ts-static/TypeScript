// @static: true

// The type arguments decide whether a literal widens, so these functions can't be stored while they are generic.
const isNumber = <T extends Data>(item: T, n: double): boolean => item === n;
const isPlace = <T extends Data>(items: T[], place: { x: decimal }): boolean => items.filter(item => item !== place).length === 0;
const areEqual = <T extends Data, U extends Data>(a: T, b: U): boolean => a === b;
const isThree = <T extends Data>(item: T): boolean => item === 3.0;
const isOne = <T extends Data>(item: T): boolean => isNumber(item, 1.0);
const stored = { isNumber, isPlace, areEqual, isThree, isOne };
const unnamed = [<T extends Data>(item: T, n: double): boolean => item === n];

// With type arguments, they can.
const fixed: (item: 1, n: double) => boolean = isNumber;

// The constraint rules out that they are equal, also with literals.
const isHalf = <T extends bigint>(item: T): boolean => item === 1.5;
const isText = <T extends string>(item: T, n: double): boolean => item === n;
const isFraction = <T extends double>(item: T, n: bigint): boolean => item === n;

// Nothing tells whether `x` is a literal, but only for some type arguments.
const isEither = <T extends Data>(a: { x: 1.0 } | { x: T; y: string }, b: { x: decimal }): boolean => a === b;
isEither<string>({ x: 1.0 }, { x: 1 });
isEither<double>({ x: 1.0 }, { x: 1 });

// The type of `n` is still `double` afterwards.
const narrow = <T extends bigint | string>(item: T, n: double | string): string => {
    if (item === n) {
        const text: string = n;
        const none: never = item;
        return text;
    }
    return "";
};

// Every call compares larger types, and each of these comparisons needs another version.
const nest = <T extends Data, U extends Data>(a: T, b: U, depth: bigint): boolean => a === b || depth > 0 && nest([a], [b], depth - 1);
nest<1, double>(1, 1.0, 2);
// A list never equals a `double`, so this needs no version for larger types.
const nestOne = <T extends Data>(item: T, n: double, depth: bigint): boolean => item === n || depth > 0 && nestOne([item], n, depth - 1);
nestOne<1>(1, 1.0, 2);

type Growing<T> = { value: T; next?: Growing<T[]> };
const isGrowing = <T extends Data>(item: T, other: Growing<double>): boolean => item === other;
isGrowing<Growing<1>>({ value: 1 }, { value: 1.0 });
