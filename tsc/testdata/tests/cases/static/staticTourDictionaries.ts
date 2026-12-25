// The playground's tour shows this program in its chapter about dictionaries.

type Settings = { [key: string]: string };

const connect = (server: { host: string }): string => `connected to ${server.host}`;
const start = (settings: Settings): string => settings.host !== undefined ? connect(settings) : "no host";

console.log(start({ host: "example.org", user: "ada" }));
console.log(start({ user: "ada" }));

const defaults = { host: "localhost", port: "80" };
const complete = (settings: Settings) => ({ ...defaults, ...settings });
console.log(connect(complete({ port: "8080" })));
console.log(complete({ port: "8080", user: "ada" }));

const get = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];
const host: string = get(defaults, "host");
const user: string | undefined = get<Settings, string>({ port: "8080" }, "user");
console.log(host, user);
