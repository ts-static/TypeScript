// The program of milestone 1: it reads JSON configs, decodes them with `match`, transforms them and prints the result.

// @module: esnext
// @noImplicitReferences: true
// @programArguments: config.json minimal.json missing.json syntax.json empty.json list.json port-type.json host-missing.json port-fraction.json port-range.json port-large.json port-huge.json weight.json

// @filename: config.json
{
    "name": "shop",
    "comment": "Properties that the program doesn't know are ignored",
    "servers": [
        { "host": "a.example", "port": 8080, "weight": 1.5, "tags": ["eu", "primary"] },
        { "host": "b.example", "port": 8.081e3, "weight": 0.5, "tags": [], "note": null },
        { "host": "c.example" }
    ],
    "labels": { "constructor": "team a", "owner": "grün 😀" }
}

// @filename: minimal.json
{ "name": "minimal", "servers": [] }

// @filename: syntax.json
{ "name": "shop", "servers": [}

// @filename: empty.json

// @filename: list.json
[1, 2]

// @filename: port-type.json
{ "name": "shop", "servers": [{ "host": "a" }, { "host": "b", "port": "8080" }] }

// @filename: host-missing.json
{ "name": "shop", "servers": [{ "port": 8080 }] }

// @filename: port-fraction.json
{ "name": "shop", "servers": [{ "host": "a", "port": 80.5 }] }

// @filename: port-range.json
{ "name": "shop", "servers": [{ "host": "a", "port": 65536 }] }

// @filename: port-large.json
{ "name": "shop", "servers": [{ "host": "a", "port": 1e21 }] }

// @filename: port-huge.json
{ "name": "shop", "servers": [{ "host": "a", "port": 1e999999999 }] }

// @filename: weight.json
{ "name": "shop", "servers": [{ "host": "a", "weight": 1e400 }] }

// @filename: result.ts
/** Continues with a success, and passes on a failure. */
export const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));

/** The first failure, or else every success. */
export const all = <T>(results: (T | Error)[]): T[] | Error => match(results,
    ([first, ...others]: [T | Error, ...(T | Error)[]]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])),
    _ => []);

// @filename: config.ts
import { all, andThen } from "./result.js";

// What the file contains.
interface ServerData {
    host: string;
    port?: decimal;
    weight?: decimal;
    tags?: string[];
}
interface ConfigData {
    name: string;
    servers: Json[];
    labels?: { [name: string]: string };
}

// What the program works with.
export interface Server {
    host: string;
    port: bigint;
    weight: double;
    tags: string[];
}
export interface Config {
    name: string;
    servers: Server[];
    owner: string | undefined;
    team: string | undefined;
}

const decodePort = (port: decimal): bigint | Error =>
    andThen(toBigint(port), n =>
        n < 1 || n > 65535 ? new Error(`the port ${port} is out of range`)
            : `${n}` !== `${port}` ? new Error(`the port ${port} is not a whole number`)
            : n);

const decodeWeight = (weight: decimal): double | Error => {
    const w = toDouble(weight);
    return w > 0.0 && w < 1e300 ? w : new Error(`the weight ${weight} is out of range`);
};

const decodeServer = (json: Json): Server | Error => match(json,
    ({ host, port = 80, weight = 1, tags = [] }: ServerData) =>
        andThen(decodePort(port), port => andThen(decodeWeight(weight), weight => ({ host, port, weight, tags }))),
    _ => new Error("a server needs a host, and its port, weight and tags must have the right types"));

const decodeConfig = (json: Json): Config | Error => match(json,
    ({ name, servers, labels = {} }: ConfigData) =>
        andThen(all(servers.map(decodeServer)), servers => ({ name, servers, owner: labels.owner, team: labels["constructor"] })),
    _ => new Error("a config needs a name and a list of servers"));

export const readConfig = (path: string): Config | Error =>
    andThen(andThen(readTextFile(path), JSON.parse), decodeConfig);

// @filename: main.ts
import { readConfig, type Config, type Server } from "./config.js";

const sum = (values: double[]): double => match(values,
    ([first, ...others]: [double, ...double[]]) => first + sum(others),
    _ => 0.0);

const describe = ({ name, servers, owner, team }: Config): string => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight, tags }: Server) =>
        `  ${host.toUpperCase()}:${port} gets ${weight / total * 100}%${tags.length === 0 ? "" : ` (${tags.join(", ")})`}`;
    return [
        `${name}: ${servers.length} servers, owned by ${owner ?? "nobody"} of ${team ?? "no team"}`,
        ...servers.map(line),
    ].join("\n");
};

const run = (path: string): string => match(readConfig(path),
    ({ message }: Error) => `${path}: ${message}`,
    (config: Config) => describe(config));

const main = (paths: string[]): string => paths.length === 0 ? "Usage: main <config.json>..." : paths.map(run).join("\n");

console.log(main(commandLineArguments));
console.log(main([]));
