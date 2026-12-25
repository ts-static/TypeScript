//// [tests/cases/static/staticTourDictionaries.ts] ////

//// [staticTourDictionaries.ts]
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


//// [staticTourDictionaries.js]
// The playground's tour shows this program in its chapter about dictionaries.
const connect = (server) => `connected to ${server.host}`;
const start = (settings) => settings.host !== undefined ? connect(__convert_1(settings)) : "no host";
console.log(start({ host: "example.org", user: "ada" }));
console.log(start({ user: "ada" }));
const defaults = { host: "localhost", port: "80" };
const complete = (settings) => ({ ...defaults, ...settings });
console.log(connect(__convert_2(complete({ port: "8080" }))));
console.log(complete({ port: "8080", user: "ada" }));
function __convert_1(v) {
    return { host: v.host };
}
function __convert_2(v) {
    return { host: v.host };
}
export {};
