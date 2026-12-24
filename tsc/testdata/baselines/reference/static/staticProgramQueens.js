//// [tests/cases/static/staticProgramQueens.ts] ////

//// [staticProgramQueens.ts]
// Backtracking: every way to place queens on a chessboard so that none attacks another.

const range = (from: bigint, to: bigint): bigint[] => from >= to ? [] : [from, ...range(from + 1, to)];

const flatten = <T>(lists: T[][]): T[] => match(lists, ([first, ...rest]: [T[], ...T[][]]) => [...first, ...flatten(rest)], _ => []);

/** Whether a queen in `column` is safe from the queens in the rows after it. */
const isSafe = (column: bigint, queens: bigint[], distance: bigint): boolean =>
    match(
        queens,
        ([first, ...rest]: [bigint, ...bigint[]]) => first !== column && first - column !== distance && column - first !== distance && isSafe(column, rest, distance + 1),
        _ => true,
    );

const solve = (rows: bigint, size: bigint): bigint[][] =>
    rows === 0 ? [[]]
        : flatten(solve(rows - 1, size).map(queens => range(0, size).filter(c => isSafe(c, queens, 1)).map(c => [c, ...queens])));

const draw = (queens: bigint[]): string => queens.map(q => range(0, queens.length).map(c => c === q ? "Q" : ".").join(" ")).join("\n");

const solutions = solve(8, 8);
console.log(solutions.length);
console.log(match(solutions, ([first, ...rest]: [bigint[], ...bigint[][]]) => draw(first), _ => "none"));


//// [staticProgramQueens.js]
// Backtracking: every way to place queens on a chessboard so that none attacks another.
const range = (from, to) => from >= to ? [] : [from, ...range(from + 1n, to)];
const flatten = (lists) => lists.length > 0 ? (([first, ...rest]) => [...first, ...flatten(rest)])(lists) : (_ => [])(lists);
/** Whether a queen in `column` is safe from the queens in the rows after it. */
const isSafe = (column, queens, distance) => queens.length > 0 ? (([first, ...rest]) => first !== column && first - column !== distance && column - first !== distance && isSafe(column, rest, distance + 1n))(queens) : (_ => true)(queens);
const solve = (rows, size) => rows === 0n ? [[]]
    : flatten(solve(rows - 1n, size).map(queens => range(0n, size).filter(c => isSafe(c, queens, 1n)).map(c => [c, ...queens])));
const draw = (queens) => queens.map(q => range(0n, BigInt(queens.length)).map(c => c === q ? "Q" : ".").join(" ")).join("\n");
const solutions = solve(8n, 8n);
console.log(BigInt(solutions.length));
console.log(solutions.length > 0 ? (([first, ...rest]) => draw(first))(solutions) : (_ => "none")(solutions));
export {};
