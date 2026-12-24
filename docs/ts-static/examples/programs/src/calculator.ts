// A parser and an evaluator for arithmetic. A position in the text is passed on instead of being advanced.

type Operator = "+" | "-" | "*";
type Expression =
    | { kind: "number"; value: bigint; }
    | { kind: "operation"; operator: Operator; left: Expression; right: Expression; };

interface Parsed<T> {
    value: T;
    next: bigint;
}

const digits: { [digit: string]: bigint; } = { "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9 };

const parseDigits = (text: string, at: bigint, value: bigint): Parsed<bigint> => {
    const digit = digits[text[at] ?? ""];
    return digit === undefined ? { value, next: at } : parseDigits(text, at + 1, value * 10 + digit);
};

const parseAtom = (text: string, at: bigint): Parsed<Expression> | Error => {
    if (text[at] === "(") {
        return match(
            parseSum(text, at + 1),
            (e: Error) => e,
            ({ value, next }) => text[next] === ")" ? { value, next: next + 1 } : new Error(`expected ')' at ${next}`),
        );
    }
    const { value, next } = parseDigits(text, at, 0);
    return next === at ? new Error(`expected a number at ${at}`) : { value: { kind: "number", value }, next };
};

/** Continues with every operator that `accepts` allows, from left to right. */
const parseRest = (
    text: string,
    left: Parsed<Expression>,
    accepts: (operator: Operator) => boolean,
    parseRight: (text: string, at: bigint) => Parsed<Expression> | Error,
): Parsed<Expression> | Error => {
    const operator = text[left.next];
    if (operator !== "+" && operator !== "-" && operator !== "*") return left;
    if (!accepts(operator)) return left;
    return match(
        parseRight(text, left.next + 1),
        (e: Error) => e,
        right => parseRest(text, { value: { kind: "operation", operator, left: left.value, right: right.value }, next: right.next }, accepts, parseRight),
    );
};

const parseProduct = (text: string, at: bigint): Parsed<Expression> | Error => match(parseAtom(text, at), (e: Error) => e, left => parseRest(text, left, o => o === "*", parseAtom));

const parseSum = (text: string, at: bigint): Parsed<Expression> | Error => match(parseProduct(text, at), (e: Error) => e, left => parseRest(text, left, o => o !== "*", parseProduct));

const parse = (text: string): Expression | Error =>
    match(
        parseSum(text, 0),
        (e: Error) => e,
        ({ value, next }) => next === text.length ? value : new Error(`unexpected '${text[next] ?? ""}' at ${next}`),
    );

const evaluate = (e: Expression): bigint =>
    match(
        e,
        ({ value }) => value,
        ({ operator, left, right }) => {
            const l = evaluate(left);
            const r = evaluate(right);
            return operator === "+" ? l + r : operator === "-" ? l - r : l * r;
        },
    );

for (const text of ["1+2*3", "2*(3+4)-5", "10-3-2", "2*(3", "2x", ""]) {
    console.log(`${text} = ${match(parse(text), ({ message }: Error) => message, e => `${evaluate(e)}`)}`);
}
