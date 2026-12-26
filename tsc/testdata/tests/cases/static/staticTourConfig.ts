// The playground has this program as an example. It is the one of `staticConfigProgram` in a single file. A browser has no files,
// so the configs are in the program.

/** Continues with a success, and passes on a failure. */
const andThen = <T, R>(v: T | Error, next: (v: T) => R): R | Error => match(v, (e: Error) => e, rest => next(rest));

/** The first failure, or else every success. */
const all = <T>(results: (T | Error)[]): T[] | Error => match(results,
    ([first, ...others]: [T | Error, ...(T | Error)[]]) => andThen(first, v => andThen(all(others), vs => [v, ...vs])),
    _ => []);

// What a config contains.
type ServerData = {
    host: string;
    port?: decimal;
    weight?: decimal;
};
type ConfigData = {
    name: string;
    servers: Json[];
};

// What the program works with.
type Server = {
    host: string;
    port: bigint;
    weight: double;
};
type Config = {
    name: string;
    servers: Server[];
};

const decodePort = (port: decimal): bigint | Error =>
    andThen(toBigint(port), n =>
        n < 1 || n > 65535 ? new Error(`the port ${port} is out of range`)
            : `${n}` !== `${port}` ? new Error(`the port ${port} is not a whole number`)
            : n);

const decodeServer = (json: Json): Server | Error => match(json,
    ({ host, port = 80, weight = 1 }: ServerData) =>
        andThen(decodePort(port), port => ({ host, port, weight: toDouble(weight) })),
    _ => new Error("a server needs a host, and its port and weight must be numbers"));

const decodeConfig = (json: Json): Config | Error => match(json,
    ({ name, servers }: ConfigData) => andThen(all(servers.map(decodeServer)), servers => ({ name, servers })),
    _ => new Error("a config needs a name and a list of servers"));

const sum = (values: double[]): double => match(values,
    ([first, ...others]: [double, ...double[]]) => first + sum(others),
    _ => 0.0);

const describe = ({ name, servers }: Config): string => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight }: Server) => `  ${host}:${port} gets ${weight / total * 100}%`;
    return [`${name}: ${servers.length} servers`, ...servers.map(line)].join("\n");
};

const configs = [
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 8080, "weight": 3 }, { "host": "b.example" }] }`,
    `{ "name": "shop", "servers": [{ "host": "a.example", "port": 80.5 }] }`,
    `{ "name": "shop", "servers": [{ "port": 8080 }] }`,
    `{ "servers": [] }`,
];
for (const config of configs) {
    console.log(match(andThen(JSON.parse(config), decodeConfig), ({ message }: Error) => message, (c: Config) => describe(c)));
}
