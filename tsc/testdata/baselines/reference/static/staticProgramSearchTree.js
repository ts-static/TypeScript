//// [tests/cases/static/staticProgramSearchTree.ts] ////

//// [staticProgramSearchTree.ts]
// An immutable search tree with any type of key. Changing it copies only the path to the change, and older trees stay valid.

type Tree<K, V> = undefined | { key: K; value: V; left: Tree<K, V>; right: Tree<K, V>; };
type Less<K> = (a: K, b: K) => boolean;

const set = <K, V>(tree: Tree<K, V>, key: K, value: V, less: Less<K>): Tree<K, V> =>
    tree === undefined ? { key, value, left: undefined, right: undefined }
        : less(key, tree.key) ? { ...tree, left: set(tree.left, key, value, less) }
        : less(tree.key, key) ? { ...tree, right: set(tree.right, key, value, less) }
        : { ...tree, value };

const get = <K, V>(tree: Tree<K, V>, key: K, less: Less<K>): V | undefined =>
    tree === undefined ? undefined
        : less(key, tree.key) ? get(tree.left, key, less)
        : less(tree.key, key) ? get(tree.right, key, less)
        : tree.value;

const entries = <K, V>(tree: Tree<K, V>): [K, V][] => tree === undefined ? [] : [...entries(tree.left), [tree.key, tree.value], ...entries(tree.right)];

const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R => match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);

const byText: Less<string> = (a, b) => a < b;
const count = (words: string[], counts: Tree<string, bigint>): Tree<string, bigint> => fold(words, counts, (counts, word) => set(counts, word, (get(counts, word, byText) ?? 0) + 1, byText));

const before = count(["to", "be", "or", "not", "to", "be"], undefined);
const after = count(["to", "do"], before);
console.log(entries(before).map(([word, n]) => `${word} ${n}`).join(", "));
console.log(entries(after).map(([word, n]) => `${word} ${n}`).join(", "));

// The same tree with another type of key, and another order
interface Point {
    x: double;
    y: double;
}
const byPosition: Less<Point> = (a, b) => a.x < b.x || a.x <= b.x && a.y < b.y;
const names = set(set(set<Point, string>(undefined, { x: 2.0, y: 1.0 }, "b", byPosition), { x: 2.0, y: 0.5 }, "a", byPosition), { x: 2.0, y: 1.0 }, "c", byPosition);
console.log(entries(names));


//// [staticProgramSearchTree.js]
// An immutable search tree with any type of key. Changing it copies only the path to the change, and older trees stay valid.
const set = (tree, key, value, less) => tree === undefined ? { key, value, left: undefined, right: undefined }
    : less(key, tree.key) ? { ...tree, left: set(tree.left, key, value, less) }
        : less(tree.key, key) ? { ...tree, right: set(tree.right, key, value, less) }
            : { ...tree, value };
const get = (tree, key, less) => tree === undefined ? undefined
    : less(key, tree.key) ? get(tree.left, key, less)
        : less(tree.key, key) ? get(tree.right, key, less)
            : tree.value;
const entries = (tree) => tree === undefined ? [] : [...entries(tree.left), [tree.key, tree.value], ...entries(tree.right)];
const fold = (values, start, f) => values.length > 0 ? (([first, ...rest]) => fold(rest, f(start, first), f))(values) : (_ => start)(values);
const byText = (a, b) => a < b;
const count = (words, counts) => fold(words, counts, (counts, word) => set(counts, word, (get(counts, word, byText) ?? 0n) + 1n, byText));
const before = count(["to", "be", "or", "not", "to", "be"], undefined);
const after = count(["to", "do"], before);
console.log(entries(before).map(([word, n]) => `${word} ${n}`).join(", "));
console.log(entries(after).map(([word, n]) => `${word} ${n}`).join(", "));
const byPosition = (a, b) => a.x < b.x || a.x <= b.x && a.y < b.y;
const names = set(set(set(undefined, { x: 2.0, y: 1.0 }, "b", byPosition), { x: 2.0, y: 0.5 }, "a", byPosition), { x: 2.0, y: 1.0 }, "c", byPosition);
console.log(entries(names));
export {};
