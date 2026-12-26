// The playground's introduction shows this program.

type User = { name: string; email?: string };

const ada: User = { name: "Ada", email: "ada@example.org" };
const bob: User = { name: "Bob", email: undefined };

const contact = ({ name, email }: User): string => `${name}: ${email ?? "no email"}`;

console.log(bob);
console.log(contact(ada));
console.log(contact(bob));
