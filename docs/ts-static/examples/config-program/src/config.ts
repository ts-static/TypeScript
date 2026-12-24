import {
    all,
    andThen,
} from "./result.js";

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
    labels?: { [name: string]: string; };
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

const decodeServer = (json: Json): Server | Error =>
    match(
        json,
        ({ host, port = 80, weight = 1, tags = [] }: ServerData) => andThen(decodePort(port), port => andThen(decodeWeight(weight), weight => ({ host, port, weight, tags }))),
        _ => new Error("a server needs a host, and its port, weight and tags must have the right types"),
    );

const decodeConfig = (json: Json): Config | Error =>
    match(
        json,
        ({ name, servers, labels = {} }: ConfigData) => andThen(all(servers.map(decodeServer)), servers => ({ name, servers, owner: labels.owner, team: labels["constructor"] })),
        _ => new Error("a config needs a name and a list of servers"),
    );

export const readConfig = (path: string): Config | Error => andThen(andThen(readTextFile(path), JSON.parse), decodeConfig);
