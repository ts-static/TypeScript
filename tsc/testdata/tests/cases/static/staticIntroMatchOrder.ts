// The playground's introduction shows this program.

type Contact = { email: string } | { phone: string };

const read = (text: string): string => match(JSON.parse(text),
    (contact: Contact) => reach(contact),
    _ => "no contact");

const reach = (contact: Contact): string => match(contact,
    ({ email }) => `Write to ${email}`,
    ({ phone }) => `Call ${phone}`);

console.log(read(`{ "phone": "0316 1234" }`));
console.log(read(`{ "phone": "0316 1234", "email": "ada@example.com" }`));
console.log(read(`{ "name": "Ada" }`));
