// The playground's introduction shows this program.

type Source = (() => string) | (() => double);

const show = (source: Source): string => match(source,
    (text: () => string) => `the text ${text()}`,
    (number: () => double) => `half of it is ${number() / 2.0}`);

const name = (): string => "Ada";
const size = (): double => 3.0;

console.log(show(name));
console.log(show(size));
