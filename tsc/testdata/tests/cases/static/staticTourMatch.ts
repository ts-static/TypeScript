// The playground's tour shows this program in its chapter about `match`.

type Shape =
    | { kind: "circle"; radius: double }
    | { kind: "square"; side: double };

const area = (shape: Shape): double => match(shape,
    ({ radius }) => 3.14 * radius * radius,
    ({ side }) => side * side);

console.log(area({ kind: "circle", radius: 2.0 }));
console.log(area({ kind: "square", side: 3.0 }));

type Input = string | double | double[];

const describe = (input: Input): string => match(input,
    (text: string) => `the text "${text}"`,
    ([only]: [double]) => `a list with only ${only}`,
    (list: double[]) => `a list of ${list.length} numbers`,
    rest => `the number ${rest}`);

console.log(describe("hello"));
console.log(describe([1.5]));
console.log(describe([1.5, 2.5, 3.5]));
console.log(describe(0.5));
