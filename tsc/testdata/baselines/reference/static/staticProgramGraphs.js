//// [tests/cases/static/staticProgramGraphs.ts] ////

//// [staticProgramGraphs.ts]
// Hard with immutable values: data that refers to itself. A value can't contain itself, but a function in it can return it.

interface Person {
    name: string;
    friends: () => Person[];
}
const ann: Person = { name: "Ann", friends: () => [bob, cem] };
const bob: Person = { name: "Bob", friends: () => [ann] };
const cem: Person = { name: "Cem", friends: () => [bob] };
console.log(ann.friends().map(f => `${f.name} knows ${f.friends().map(g => g.name).join(", ")}`).join("; "));

// Persons have no identity, so nothing tells whether one was already visited. A graph that is searched needs names for its nodes.
type Graph = { [node: string]: string[]; };

const includes = (nodes: string[], node: string): boolean => nodes.filter(n => n === node).length > 0;
const visit = (graph: Graph, visited: string[], node: string): string[] => includes(visited, node) ? visited : visitAll(graph, [...visited, node], graph[node] ?? []);
const visitAll = (graph: Graph, visited: string[], nodes: string[]): string[] =>
    match(
        nodes,
        ([first, ...rest]: [string, ...string[]]) => visitAll(graph, visit(graph, visited, first), rest),
        _ => visited,
    );

const roads: Graph = { Graz: ["Wien", "Linz"], Wien: ["Linz"], Linz: ["Salzburg"], Salzburg: ["Graz"], Bregenz: [] };
console.log(visit(roads, [], "Wien").join(" -> "));


//// [staticProgramGraphs.js]
// Hard with immutable values: data that refers to itself. A value can't contain itself, but a function in it can return it.
const ann = { name: "Ann", friends: () => [bob, cem] };
const bob = { name: "Bob", friends: () => [ann] };
const cem = { name: "Cem", friends: () => [bob] };
console.log(ann.friends().map(f => `${f.name} knows ${f.friends().map(g => g.name).join(", ")}`).join("; "));
const includes = (nodes, node) => BigInt(nodes.filter(n => n === node).length) > 0n;
const visit = (graph, visited, node) => includes(visited, node) ? visited : visitAll(graph, [...visited, node], __get_1(graph, node) ?? []);
const visitAll = (graph, visited, nodes) => nodes.length > 0 ? (([first, ...rest]) => visitAll(graph, visit(graph, visited, first), rest))(nodes) : (_ => visited)(nodes);
const roads = { Graz: ["Wien", "Linz"], Wien: ["Linz"], Linz: ["Salzburg"], Salzburg: ["Graz"], Bregenz: [] };
console.log(visit(roads, [], "Wien").join(" -> "));
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};
