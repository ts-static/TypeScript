// Functions can't be printed, and neither can values that may contain one.

const f = (): string => "s";
console.log(f);
console.log("f", { f }, [f]);
console.log(f());
const nothing = (): void => {};
console.log(nothing());
const optional = (r: { name: string; show?: () => string }): void => console.log(r);
const generic = <T>(v: T): void => console.log(v);
const printed: Printable = f;
console["log"](f);

export {};
