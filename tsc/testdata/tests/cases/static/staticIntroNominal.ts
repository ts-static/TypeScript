// The playground's introduction shows this program.

type Message = { message: string };

const show = ({ message }: Message): string => `Message: ${message}`;

const note: Message = { message: "Tea is ready" };
const failure: Error = new Error("No tea left");

console.log(show(note));
console.log(failure.message);
