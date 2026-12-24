//// [tests/cases/static/staticIntroConversionList.ts] ////

//// [staticIntroConversionList.ts]
// The playground's introduction shows this program.

type User = { name: string };

const accounts = [
    { name: "Ada", password: "secret" },
    { name: "Bob", password: "1234" },
];
const users: User[] = accounts;
console.log(users);


//// [staticIntroConversionList.js]
// The playground's introduction shows this program.
const accounts = [
    { name: "Ada", password: "secret" },
    { name: "Bob", password: "1234" },
];
const users = __convert_1(accounts);
console.log(users);
function __convert_1(v) {
    return v.map(__convert_2);
}
function __convert_2(v) {
    return { name: v.name };
}
export {};
