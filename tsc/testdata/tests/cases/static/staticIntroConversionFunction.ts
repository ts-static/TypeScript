// The playground's introduction shows this program.

type User = { name: string };

const create = (name: string) => ({ name, password: "changeme" });
const register: (name: string) => User = create;
console.log(create("Cleo"));
console.log(register("Cleo"));
