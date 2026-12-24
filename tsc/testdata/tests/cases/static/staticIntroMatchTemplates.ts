// The playground's introduction shows this program.

const width = (text: string) => match(text,
    (_: "auto") => "as wide as needed",
    (size: `${double}px`) => `${size} on the screen`,
    (share: `${bigint}%`) => `${share} of the page`,
    other => `no width: ${other}`);

console.log(width("auto"));
console.log(width("1.50px"));
console.log(width("80%"));
console.log(width("wide"));
