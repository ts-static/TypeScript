// The playground's introduction shows this program.

type Message = { message: string };

const report = (result: Message | Error): string => match(result,
    ({ message }: Message) => `Message: ${message}`,
    ({ message }: Error) => `Failure: ${message}`);

console.log(report({ message: "Tea is ready" }));
console.log(report(new Error("No tea left")));
