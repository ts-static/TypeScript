//// [tests/cases/static/staticIntroConversion.ts] ////

//// [staticIntroConversion.ts]
// The playground's introduction shows this program.

type User = { name: string };

const account = { name: "Ada", password: "secret" };
const user: User = account;
console.log(user);


//// [staticIntroConversion.js]
// The playground's introduction shows this program.
const account = { name: "Ada", password: "secret" };
const user = __convert_1(account);
console.log(user);
function __convert_1(v) {
    return { name: v.name };
}
export {};
