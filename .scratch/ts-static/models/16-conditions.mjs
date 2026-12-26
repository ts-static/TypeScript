// The theory of "Types that grow" in docs/ts-static/type-theory.md, without the compiler. For random types that contain ever
// larger versions of themselves, it computes from the declarations
// 1. the condition under which one type converts to another, and compares the answer with the types written out. "Yes" and "no"
//    must both be right, and if one of the types doesn't grow, there must always be an answer.
// 2. the code of a conversion: one function for each pair of declarations, which receives the conversions that depend on the type
//    arguments (`Passing`). It is compared with a conversion that goes by the types of each level. To show how often arguments are
//    needed, it also counts the different levels, and shares one function for each of them (`Levels`).
// Records aren't split by literals or missing properties. SHOW=undecided, endless or several prints these pairs.
// Usage: node 16-conditions.mjs [number of pairs] [seed] [guess], where `guess` takes the condition of the first round and has to fail
const [pairs = "20000", seed = "1", mode] = process.argv.slice(2);
let state = Math.imul(Number(seed) + 1, 0x9e3779b1) >>> 0;
function random(n) {
    state = state + 0x6d2b79f5 >>> 0;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) % n;
}
const pick = list => list[random(list.length)];
const MAX_SIZE = 60, MAX_PARTS = 40, MAX_ROUNDS = 60, MAX_LEVELS = 60;
class Undecided extends Error {}
/** The number of parts of a type, which can double on each level. */
const size = t =>
    t.size ??= (() => {
        let result = 1;
        map(t, part => (result += size(part), part));
        return result;
    })();

// Types. A parameter has a side, because the same declaration can be on both.
const parameter = (i, side = "") => ({ kind: "parameter", i, side }), base = name => ({ kind: "base", name });
const array = element => ({ kind: "array", element }), fn = (from, to) => ({ kind: "function", from, to });
const record = properties => ({ kind: "record", properties }), reference = (name, args) => ({ kind: "reference", name, args });
/** A union without repeated members, in the order in which they are written. */
function union(members) {
    const seen = new Map();
    for (const member of members.flatMap(t => t.kind === "union" ? t.members : [t])) if (!seen.has(print(member))) seen.set(print(member), member);
    return seen.size === 1 ? [...seen.values()][0] : { kind: "union", members: [...seen.values()] };
}
function print(t) {
    return t.text ??= {
        parameter: () => t.side + "ST"[t.i],
        base: () => t.name,
        array: () => `(${print(t.element)})[]`,
        function: () => `((x: ${print(t.from)}) => ${print(t.to)})`,
        reference: () => `${t.name}<${t.args.map(print).join(", ")}>`,
        union: () => `(${t.members.map(print).join(" | ")})`,
        record: () => `{ ${Object.entries(t.properties).map(([name, p]) => `${name}${p.optional ? "?" : ""}: ${print(p.type)}`).join("; ")} }`,
    }[t.kind]();
}
function map(t, f) {
    switch (t.kind) {
        case "array":
            return array(f(t.element));
        case "function":
            return fn(f(t.from), f(t.to));
        case "reference":
            return reference(t.name, t.args.map(f));
        case "union":
            return union(t.members.map(f));
        case "record":
            return record(Object.fromEntries(Object.entries(t.properties).map(([name, p]) => [name, { ...p, type: f(p.type) }])));
        default:
            return t;
    }
}
const fill = (t, get) => t.kind === "parameter" ? get(t) : map(t, part => fill(part, get));
const WIDER = { "'a'": "string", "3": "bigint" };
let declarations;

// Which parameters grow: those that a cycle of parameters reaches on which one is put inside of another type. A union alone puts
// it nowhere, because its members come from a finite set.
function findGrowing() {
    const edges = [];
    for (const [name, body] of Object.entries(declarations)) {
        (function visit(t) {
            if (t.kind === "reference") {
                t.args.forEach((arg, j) =>
                    (function find(part, isInside) {
                        if (part.kind === "parameter") edges.push({ from: name + part.i, to: t.name + j, isInside });
                        else map(part, inner => (find(inner, isInside || part.kind !== "union"), inner));
                    })(arg, false)
                );
            }
            map(t, part => (visit(part), part));
        })(body);
    }
    const reach = start => {
        const found = new Set([start]);
        for (const node of found) for (const e of edges) if (e.from === node) found.add(e.to);
        return found;
    };
    const growing = new Set();
    for (const e of edges) if (e.isInside && reach(e.to).has(e.from)) { for (const node of reach(e.to)) growing.add(node); }
    return growing;
}

// Conditions: a list of alternatives, each a sorted list of requirements, without alternatives that contain another one. This form
// is unique, so two conditions are the same if their texts are.
const YES = [[]], NO = [];
function simplify(alternatives) {
    const unique = [...new Map(alternatives.map(a => [a.join("&"), a])).values()].sort((a, b) => a.length - b.length);
    const result = [];
    for (const a of unique) if (!result.some(b => b.every(x => a.includes(x)))) result.push(a);
    if (result.length > MAX_PARTS) throw new Undecided();
    return result;
}
const or = (a, b) => simplify([...a, ...b]);
const and = (a, b) => simplify(a.flatMap(x => b.map(y => [...new Set([...x, ...y])].sort())));
const all = conditions => {
    let result = YES;
    for (const condition of conditions) if ((result = and(result, condition())).length === 0) return NO;
    return result;
};

/** The conditions of all pairs of declarations that a comparison meets. */
class Conditions {
    constructor(growing, isStrict = false) {
        this.growing = growing;
        this.isStrict = isStrict;
        this.pairs = new Map();
        this.requirements = new Map();
        this.isStable = true;
    }
    /** A use of a declaration: the arguments of parameters that don't grow belong to the declaration. */
    split(t, side) {
        const isGrowing = t.args.map((_, i) => this.growing.has(t.name + i));
        const key = `${t.name}<${t.args.map((arg, i) => isGrowing[i] ? "*" : print(arg)).join()}>`;
        const body = () => fill(declarations[t.name], p => isGrowing[p.i] ? parameter(p.i, side) : t.args[p.i]);
        return { key, body };
    }
    getPair(source, target) {
        const s = this.split(source, "s"), t = this.split(target, "t");
        const key = `${s.key} to ${t.key}`;
        let pair = this.pairs.get(key);
        if (!pair) {
            if (this.pairs.size > MAX_PARTS) throw new Undecided();
            this.pairs.set(key, pair = { key, source: s.body(), target: t.body(), condition: YES, uses: undefined });
            this.isStable = false;
        }
        return pair;
    }
    /** Fills the type arguments into a type that mentions the parameters of a pair. */
    fillUse(t, source, target) {
        return fill(t, p => (p.side === "s" ? source : target).args[p.i]);
    }
    compare(s, t) {
        if (print(s) === print(t)) return YES;
        if (this.isStrict && s.kind !== "union" && t.kind === "union") {
            // Requires more than necessary: one member has to take the source, for all type arguments. Then "yes" is still right.
            const distance = member => (member.kind === "parameter") !== (s.kind === "parameter") ? 2 : isClosed(member) !== isClosed(s) ? 1 : 0;
            for (const member of [...t.members].sort((a, b) => distance(a) - distance(b))) {
                const condition = this.compare(s, member);
                if (condition.length) return condition;
            }
            return NO;
        }
        if (s.kind === "parameter" || t.kind === "parameter") {
            if (size(s) + size(t) > MAX_SIZE) throw new Undecided();
            const text = `${print(s)} to ${print(t)}`;
            this.requirements.set(text, [s, t]);
            return [[text]];
        }
        if (s.kind === "union") return all(s.members.map(member => () => this.compare(member, t)));
        if (t.kind === "union") return t.members.reduce((result, member) => or(result, this.compare(s, member)), NO);
        if (s.kind === "reference" && t.kind === "reference") {
            let result = NO;
            for (const alternative of this.getPair(s, t).condition) {
                result = or(result, all(alternative.map(text => () => this.compare(...this.requirements.get(text).map(part => this.fillUse(part, s, t))))));
            }
            return result;
        }
        if (s.kind === "reference") return this.compare(fill(declarations[s.name], p => s.args[p.i]), t);
        if (t.kind === "reference") return this.compare(s, fill(declarations[t.name], p => t.args[p.i]));
        if (s.kind !== t.kind) return NO;
        switch (s.kind) {
            case "base":
                return s.name === t.name || WIDER[s.name] === t.name ? YES : NO;
            case "array":
                return this.compare(s.element, t.element);
            case "function":
                return all([() => this.compare(t.from, s.from), () => this.compare(s.to, t.to)]);
            case "record":
                return all(
                    Object.entries(t.properties).map(([name, p]) => () => {
                        const own = s.properties[name];
                        return !own ? p.optional ? YES : NO : own.optional && !p.optional ? NO : this.compare(own.type, p.type);
                    }),
                );
        }
    }
    /** Each round looks one level deeper. If it changes nothing, no further level does. */
    solve(source, target) {
        for (let round = 0; round < MAX_ROUNDS; round++) {
            this.isStable = true;
            const answer = this.compare(source, target);
            // A difference on the first levels stays one, whatever is below.
            if (answer.length === 0) return { answer: false, round };
            const next = [...this.pairs.values()].map(pair => [pair, this.compare(pair.source, pair.target)]);
            for (const [pair, condition] of next) {
                if (JSON.stringify(condition) !== JSON.stringify(pair.condition)) this.isStable = false;
                pair.condition = condition;
            }
            if (this.requirements.size > 4 * MAX_PARTS) throw new Undecided();
            if (this.isStable || mode === "guess") return { answer: answer.length !== 0, round };
        }
        throw new Undecided();
    }
}

let steps;
/** Whether no difference is found within some levels of the types that are written out. Returns null if this takes too long. */
function converts(s, t, levels) {
    if (--steps < 0 || size(s) + size(t) > 2000) return null;
    if (levels === 0 || print(s) === print(t)) return true;
    const every = (parts, f) => {
        for (const part of parts) {
            const result = f(part);
            if (!result) return result;
        }
        return true;
    };
    if (s.kind === "union") return every(s.members, member => converts(member, t, levels));
    if (t.kind === "union") {
        for (const member of t.members) {
            const result = converts(s, member, levels);
            if (result !== false) return result;
        }
        return false;
    }
    if (s.kind === "reference") return converts(fill(declarations[s.name], p => s.args[p.i]), t, levels - 1);
    if (t.kind === "reference") return converts(s, fill(declarations[t.name], p => t.args[p.i]), levels);
    if (s.kind !== t.kind) return false;
    switch (s.kind) {
        case "base":
            return s.name === t.name || WIDER[s.name] === t.name;
        case "array":
            return converts(s.element, t.element, levels);
        case "function":
            return every([[t.from, s.from], [s.to, t.to]], ([a, b]) => converts(a, b, levels));
        case "record":
            return every(Object.entries(t.properties), ([name, p]) => {
                const own = s.properties[name];
                return own ? (p.optional || !own.optional) && converts(own.type, p.type, levels) : p.optional === true;
            });
    }
}

// Conversions. A record that is a member of a union with `null` is the only one there, unless a parameter is, too.
const isClosed = t =>
    t.closed ??= t.kind !== "parameter" && (() => {
        let result = true;
        map(t, part => (result &&= isClosed(part), part));
        return result;
    })();
class Levels {
    constructor(conditions) {
        this.conditions = conditions;
        this.relevant = new Map(); // For each pair of declarations, the conversions of type arguments that its code can depend on
        this.codes = new Map();
    }
    /** The first member that takes a type, or undefined if this depends on the type arguments. */
    choose(s, t) {
        const candidates = [];
        for (const member of t.members) {
            const condition = this.conditions.compare(s, member);
            if (condition.length) candidates.push(member);
            if (condition.length && condition[0].length === 0) break;
        }
        // The conversion is allowed, so a single candidate takes the source.
        return candidates.length === 1 ? candidates[0] : undefined;
    }
    /** Calls a function for each part of a conversion that depends on the type arguments, and for each use of declarations. */
    visit(s, t, onOpen, onUse) {
        if (print(s) === print(t) && isClosed(s)) return;
        if (s.kind === "parameter" || t.kind === "parameter") return onOpen(s, t);
        if (s.kind === "union") return s.members.forEach(member => this.visit(member, t, onOpen, onUse));
        if (t.kind === "union") {
            const member = this.choose(s, t);
            return member ? this.visit(s, member, onOpen, onUse) : onOpen(s, t);
        }
        if (s.kind === "reference" && t.kind === "reference") return onUse(s, t);
        if (s.kind === "reference") return this.visit(fill(declarations[s.name], p => s.args[p.i]), t, onOpen, onUse);
        if (t.kind === "reference") return this.visit(s, fill(declarations[t.name], p => t.args[p.i]), onOpen, onUse);
        if (s.kind === "array") return this.visit(s.element, t.element, onOpen, onUse);
        if (s.kind === "record") { for (const [name, p] of Object.entries(t.properties)) if (s.properties[name]) this.visit(s.properties[name].type, p.type, onOpen, onUse); }
    }
    /** Collects what the code of each pair of declarations can depend on, also through the levels below it. */
    collect(source, target) {
        for (let changed = true; changed;) {
            changed = false;
            const add = (key, s, t) => {
                const parts = this.relevant.get(key), text = `${print(s)} to ${print(t)}`;
                if (parts.has(text)) return;
                if (parts.size >= MAX_PARTS) throw new Undecided();
                parts.set(text, [s, t]);
                changed = true;
            };
            const look = (key, s, t) => {
                const onOpen = (a, b) => add(key, a, b);
                const onUse = (a, b) => {
                    const pair = this.conditions.getPair(a, b);
                    if (!this.relevant.has(pair.key)) {
                        this.relevant.set(pair.key, new Map());
                        changed = true;
                    }
                    for (const parts of [...this.relevant.get(pair.key).values()]) this.visit(...parts.map(part => this.conditions.fillUse(part, a, b)), onOpen, onUse);
                };
                this.visit(s, t, onOpen, onUse);
            };
            if (!this.relevant.has("")) this.relevant.set("", new Map());
            look("", source, target);
            for (const pair of [...this.conditions.pairs.values()]) if (this.relevant.has(pair.key)) look(pair.key, pair.source, pair.target);
        }
    }
    /** The code of a conversion without type parameters, as a text. "" changes nothing. */
    code(s, t) {
        if (size(s) + size(t) > 2000) throw new Undecided();
        if (print(s) === print(t)) return "";
        if (s.kind === "union") {
            const codes = s.members.map(member => this.code(member, t));
            return codes.some(code => code) ? `union(${codes.join()})` : "";
        }
        if (t.kind === "union") return this.code(s, this.choose(s, t));
        if (s.kind === "reference" && t.kind === "reference") return this.level(s, t);
        if (s.kind === "reference") return this.code(fill(declarations[s.name], p => s.args[p.i]), t);
        if (t.kind === "reference") return this.code(s, fill(declarations[t.name], p => t.args[p.i]));
        if (s.kind === "array") {
            const code = this.code(s.element, t.element);
            return code && `array(${code})`;
        }
        if (s.kind === "record") {
            const names = Object.keys(s.properties).filter(name => t.properties[name]);
            const codes = names.map(name => this.code(s.properties[name].type, t.properties[name].type));
            return names.length < Object.keys(s.properties).length || codes.some(code => code) ? `{${names.map((name, i) => `${name}:${codes[i]}`).join()}}` : "";
        }
        return "";
    }
    /** Which level a use of two declarations is: the same one if the codes that it can depend on are the same. */
    level(s, t) {
        const pair = this.conditions.getPair(s, t);
        const key = `${pair.key} [${[...this.relevant.get(pair.key).values()].map(parts => this.code(...parts.map(part => this.conditions.fillUse(part, s, t)))).join("; ")}]`;
        if (!this.codes.has(key)) {
            if (this.codes.size >= MAX_LEVELS) throw new Undecided();
            // The first use that is met stands for all others.
            this.codes.set(key, { source: s, target: t });
            this.visit(fill(declarations[s.name], p => s.args[p.i]), fill(declarations[t.name], p => t.args[p.i]), () => {}, (a, b) => this.level(a, b));
        }
        return key;
    }
    /** Converts a value. With `shares`, a level is replaced by the first one with the same code. */
    convert(v, s, t, shares) {
        if (print(s) === print(t) || shares && this.code(s, t) === "") return v;
        if (s.kind === "union") return this.convert(v, s.members.find(member => (v === null) === (member.kind === "base" && member.name === "null")), t, shares);
        if (t.kind === "union") return this.convert(v, s, this.choose(s, t), shares);
        if (shares && s.kind === "reference" && t.kind === "reference") ({ source: s, target: t } = this.codes.get(this.level(s, t)));
        if (s.kind === "reference") return this.convert(v, fill(declarations[s.name], p => s.args[p.i]), t.kind === "reference" ? fill(declarations[t.name], p => t.args[p.i]) : t, shares);
        if (t.kind === "reference") return this.convert(v, s, fill(declarations[t.name], p => t.args[p.i]), shares);
        if (s.kind === "array") return v.map(element => this.convert(element, s.element, t.element, shares));
        if (s.kind === "record") return Object.fromEntries(Object.keys(t.properties).filter(name => name in v).map(name => [name, this.convert(v[name], s.properties[name].type, t.properties[name].type, shares)]));
        return v;
    }
}

/**
 * Converts with one function for each pair of declarations, which receives the conversions that depend on the type arguments, and
 * passes larger ones to itself. A conversion is a function, or undefined if it changes nothing.
 */
class Passing extends Levels {
    functions = new Map();
    /** The conversion from one type to another. `received` has those of the types that mention a parameter. */
    build(s, t, received) {
        if (print(s) === print(t) && isClosed(s)) return undefined;
        const open = `${print(s)} to ${print(t)}`;
        if (received.has(open)) return received.get(open);
        if (s.kind === "parameter" || t.kind === "parameter") throw new Error(`${open} wasn't passed`);
        if (s.kind === "union") {
            const parts = s.members.map(member => this.build(member, t, received));
            const isNull = s.members.map(member => member.kind === "base" && member.name === "null");
            return parts.some(part => part) ? v => (parts[isNull.indexOf(v === null)] ?? (v => v))(v) : undefined;
        }
        if (t.kind === "union") {
            const member = this.choose(s, t);
            if (!member) throw new Error(`${open} wasn't passed`);
            return this.build(s, member, received);
        }
        if (s.kind === "reference" && t.kind === "reference") return this.call(s, t, received);
        if (s.kind === "reference") return this.build(fill(declarations[s.name], p => s.args[p.i]), t, received);
        if (t.kind === "reference") return this.build(s, fill(declarations[t.name], p => t.args[p.i]), received);
        if (s.kind === "array") {
            const element = this.build(s.element, t.element, received);
            return element && (v => v.map(element));
        }
        if (s.kind === "record") {
            const names = Object.keys(t.properties).filter(name => s.properties[name]);
            const parts = names.map(name => this.build(s.properties[name].type, t.properties[name].type, received));
            if (names.length === Object.keys(s.properties).length && !parts.some(part => part)) return undefined;
            return v => Object.fromEntries(names.flatMap((name, i) => name in v ? [[name, parts[i] ? parts[i](v[name]) : v[name]]] : []));
        }
        return undefined;
    }
    /** Only what the function needs is passed, and only when a value is converted, because it can be larger on each level. */
    call(s, t, received) {
        const pair = this.conditions.getPair(s, t);
        const needed = this.relevant.get(pair.key);
        let convert = this.functions.get(pair.key);
        if (!convert) this.functions.set(pair.key, convert = (v, ...args) => (this.build(pair.source, pair.target, new Map([...needed.keys()].map((key, i) => [key, args[i]]))) ?? (v => v))(v));
        return v => convert(v, ...[...needed.values()].map(parts => this.build(...parts.map(part => this.conditions.fillUse(part, s, t)), received)));
    }
}
function value(t, levels) {
    switch (t.kind) {
        case "base":
            return t.name === "null" ? null : WIDER[t.name] || t.name === "string" ? pick(["a", "b"]) : random(9);
        case "array":
            return Array.from({ length: pick([0, 1, 1, 2]) }, () => value(t.element, levels));
        case "union":
            return value(pick(t.members), levels);
        case "reference":
            return value(fill(declarations[t.name], p => t.args[p.i]), levels - 1);
        case "record":
            return Object.fromEntries(Object.entries(t.properties).filter(([, p]) => !p.optional || levels > 0 && random(5)).map(([name, p]) => [name, value(p.type, levels)]));
    }
}

// Generator
const S = parameter(0), T = parameter(1), NULL = base("null");
let hasFunctions;
const leaf = () => pick([S, S, T, base("string"), base("bigint"), base("'a'")]);
const wrap = t =>
    pick([
        () => t,
        () => array(t),
        () => record({ i: { type: t } }),
        () => union([NULL, record({ i: { type: t } })]),
        () => union([NULL, array(t)]),
        ...hasFunctions ? [() => fn(t, base("string")), () => fn(base("string"), t), () => fn(fn(t, base("bigint")), base("bigint")), () => union([t, record({ i: { type: leaf() } })]), () => union([record({ i: { type: t } }), leaf()])] : [],
    ])();
const widen = t => t.kind === "base" && WIDER[t.name] && random(2) ? base(WIDER[t.name]) : t;
const change = t => random(8) ? widen(t) : wrap(leaf());
function generate(isFlat) {
    declarations = {};
    const same = () => pick([[S, T], [T, S], [T, T]]);
    const nested = () => random(3) ? pick([[wrap(S), T], [wrap(S), wrap(T)], [wrap(T), S], [T, wrap(T)]]) : same();
    const source = { v: { type: wrap(leaf()) }, n: { optional: true, type: reference(pick(["A", "A", "B"]), nested()) } };
    if (random(2)) source.w = { type: wrap(leaf()) };
    if (random(2)) source.m = { optional: true, type: reference(pick(["A", "B"]), nested()) };
    const target = {};
    for (const [name, p] of Object.entries(source)) {
        if (name !== "n" && !random(5)) continue;
        target[name] = { optional: p.optional, type: p.type.kind === "reference" ? reference(pick(["A", "B", "B", "B"]), random(8) ? p.type.args : nested()) : change(p.type) };
    }
    if (isFlat) {
        // The target has finitely many parts, some of which contain themselves.
        const all = () => pick([base("string"), base("bigint"), base("'a'"), reference("L", []), reference("L", [])]);
        for (const p of Object.values(target)) p.type = p.type.kind === "reference" ? reference("B", [all(), all()].map((t, i) => random(3) ? pick([S, T]) : t)) : p.type;
        const list = () => pick([array(reference("L", [])), base("string"), base("bigint"), NULL, record({ i: { type: reference("L", []) } }), ...hasFunctions ? [fn(base("'a'"), reference("L", []))] : []]);
        // A declaration is a record here, so the union is inside of it.
        declarations.L = record({ i: { type: union([list(), list(), list(), array(reference("L", []))]) } });
    }
    declarations.A = record(source);
    declarations.B = record(target);
    const argument = () => pick([base("'a'"), base("3"), base("string"), record({ p: { type: base("'a'") } }), record({ p: { type: base("'a'") }, q: { type: base("3") } }), record({ p: { type: base("'a'") }, q: { type: base("3") } })]);
    const args = [argument(), argument()];
    const wider = random(6) ? t => t.kind === "record" ? record(Object.fromEntries(Object.entries(t.properties).filter(([name]) => name === "p" || random(2)).map(([name, p]) => [name, { type: widen(p.type) }]))) : widen(t) : argument;
    return [reference("A", args), reference("B", args.map(wider))];
}

const count = { failed: 0, passed: 0, functions: 0, arguments: 0, strict: 0, yes: 0, no: 0, undecided: 0, grows: 0, unknown: 0, rounds: 0, flat: 0, conversions: 0, nothing: 0, steady: 0, several: 0, endless: 0, values: 0 };
const show = (source, target) => `${Object.entries(declarations).map(([name, body]) => `type ${name}<S, T> = ${print(body)};`).join("\n")}\n${print(source)} to ${print(target)}`;
function fail(message, source, target) {
    console.log(`${show(source, target)}\n    ${message}`);
    process.exit(1);
}
for (let i = 0; i < Number(pairs); i++) {
    hasFunctions = i % 2 === 0;
    const isFlat = i % 4 < 2 && random(2) === 0;
    const [source, target] = generate(isFlat);
    const growing = findGrowing();
    if (growing.size) count.grows++;
    const oneGrows = !growing.has("B0") && !growing.has("B1") && !JSON.stringify(declarations.B).includes(`"name":"A"`);
    if (oneGrows) count.flat++;
    let conditions, result;
    for (const isStrict of [false, true]) {
        conditions = new Conditions(growing, isStrict);
        try {
            result = conditions.solve(source, target);
            if (isStrict && !result.answer) result = undefined;
            if (isStrict && result) count.strict++;
            if (result) break;
        }
        catch (e) {
            if (!(e instanceof Undecided)) throw e;
        }
    }
    if (!result) {
        if (oneGrows) fail("is undecided, although one type doesn't grow", source, target);
        count.undecided++;
        if (process.env.SHOW === "undecided") console.log(show(source, target));
        continue;
    }
    count[result.answer ? "yes" : "no"]++;
    count.rounds = Math.max(count.rounds, result.round);
    steps = 20_000;
    let expected = converts(source, target, 14);
    if (expected === null) count.unknown++;
    else if (expected !== result.answer) fail(`the condition says ${result.answer}, but the types ${expected ? "don't differ" : "differ"}`, source, target);
    if (!result.answer || hasFunctions || mode) continue;
    count.conversions++;
    const levels = new Passing(conditions);
    try {
        levels.collect(source, target);
    }
    catch (e) {
        if (!(e instanceof Undecided)) throw e;
        count.failed++;
        if (process.env.SHOW === "failed") console.log(show(source, target));
        continue;
    }
    for (let j = 0; j < 5; j++) {
        const v = value(source, 6);
        const byType = JSON.stringify(levels.convert(v, source, target, false)), passed = JSON.stringify((levels.build(source, target, new Map()) ?? (v => v))(v));
        if (byType !== passed) fail(`${JSON.stringify(v)} becomes ${byType} by its types, but ${passed} with conversions as arguments`, source, target);
        count.passed++;
    }
    count.functions = Math.max(count.functions, levels.functions.size);
    count.arguments = Math.max(count.arguments, ...[...levels.relevant.values()].map(parts => parts.size));
    try {
        levels.level(source, target);
    }
    catch (e) {
        if (!(e instanceof Undecided)) throw e;
        count.endless++;
        if (process.env.SHOW === "endless") console.log(show(source, target));
        continue;
    }
    const names = [...levels.codes.keys()].map(key => key.replace(/ \[[^]*/, ""));
    const isSteady = new Set(names).size === names.length;
    count[isSteady ? "steady" : "several"]++;
    if (!isSteady && process.env.SHOW === "several") console.log(`${show(source, target)}\n    ${[...levels.codes.keys()].join("\n    ")}`);
    for (let j = 0; j < 5; j++) {
        const v = value(source, 6);
        count.values++;
        const byLevel = JSON.stringify(levels.convert(v, source, target, false)), shared = JSON.stringify(levels.convert(v, source, target, true));
        if (byLevel !== shared) fail(`${JSON.stringify(v)} becomes ${byLevel} by its types, but ${shared} by the shared levels`, source, target);
    }
}
console.log(`${pairs} pairs, ${count.grows} with a type that grows: ${count.yes} convert, ${count.no} don't, ${count.undecided} undecided (${count.strict} convert only by a stricter condition), at most ${count.rounds} rounds, ${count.unknown} too large to write out`);
console.log(`${count.flat} with a target that doesn't grow: all decided`);
console.log(`${count.conversions} conversions: ${count.steady} with one function for each pair of declarations, ${count.several} with several, ${count.endless} endless; ${count.values} values`);
console.log(`With conversions as arguments: ${count.failed} conversions fail, ${count.passed} values, at most ${count.functions} functions with ${count.arguments} arguments`);
