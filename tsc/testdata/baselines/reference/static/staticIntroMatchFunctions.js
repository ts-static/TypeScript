//// [tests/cases/static/staticIntroMatchFunctions.ts] ////

//// [staticIntroMatchFunctions.ts]
// The playground's introduction shows this program.

type Source = (() => string) | (() => double);

const show = (source: Source): string => match(source,
    (text: () => string) => `the text ${text()}`,
    (number: () => double) => `half of it is ${number() / 2.0}`);

const name = (): string => "Ada";
const size = (): double => 3.0;

console.log(show(name));
console.log(show(size));


//// [staticIntroMatchFunctions.js]
// The playground's introduction shows this program.
const show = (source) => source.label === 0 ? ((text) => `the text ${text()}`)(source) : ((number) => `half of it is ${number() / 2.0}`)(source);
const name = () => "Ada";
const size = () => 3.0;
console.log(show(__label_1(name, 0)));
console.log(show(__label_1(size, 1)));
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
export {};
