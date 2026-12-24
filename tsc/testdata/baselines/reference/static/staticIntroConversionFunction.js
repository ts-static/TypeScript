//// [tests/cases/static/staticIntroConversionFunction.ts] ////

//// [staticIntroConversionFunction.ts]
// The playground's introduction shows this program.

type User = { name: string };

const create = (name: string) => ({ name, password: "changeme" });
const register: (name: string) => User = create;
console.log(create("Cleo"));
console.log(register("Cleo"));


//// [staticIntroConversionFunction.js]
// The playground's introduction shows this program.
const create = (name) => ({ name, password: "changeme" });
const register = __convert_1(create);
console.log(create("Cleo"));
console.log(register("Cleo"));
function __convert_1(f) {
    return a1 => __convert_2(f(a1));
}
function __convert_2(v) {
    return { name: v.name };
}
export {};
