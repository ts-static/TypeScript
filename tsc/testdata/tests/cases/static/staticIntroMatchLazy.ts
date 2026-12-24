// The playground's introduction shows this program.

type Text = string | (() => string);

const read = (text: Text): string => match(text,
    (compute: () => string) => compute(),
    ready => ready);

console.log(read("ready"));
console.log(read(() => "computed"));
