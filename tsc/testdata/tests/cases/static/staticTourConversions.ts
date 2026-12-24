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
