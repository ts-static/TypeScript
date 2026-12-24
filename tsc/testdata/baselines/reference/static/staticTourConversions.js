//// [tests/cases/static/staticTourConversions.ts] ////

//// [staticTourConversions.ts]
// The playground's tour shows this program in its chapter about conversions.

interface User { name: string; }

const account = { name: "Ada", password: "secret" };
const user: User = account;
console.log(user);

const accounts = [account, { name: "Bob", password: "1234" }];
const users: User[] = accounts;
console.log(users);

const create = (name: string) => ({ name, password: "changeme" });
const register: (name: string) => User = create;
console.log(register("Cleo"));


//// [staticTourConversions.js]
// The playground's tour shows this program in its chapter about conversions.
const account = { name: "Ada", password: "secret" };
const user = __convert_1(account);
console.log(user);
const accounts = [account, { name: "Bob", password: "1234" }];
const users = __convert_2(accounts);
console.log(users);
const create = (name) => ({ name, password: "changeme" });
const register = __convert_3(create);
console.log(register("Cleo"));
function __convert_1(v) {
    return { name: v.name };
}
function __convert_2(v) {
    return v.map(__convert_1);
}
function __convert_3(f) {
    return a1 => __convert_4(f(a1));
}
function __convert_4(v) {
    return { name: v.name };
}
export {};
