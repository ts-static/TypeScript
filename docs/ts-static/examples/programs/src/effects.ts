// Hard without `async`: a program that waits for answers. It is a value that says what to do next, so another function decides
// where the answers come from. Here they come from a list, as in a test.

type Program<T> =
    | { kind: "done"; result: T; }
    | { kind: "say"; text: string; next: () => Program<T>; }
    | { kind: "ask"; question: string; next: (answer: string) => Program<T>; };

const askUntil = (question: string, accepts: (answer: string) => boolean): Program<string> => ({
    kind: "ask",
    question,
    next: answer => accepts(answer) ? { kind: "done", result: answer } : { kind: "say", text: `Not '${answer}'.`, next: () => askUntil(question, accepts) },
});

/** Runs a second program with the result of the first. */
const chain = <A, B>(first: Program<A>, second: (result: A) => Program<B>): Program<B> => {
    if (first.kind === "done") return second(first.result);
    if (first.kind === "say") return { ...first, next: () => chain(first.next(), second) };
    return { ...first, next: answer => chain(first.next(answer), second) };
};

const order: Program<{ drink: string; size: string; }> = chain(
    askUntil("Tea or coffee?", a => a === "tea" || a === "coffee"),
    drink => chain(askUntil("Small or large?", a => a === "small" || a === "large"), size => ({ kind: "done", result: { drink, size } })),
);

const run = <T>(program: Program<T>, answers: string[]): T | Error => {
    if (program.kind === "done") return program.result;
    if (program.kind === "say") {
        console.log(program.text);
        return run(program.next(), answers);
    }
    console.log(program.question);
    return match(answers, ([first, ...rest]: [string, ...string[]]) => run(program.next(first), rest), _ => new Error("no more answers"));
};
console.log(run(order, ["water", "tea", "large"]));
console.log(run(order, ["coffee"]));
