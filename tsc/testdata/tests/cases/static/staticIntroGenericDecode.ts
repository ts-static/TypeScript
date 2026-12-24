// The playground's introduction shows this program.

const decode = <T>(text: string): T | Error => match(JSON.parse(text),
    (error: Error) => error,
    (value: T) => value,
    _ => new Error("The data has another shape"));

type User = { name: string };

console.log(match(decode<User>(`{ "name": "Ada", "age": 36 }`),
    ({ message }: Error) => message,
    ({ name }) => `Hello, ${name}!`));
console.log(match(decode<User[]>(`{ "name": "Ada" }`),
    ({ message }: Error) => message,
    users => `Hello, all ${users.length} of you!`));
