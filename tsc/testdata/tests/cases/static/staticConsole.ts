// `console.log` prints every value that isn't a function and contains none. A `%` in a text has no special meaning.

const user = "100%d";
const show = (text: string, n: double): void => {
    console.log(text);
    console.log(text, 5);
    console.log(`${n}%`, n);
    console.log(n, text);
};
show("%s %o %%", 1.5);
console.log(user, 5);
console.log("100%", { a: 1 }, "%d", 5);
console.log("plain", 5, user);
const union = (v: string | { x: bigint } | bigint | undefined): void => console.log(v, "x");
union("%s");
union({ x: 1 });
union(3);
union(undefined);
const px = (text: `${double}px`, share: `${double}%`): void => {
    console.log(text, 1);
    console.log(share, 1);
};
px("5px", "5%");
const generic = <T extends Printable>(v: T): void => console.log(v, "x");
generic("%s");
generic({ x: 1.5 });
console.log();
console.log(...["%d", "a"]);

// `console` and `log` as values.
const { log } = console;
log("%d", 1);
const print: (...values: Printable[]) => void = console.log;
print("%d %%", 1);
for (const text of ["%d", "b"]) console["log"](text, text);

// All kinds of values.
type Tree = { value: double; label?: string; children: Tree[] };
const tree: Tree = { value: 1.5, children: [{ value: 2.0, label: "leaf", children: [] }] };
const price: decimal = 1.10;
console.log(null, undefined, true, 1, 1.5, price, "a", new Error("e"));
console.log(tree, [tree.children], { price, error: new Error("e") }, [undefined, null]);
const decoded = JSON.parse("{ \"a\": [1.50, null] }");
console.log(decoded);

// The type of a parameter doesn't change what a literal means.
const add = <T>(a: T, b: T): T[] => [a, b];
console.log(add(1.5, 2), [1.5, 2], { x: [1.5, 2] });
const list = [1.5, 2];
console.log(list);

export {};
