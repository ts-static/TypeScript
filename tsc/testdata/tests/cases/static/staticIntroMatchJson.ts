// The playground's introduction shows this program.

type User = { name: string };

const greet = (text: string): string => match(JSON.parse(text),
    ({ name }: User) => `Hello, ${name}!`,
    (users: User[]) => `Hello, all ${users.length} of you!`,
    (_: Error) => "This is no JSON.",
    _ => "Who are you?");

console.log(greet(`{ "name": "Ada", "age": 36 }`));
console.log(greet(`[{ "name": "Ada" }, { "name": "Bob" }]`));
console.log(greet(`{ "name": 36 }`));
console.log(greet(`{ "name": `));
