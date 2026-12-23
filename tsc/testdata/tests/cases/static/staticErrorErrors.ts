// An `Error` never converts to or from a structural type.

type Message = { message: string };
type Dictionary = { [key: string]: string };
const e = new Error("a");

const toRecord: Message = e;
const toEmpty: {} = e;
const toOptional: { message?: string } = e;
const toDictionary: Dictionary = e;
const toOther: { x?: double } | string = e;
const inRecord: { v: Message } = { v: e };
const inArray: Message[] = [e];
const asResult: () => Message = () => e;
const fromRecord: Error = { message: "a" };
const fromVariable = (m: Message): Error => m;
const fromUnion = (v: Message | Error): Error => v;
const generic = <T extends Message>(v: T): Message => v;
generic(e);
const empty = <T extends {}>(v: T): {} => v;
empty(e);

interface Special extends Error { code: string; }
const fromSpecial = (v: Special): Error => v;

// The message has to be a string, and can't be left out.
new Error();
new Error(1);
new Error("a", { cause: "b" });
Error("a");
Error.isError(e);

// The class itself. JavaScript's `prototype` has no message, so it isn't an `Error`.
Error.prototype;
const { prototype } = Error;
const hasPrototype: { prototype: Error } = Error;
const asFunction: (message: string) => Error = Error;
const asInstance: Error = Error;
const asClass: Message = Error;
class Special2 extends Error {}

e.stack;
e.message = "b";

// Copying the properties.
const spread = { ...e };
const spreadUnion = (v: Error | { x: double }) => ({ ...v });
const { ...rest } = e;
const { message, ...others } = e;
const handler = (v: string | Error) => match(v, ({ ...all }: Error) => all, rest => rest);

// No value is both.
type Both = Error & { code: bigint };

// Comparing errors.
const same = e === new Error("a");
const sameUnion = (a: string | Error, b: string | Error) => a !== b;
const sameKind = (a: Error, b: Message) => a === b;
const allowed = (a: string | Error) => a === "a";

// Handlers that never fit, and one that is missing.
const never = (v: Error) => match(v, (m: Message) => 1, rest => 2);
const neverError = (v: Message) => match(v, (e: Error) => 1, rest => 2);
const missing = (v: Dictionary | Error) => match(v, (d: Dictionary) => 1);
