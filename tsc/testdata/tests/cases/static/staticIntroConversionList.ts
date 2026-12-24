// The playground's introduction shows this program.

type User = { name: string };

const accounts = [
    { name: "Ada", password: "secret" },
    { name: "Bob", password: "1234" },
];
const users: User[] = accounts;
console.log(users);
