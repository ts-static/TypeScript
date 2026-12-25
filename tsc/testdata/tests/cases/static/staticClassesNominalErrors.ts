// A class never converts to or from anything else.

// @module: esnext

export {};

class Meter { constructor(public value: double) {} }
class Second { constructor(public value: double) {} }
class Hidden { constructor(private value: double) {} }
type Value = { value: double };

const m = new Meter(1);
const toOther: Second = m;
const toRecord: Value = m;
const toEmpty: {} = m;
const toDictionary: { [key: string]: double } = m;
const fromRecord: Meter = { value: 1 };
const inList: Second[] = [m];
const asResult: () => Value = () => m;
const toUnion: Second | Value = m;
const generic = <T extends Value>(v: T): double => v.value;
generic(m);

const spread = { ...m };
const { ...rest } = m;
const { value, ...others } = m;
class Copies {
    x: bigint = 1;
    f() { return { ...this }; }
}
type Both = Meter & { x: bigint };

// The class itself
const asRecord: { parse: () => bigint } = Meter;
const prototype = Meter.prototype;
const hidden = (v: Hidden) => v.value;
const hiddenPattern = (v: Hidden | string) => match(v, ({ value }) => value, rest => rest);

const equal = m === new Meter(1);
const text = `${m}` + m;
const printed = console.log(m);

const missing = (v: Meter | Second) => match(v, (m: Meter) => 1);
const never = (v: Meter) => match(v, (s: Second) => 1, m => 2);
const neverRecord = (v: Meter) => match(v, (s: Value) => 1, m => 2);
