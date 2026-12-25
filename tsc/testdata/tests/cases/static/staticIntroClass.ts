// The playground's introduction shows this program.

class Email {
    private constructor(public address: string) {}

    static parse(text: string): Email | Error {
        return match(text,
            (_: `${string}@${string}`) => new Email(text),
            _ => new Error(`'${text}' is not an email address`));
    }
}

const send = (to: Email): string => `Sent to ${to.address}`;

const sendTo = (text: string): string => match(Email.parse(text),
    (email: Email) => send(email),
    ({ message }) => message);

console.log(sendTo("ada@example.org"));
console.log(sendTo("ada"));
