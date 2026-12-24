//// [tests/cases/static/staticProgramTypedExpressions.ts] ////

//// [staticProgramTypedExpressions.ts]
// Hard without type assertions: expressions whose type says what they evaluate to. TypeScript can't conclude from the kind
// `add` that `T` is `bigint`. So each such expression contains a function that proves it, by converting its result to `T`.

type Expression<T> =
    | { kind: "constant"; value: T; }
    | { kind: "add"; left: Expression<bigint>; right: Expression<bigint>; prove: (result: bigint) => T; }
    | { kind: "less"; left: Expression<bigint>; right: Expression<bigint>; prove: (result: boolean) => T; }
    | { kind: "if"; condition: Expression<boolean>; yes: Expression<T>; no: Expression<T>; };

const constant = <T>(value: T): Expression<T> => ({ kind: "constant", value });
const add = (left: Expression<bigint>, right: Expression<bigint>): Expression<bigint> => ({ kind: "add", left, right, prove: n => n });
const less = (left: Expression<bigint>, right: Expression<bigint>): Expression<boolean> => ({ kind: "less", left, right, prove: b => b });
const when = <T>(condition: Expression<boolean>, yes: Expression<T>, no: Expression<T>): Expression<T> => ({ kind: "if", condition, yes, no });

const evaluate = <T>(e: Expression<T>): T => {
    if (e.kind === "constant") return e.value;
    if (e.kind === "add") return e.prove(evaluate(e.left) + evaluate(e.right));
    if (e.kind === "less") return e.prove(evaluate(e.left) < evaluate(e.right));
    return evaluate(evaluate(e.condition) ? e.yes : e.no);
};

const two = constant<bigint>(2);
const three = add(two, constant<bigint>(1));
const text: string = evaluate(when(less(two, three), constant<string>("less"), constant<string>("not less")));
console.log(evaluate(three), evaluate(less(three, two)), text);
// `add(two, less(two, three))` is an error.


//// [staticProgramTypedExpressions.js]
// Hard without type assertions: expressions whose type says what they evaluate to. TypeScript can't conclude from the kind
// `add` that `T` is `bigint`. So each such expression contains a function that proves it, by converting its result to `T`.
const constant = (value) => ({ kind: "constant", value });
const add = (left, right) => ({ kind: "add", left, right, prove: n => n });
const less = (left, right) => ({ kind: "less", left, right, prove: b => b });
const when = (condition, yes, no) => ({ kind: "if", condition, yes, no });
const evaluate = (e) => {
    if (e.kind === "constant")
        return e.value;
    if (e.kind === "add")
        return e.prove(evaluate(e.left) + evaluate(e.right));
    if (e.kind === "less")
        return e.prove(evaluate(e.left) < evaluate(e.right));
    return evaluate(evaluate(e.condition) ? e.yes : e.no);
};
const two = constant(2n);
const three = add(two, constant(1n));
const text = evaluate(when(less(two, three), constant("less"), constant("not less")));
console.log(evaluate(three), evaluate(less(three, two)), text);
export {};
// `add(two, less(two, three))` is an error.
