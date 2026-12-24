import {
    type Config,
    readConfig,
    type Server,
} from "./config.js";

const sum = (values: double[]): double => match(values, ([first, ...others]: [double, ...double[]]) => first + sum(others), _ => 0.0);

const describe = ({ name, servers, owner, team }: Config): string => {
    const total = sum(servers.map(s => s.weight));
    const line = ({ host, port, weight, tags }: Server) => `  ${host.toUpperCase()}:${port} gets ${weight / total * 100}%${tags.length === 0 ? "" : ` (${tags.join(", ")})`}`;
    return [
        `${name}: ${servers.length} servers, owned by ${owner ?? "nobody"} of ${team ?? "no team"}`,
        ...servers.map(line),
    ].join("\n");
};

const run = (path: string): string => match(readConfig(path), ({ message }: Error) => `${path}: ${message}`, (config: Config) => describe(config));

const main = (paths: string[]): string => paths.length === 0 ? "Usage: main <config.json>..." : paths.map(run).join("\n");

console.log(main(commandLineArguments));
