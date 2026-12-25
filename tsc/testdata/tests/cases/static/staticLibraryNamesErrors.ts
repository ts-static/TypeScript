// @static: true

// The library declares these types only because the compiler looks them up.

const a = (v: Object): {} => v;
const b = (v: String): bigint => v.length;
type User = { active: Boolean };
const user: User = { active: true };
const c = (v: Number[]): void => undefined;
type d = { [key: string]: BigInt };
type e = (v: Symbol) => RegExp;
type f = [IArguments, IArguments | string];

const g = <T extends Object>(v: T): T => v;
type Box<T> = { value: T };
type h = Box<Boolean>;
const i = <T extends Box<String>>(v: T): T => v;
interface Wrapper extends Object {}
type j = keyof Number;
type k = Boolean["valueOf"];
type l<T> = T extends String ? Number : { [K in keyof T]: Boolean };
const m = match(1.5, (v: Number) => "number", _ => "other");
type n = globalThis.Boolean;
class Email {
    constructor(private text: String) {}
}
// An alias is an error only where it is declared.
type Flag = Boolean;
const o = (v: Flag): Flag => v;
// The other types of the library can be used.
const p = (v: Error | Json | decimal | Printable): void => undefined;
