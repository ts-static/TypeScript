// Writes random programs from ordinary expressions, and compares each exported value with its type in the `.d.ts` file (ticket 52).
// It follows "Typing" in the type theory, and uses no code that the compiler emits for `match`, so that a bug there can't hide itself.
//
// A program has constants and functions, half of them generic. It grows in rounds: the compiler says which types the steps so far
// have, and the next steps use values of these types. A step with an error is left out, together with the steps that use it. A
// function returns the results of all its steps, so the type of a call shows the type of each step.
//
// A value has a false type if a property is undeclared, missing, or present and `undefined` where it is optional, if an array has a
// hole, or if it is another primitive, literal or class. Functions can't be compared, so programs call them. A `TypeError` is also a
// false type, because it can't happen in a program whose types are true. A thrown `RangeError` comes from `bigint`, and is allowed.
//
// Usage: node 18-exported-values.mjs <tsc binary> [seed] [programs]
// ONLY=<program> runs one program. SHOW=1 prints all programs with their values, WRONG=<n> up to n wrong programs, ERRORS=<code> the steps
// with this error, and TABLE=1 how often each kind of expression occurs. KIND=<kind> looks only at expressions of this kind. KEEP=1
// keeps the files. KNOWN=<tickets> generates the programs that find known bugs. `check` as seed only tests the comparison itself.
import { spawnSync } from "node:child_process";
import {
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    join,
    resolve,
} from "node:path";
import { pathToFileURL } from "node:url";
const [, , binary, seed0 = "1", N = "100"] = process.argv;
if (!binary) throw new Error("Usage: node 18-exported-values.mjs <tsc binary> [seed] [programs]");
const { SHOW, ONLY, KEEP, ERRORS, KIND, TABLE, WRONG = "4", KNOWN = "" } = process.env;
/** Whether to leave out programs that find a known bug, by its ticket. KNOWN=153,155 generates them. */
const isLeftOut = ticket => !KNOWN.split(",").includes(ticket);

// Types, as nodes that never change
const named = name => ({ k: "named", name });
const literal = (kind, value) => ({ k: "literal", kind, value });
const array = type => ({ k: "array", type });
const [string, double, bigint, decimal, boolean, nothing, missing, never, error] = ["string", "double", "bigint", "decimal", "boolean", "null", "undefined", "never", "Error"].map(named);
/** `props` maps each name to { type, optional }. `index` is the type of the entries of a dictionary. */
const record = (props, index) => ({ k: "record", props: Object.assign(Object.create(null), props), index });
const prop = (type, optional = false) => ({ type, optional });
const element = (type, optional = false, rest = false) => ({ type, optional, rest });
const tuple = elements => ({ k: "tuple", elements });
const union = (...types) => {
    const all = types.flatMap(t => t.k === "union" ? t.types : t === never ? [] : [t]);
    const seen = new Set();
    const distinct = all.filter(t => !seen.has(print(t)) && seen.add(print(t)));
    return distinct.length === 0 ? never : distinct.length === 1 ? distinct[0] : { k: "union", types: distinct };
};
const printKey = key => /^[A-Za-z_]\w*$/.test(key) ? key : JSON.stringify(key);
const print = t => {
    switch (t.k) {
        case "named":
        case "param":
            return t.name;
        case "literal":
            return t.kind === "string" ? JSON.stringify(t.value) : t.value;
        case "array":
            return `(${print(t.type)})[]`;
        case "tuple":
            return `[${t.elements.map(e => e.rest ? `...${print(e.type)}` : e.optional ? `(${print(e.type)})?` : print(e.type)).join(", ")}]`;
        case "record": {
            const parts = Object.entries(t.props).map(([key, p]) => `${printKey(key)}${p.optional ? "?" : ""}: ${print(p.type)}`);
            if (t.index) parts.push(`[key: string]: ${print(t.index)}`);
            return parts.length ? `{ ${parts.join("; ")} }` : "{}";
        }
        case "union":
            return `(${t.types.map(print).join(" | ")})`;
        case "and":
            return `(${t.types.map(print).join(" & ")})`;
        case "function": {
            const parameters = t.parameters.map(p => `${p.rest ? "..." : ""}${p.name}${p.optional ? "?" : ""}: ${print(p.type)}`);
            const generics = t.generics.map(p => p.name + (p.bound ? ` extends ${print(p.bound)}` : ""));
            return `(${generics.length ? `<${generics.join(", ")}>` : ""}(${parameters.join(", ")}) => ${print(t.result)})`;
        }
        case "ref":
            return t.name + (t.args.length ? `<${t.args.map(print).join(", ")}>` : "");
        case "keyof":
            return `(keyof ${print(t.type)})`;
        case "access":
            return `(${print(t.type)})[${print(t.key)}]`;
        case "mapped":
            return `{ [${t.name} in ${print(t.keys)}${t.as ? ` as ${print(t.as)}` : ""}]${t.modifier}: ${print(t.type)} }`;
        case "conditional":
            return `(${t.arg ? print(t.arg) : print(t.check)} extends ${print(t.target)} ? ${print(t.yes)} : ${print(t.no)})`;
        case "template":
            return "`" + t.texts.map((text, i) => text + (i < t.types.length ? "${" + print(t.types[i]) + "}" : "")).join("") + "`";
    }
    throw new Error(`Unknown type ${t.k}`);
};

/** A type that this file can't read or work out. The value isn't compared then, but it is counted. */
class Unsupported extends Error {}

/** Reads the declarations of a `.d.ts` file. */
const parseDeclarations = text => {
    let at = 0;
    const fail = what => {
        throw new Unsupported(`${what} at ${text.slice(at, at + 60)}`);
    };
    const space = /\s*/y, word = /[A-Za-z_$][\w$]*/y, number = /-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/y, quoted = /"(?:[^"\\]|\\.)*"/y;
    const skip = () => {
        space.lastIndex = at;
        at += space.exec(text)[0].length;
    };
    const take = regex => {
        skip();
        regex.lastIndex = at;
        const m = regex.exec(text);
        if (m) at += m[0].length;
        return m?.[0];
    };
    const peek = s => (skip(), text.startsWith(s, at) && !(/\w$/.test(s) && /[\w$]/.test(text[at + s.length] ?? "")));
    const eat = s => peek(s) && (at += s.length, true);
    const expect = s => eat(s) || fail(`Expected ${s}`);
    let generics = new Map();
    const withGenerics = f => {
        const outer = generics;
        generics = new Map(outer);
        const list = [];
        if (eat("<")) {
            do {
                const name = take(word), p = { k: "param", name, bound: undefined };
                generics.set(name, p);
                list.push(p);
                if (eat("extends")) p.bound = type();
            }
            while (eat(","));
            expect(">");
        }
        const result = f(list);
        generics = outer;
        return result;
    };
    const parameters = () => {
        expect("(");
        const list = [];
        while (!eat(")")) {
            const rest = eat("...");
            const start = at;
            let name = take(word);
            if (!name) {
                // A pattern, which has no name
                let depth = 0;
                do {
                    if ("{[".includes(text[at])) depth++;
                    if ("}]".includes(text[at])) depth--;
                    at++;
                }
                while (depth);
                name = `p${start}`;
            }
            const optional = eat("?");
            expect(":");
            list.push({ name, type: type(), optional, rest });
            eat(",");
        }
        return list;
    };
    const isFunction = () => {
        if (peek("<")) return true;
        if (!peek("(")) return false;
        return /^\(\s*(?:\)|\.\.\.|\w+\??:|[{[][^()]*?[}\]]\??:)/.test(text.slice(at, at + 2000));
    };
    const type = () => {
        if (isFunction()) {
            return withGenerics(list => {
                const p = parameters();
                expect("=>");
                return { k: "function", generics: list, parameters: p, result: type() };
            });
        }
        const check = unionType();
        if (!eat("extends")) return check;
        const target = unionType();
        expect("?");
        const yes = type();
        expect(":");
        return { k: "conditional", check, target, yes, no: type() };
    };
    const unionType = () => {
        eat("|");
        const types = [intersection()];
        while (eat("|")) types.push(intersection());
        // Not simplified, because the declared order and duplicates don't matter for a comparison
        return types.length === 1 ? types[0] : { k: "union", types };
    };
    const intersection = () => {
        const types = [postfix()];
        while (eat("&")) types.push(postfix());
        return types.length === 1 ? types[0] : { k: "and", types };
    };
    const postfix = () => {
        if (eat("keyof")) return { k: "keyof", type: postfix() };
        if (eat("readonly")) return postfix();
        let t = primary();
        while (skip(), text[at] === "[" && !/^\[\w+:|^\[\w+ in /.test(text.slice(at, at + 40))) {
            at++;
            if (eat("]")) t = array(t);
            else {
                t = { k: "access", type: t, key: type() };
                expect("]");
            }
        }
        return t;
    };
    const primary = () => {
        if (isFunction()) return type();
        if (eat("(")) {
            const t = type();
            expect(")");
            return t;
        }
        if (peek("{")) return object();
        if (eat("[")) {
            const elements = [];
            while (!eat("]")) {
                const rest = eat("...");
                const name = /^\s*\w+\??:/.exec(text.slice(at, at + 60));
                let optional = false;
                if (name) {
                    at += name[0].length;
                    optional = name[0].includes("?");
                }
                const t = type();
                elements.push(element(t, eat("?") || optional, rest));
                eat(",");
            }
            return tuple(elements);
        }
        if (peek("`")) {
            at++;
            const texts = [""], types = [];
            while (text[at] !== "`") {
                if (text.startsWith("${", at)) {
                    at += 2;
                    types.push(type());
                    expect("}");
                    texts.push("");
                }
                else {
                    if (text[at] === "\\") at++;
                    texts[texts.length - 1] += text[at++];
                }
            }
            at++;
            return { k: "template", texts, types };
        }
        const s = take(quoted);
        if (s) return literal("string", JSON.parse(s));
        const n = take(number);
        if (n) return literal(/^-?\d+$/.test(n) ? "bigint" : "double", n);
        const name = take(word);
        if (!name) fail("Unknown type");
        if (name === "true" || name === "false") return literal("boolean", name);
        if (["typeof", "unique", "infer", "any", "unknown", "asserts", "this"].includes(name)) fail(`Unsupported ${name}`);
        if (generics.has(name)) return generics.get(name);
        const args = [];
        if (eat("<")) {
            do args.push(type());
            while (eat(","));
            expect(">");
        }
        return { string, double, bigint, decimal, boolean, null: nothing, undefined: missing, void: missing, never, Error: error }[name] ?? { k: "ref", name, args };
    };
    const object = () => {
        expect("{");
        const props = Object.create(null);
        let index;
        while (!eat("}")) {
            eat("readonly");
            if (peek("[")) {
                const m = /^\[(\w+)( in |: )/.exec(text.slice(at, at + 60)) ?? fail("Unknown key");
                at += m[0].length;
                if (m[2] === " in ") {
                    const outer = generics;
                    generics = new Map(outer).set(m[1], { k: "param", name: m[1] });
                    const keys = type();
                    const as = eat("as") ? type() : undefined;
                    expect("]");
                    const modifier = eat("-?") ? "-?" : eat("?") || eat("+?") ? "?" : "";
                    expect(":");
                    const t = type();
                    eat(";");
                    expect("}");
                    generics = outer;
                    return { k: "mapped", name: m[1], keys, as, modifier, type: t };
                }
                const key = type();
                if (key !== string) fail("Unsupported key");
                expect("]");
                expect(":");
                index = type();
            }
            else {
                const s = take(quoted);
                const name = s ? JSON.parse(s) : take(word) ?? fail("Unknown property");
                const optional = eat("?");
                if (peek("(")) fail("Unsupported method");
                expect(":");
                props[name] = prop(type(), optional);
            }
            eat(";") || eat(",");
        }
        return record(props, index);
    };
    const aliases = new Map(), values = new Map(), classes = new Map();
    while (skip(), at < text.length) {
        const start = at;
        eat("export");
        eat("declare");
        if (eat("type")) {
            const name = take(word);
            withGenerics(list => {
                expect("=");
                aliases.set(name, { generics: list, type: type() });
            });
        }
        else if (eat("const")) {
            const name = take(word);
            try {
                values.set(name, eat("=") ? primary() : (expect(":"), type()));
            }
            catch (e) {
                if (!(e instanceof Unsupported)) throw e;
                values.set(name, e);
                // Continues with the next declaration.
                const next = text.indexOf("\nexport ", at);
                at = next < 0 ? text.length : next;
                generics = new Map();
                continue;
            }
        }
        else if (eat("class")) {
            const name = take(word), fields = {};
            expect("{");
            while (!eat("}")) {
                if (eat("constructor")) parameters();
                else {
                    eat("readonly");
                    const field = take(word);
                    expect(":");
                    fields[field] = prop(type());
                }
                eat(";");
            }
            classes.set(name, record(fields));
        }
        else if (eat("{")) expect("}");
        else {
            at = start;
            fail("Unknown declaration");
        }
        eat(";");
    }
    return { aliases, values, classes };
};

/** Replaces type parameters. `types` maps their names. */
const fill = (t, types) => {
    const f = part => fill(part, types);
    switch (t.k) {
        case "param":
            return types.get(t.name) ?? t;
        case "array":
            return array(f(t.type));
        case "tuple":
            return tuple(t.elements.map(e => ({ ...e, type: f(e.type) })));
        case "record":
            return record(Object.fromEntries(Object.entries(t.props).map(([key, p]) => [key, prop(f(p.type), p.optional)])), t.index && f(t.index));
        case "union":
        case "and":
            return { k: t.k, types: t.types.map(f) };
        case "function": {
            const inner = new Map(types);
            for (const p of t.generics) inner.delete(p.name);
            return { ...t, parameters: t.parameters.map(p => ({ ...p, type: fill(p.type, inner) })), result: fill(t.result, inner) };
        }
        case "ref":
            return { ...t, args: t.args.map(f) };
        case "keyof":
            return { ...t, type: f(t.type) };
        case "access":
            return { ...t, type: f(t.type), key: f(t.key) };
        case "mapped":
            return { ...t, keys: f(t.keys), as: t.as && f(t.as), type: f(t.type) };
        case "conditional": {
            // The branches mean one member of the argument, so it is filled in later.
            const name = t.check.k === "param" && t.check.name;
            const inner = new Map(types);
            if (name) inner.delete(name);
            const g = part => fill(part, inner);
            const arg = t.arg ? f(t.arg) : name && types.get(name);
            return { ...t, arg, check: name ? t.check : f(t.check), target: g(t.target), yes: g(t.yes), no: g(t.no) };
        }
        case "template":
            return { ...t, types: t.types.map(f) };
    }
    return t;
};
const members = t => t.k === "union" ? t.types : [t];
/**
 * Works out what a type is, without the types inside of it. The result is a `named`, `literal`, `array`, `tuple`, `record`,
 * `function`, `template`, `param`, or a union of these.
 */
const work = (t, aliases, depth = 0) => {
    if (depth > 60) throw new Unsupported("Too deep");
    const again = part => work(part, aliases, depth + 1);
    /** The same for each member of a union. */
    const each = (part, f) => join2(members(again(part)).map(f));
    const join2 = types => {
        const all = types.flatMap(members).filter(m => m !== never);
        return all.length === 0 ? never : all.length === 1 ? all[0] : { k: "union", types: all };
    };
    switch (t.k) {
        case "union":
            return join2(t.types.map(again));
        case "ref": {
            if (t.name === "Omit") {
                const [from, key] = t.args;
                const isLeft = (name, type) => members(again(key)).some(m => m === type || m.k === "literal" && type === undefined && m.value === name || m === string);
                return each(from, m => {
                    if (m.k === "param") throw new Unsupported("Omit of a parameter");
                    if (m.k !== "record") return m;
                    const props = Object.fromEntries(Object.entries(m.props).filter(([name]) => !isLeft(name)));
                    return record(props, m.index && !members(again(key)).includes(string) ? m.index : undefined);
                });
            }
            if (t.name === "Unmatched") {
                const [from, target] = t.args;
                const ruledOut = members(again(target));
                if (!ruledOut.every(m => m === nothing || m === missing || m.k === "literal")) throw new Unsupported("Unmatched");
                return each(from, m => {
                    if (m.k === "param") throw new Unsupported("Unmatched of a parameter");
                    return ruledOut.some(r => print(r) === print(m)) ? never : m;
                });
            }
            const alias = aliases.get(t.name);
            if (alias) return again(fill(alias.type, new Map(alias.generics.map((p, i) => [p.name, t.args[i]]))));
            // A class
            return named(t.name);
        }
        case "and": {
            const both = (a, b) => {
                if (print(a) === print(b)) return a;
                if (a.k === "record" && b.k === "record") {
                    const props = {};
                    for (const key of new Set([...Object.keys(a.props), ...Object.keys(b.props)])) {
                        const p = a.props[key], q = b.props[key];
                        const types = [p?.type ?? a.index, q?.type ?? b.index].filter(Boolean);
                        props[key] = prop(types.length === 1 ? types[0] : { k: "and", types }, (p?.optional ?? true) && (q?.optional ?? true));
                    }
                    const index = a.index && b.index ? { k: "and", types: [a.index, b.index] } : a.index ?? b.index;
                    return record(props, index);
                }
                const [l, other] = a.k === "literal" ? [a, b] : [b, a];
                if (l.k === "literal" && other === kindTypes[l.kind]) return l;
                if (a.k === "param" || b.k === "param" || a.k === "function" && b.k === "function" || a.k === "template" || b.k === "template") throw new Unsupported("Intersection");
                if (a.k === "array" && b.k === "array") return array({ k: "and", types: [a.type, b.type] });
                if (["array", "tuple"].includes(a.k) && ["array", "tuple"].includes(b.k)) throw new Unsupported("Intersection of lists");
                return never;
            };
            return t.types.map(again).reduce((a, b) => join2(members(a).flatMap(x => members(b).map(y => both(x, y)))));
        }
        case "keyof": {
            const keys = members(again(t.type)).map(m => {
                if (m.k === "param") throw new Unsupported("keyof a parameter");
                return m.k !== "record" ? [] : m.index ? [string] : Object.keys(m.props).map(key => literal("string", key));
            });
            const common = keys.reduce((a, b) => a.includes(string) ? b : b.includes(string) ? a : a.filter(x => b.some(y => x.value === y.value)));
            return join2(common);
        }
        case "access": {
            const keys = members(again(t.key));
            return each(t.type, m => {
                if (m.k === "param" || keys.some(key => key.k === "param")) throw new Unsupported("Access to a parameter");
                return join2(keys.map(key => {
                    if (m.k === "record") {
                        const p = key.k === "literal" ? m.props[key.value] : undefined;
                        if (p) return again(p.optional ? { k: "union", types: [p.type, missing] } : p.type);
                        if (m.index) return again({ k: "union", types: [m.index, missing] });
                    }
                    throw new Unsupported("Access");
                }));
            });
        }
        case "mapped": {
            const entry = (name, optional) => {
                const types = new Map([[t.name, literal("string", name)]]);
                const isOptional = t.modifier === "?" || t.modifier !== "-?" && optional;
                const names = t.as ? members(again(fill(t.as, types))) : [literal("string", name)];
                return names.map(n => [n.value, prop(fill(t.type, types), isOptional)]);
            };
            if (t.keys.k === "keyof") {
                return each(t.keys.type, m => {
                    if (m.k === "param") throw new Unsupported("Mapped type of a parameter");
                    if (m.k !== "record") {
                        if (m.k === "array" || m.k === "tuple") throw new Unsupported("Mapped type of a list");
                        return m;
                    }
                    const props = Object.fromEntries(Object.entries(m.props).flatMap(([key, p]) => entry(key, p.optional)));
                    return record(props, m.index && !t.as ? fill(t.type, new Map([[t.name, string]])) : undefined);
                });
            }
            const keys = members(again(t.keys));
            if (keys.some(key => key.k === "param")) throw new Unsupported("Mapped type over a parameter");
            const props = Object.fromEntries(keys.filter(key => key.k === "literal").flatMap(key => entry(key.value, false)));
            return record(props, keys.includes(string) ? fill(t.type, new Map([[t.name, string]])) : undefined);
        }
        case "conditional": {
            const decide = (m, types) => {
                const targets = members(again(fill(t.target, types)));
                if (m.k !== "literal" && !(m.k === "named") || !targets.every(target => target.k === "literal" || target.k === "named")) throw new Unsupported("Condition");
                const isTrue = targets.some(target => print(target) === print(m) || m.k === "literal" && target === kindTypes[m.kind]);
                return again(fill(isTrue ? t.yes : t.no, types));
            };
            if (t.check.k !== "param") return decide(again(t.check), new Map());
            if (!t.arg) throw new Unsupported("Condition on a parameter");
            return each(t.arg, m => decide(m, new Map([[t.check.name, m]])));
        }
    }
    return t;
};
const kindTypes = { string, double, bigint, boolean };

const show = v =>
    typeof v === "function" ? "function"
        : Array.isArray(v) ? `[${Array.from(v, (x, i) => Object.hasOwn(v, i) ? show(x) : "hole").join(", ")}]`
        : v instanceof RegExp ? String(v)
        : v && typeof v === "object" ? `${isPlain(v) ? "" : v.constructor?.name + " "}{ ${Object.keys(v).map(key => `${key}: ${show(v[key])}`).join(", ")} }`
        : typeof v === "bigint" ? `${v}n`
        : typeof v === "string" ? JSON.stringify(v)
        : Object.is(v, -0) ? "-0" : String(v);
const isPlain = v => typeof v === "object" && v !== null && [Object.prototype, null].includes(Object.getPrototypeOf(v));
/** Whether a text is one of a template literal type. */
const isTemplate = (text, texts, types, aliases) => {
    if (!text.startsWith(texts[0])) return false;
    const rest = text.slice(texts[0].length);
    if (!types.length) return rest === "";
    const numbers = { bigint: /^-?\d+$/, double: /^(?:-?\d+(?:\.\d+)?(?:e[-+]\d+)?|NaN|-?Infinity)$/, decimal: /^-?\d+(?:\.\d+)?(?:e[-+]\d+)?$/, boolean: /^(?:true|false)$/, string: /^/ };
    for (let end = 0; end <= rest.length; end++) {
        const part = rest.slice(0, end);
        const fits = members(work(types[0], aliases)).some(m => m.k === "literal" ? String(m.kind === "double" ? Number(m.value) : m.value) === part : m.k === "template" ? isTemplate(part, m.texts, m.types, aliases) : numbers[m.name]?.test(part));
        if (fits && isTemplate(rest.slice(end), texts.slice(1), types.slice(1), aliases)) return true;
    }
    return false;
};
/**
 * Compares a value with a type, and returns why it is false, or undefined. `kinds` has the classes at runtime and `classes` the
 * types of their fields. `count` is called for each part.
 */
const compare = (v, type, program, path = "", count = () => {}) => {
    const { aliases, classes, kinds } = program;
    const t = work(type, aliases);
    /** `part` is the path of a wrong property. */
    const wrong = (kind, reason, part = path) => ({ kind, path: part, text: `${path || "the value"}: ${reason}, ${show(v)} for ${print(t)}` });
    if (t.k === "union") {
        // The reason of the member that comes closest: the one where the wrong part is deepest
        const kindsByRank = ["undeclared", "undefined", "missing", "hole"];
        const rank = found => found.path.split(/[.[]/).length * 10 - (kindsByRank.indexOf(found.kind) + 5) % 5;
        let closest;
        for (const m of t.types) {
            const found = compare(v, m, program, path);
            if (!found) return compare(v, m, program, path, count);
            if (!closest || rank(found) > rank(closest)) closest = found;
        }
        return closest.path !== path ? closest : wrong(closest.kind, "no member has this value");
    }
    count();
    const primitive = { string: "string", double: "number", bigint: "bigint", boolean: "boolean", undefined: "undefined" };
    switch (t.k) {
        case "named":
            if (t.name === "never") return wrong("never", "a value for never");
            if (t.name === "null") return v === null ? undefined : wrong("primitive", "not null");
            if (Object.hasOwn(primitive, t.name)) return typeof v === primitive[t.name] ? undefined : wrong("primitive", "another kind of value");
            if (!Object.hasOwn(kinds, t.name)) throw new Unsupported(`Unknown type ${t.name}`);
            if (!(typeof v === "object" && v !== null && Object.getPrototypeOf(v) === kinds[t.name].prototype)) return wrong("class", "not of this class");
            if (t.name === "Error") return typeof v.message === "string" ? undefined : wrong("class", "no message");
            return classes.has(t.name) ? compareRecord(Object.keys(v), classes.get(t.name)) : undefined;
        case "literal": {
            const expected = t.kind === "string" ? t.value : t.kind === "bigint" ? BigInt(t.value) : t.kind === "double" ? Number(t.value) : t.value === "true";
            // 0.0 and -0.0 are equal on purpose.
            return v === expected ? undefined : wrong("literal", "another value");
        }
        case "template":
            return typeof v === "string" && isTemplate(v, t.texts, t.types, aliases) ? undefined : wrong("literal", "another text");
        case "function":
            return typeof v === "function" ? undefined : wrong("primitive", "no function");
        case "array":
        case "tuple": {
            if (!Array.isArray(v)) return wrong("primitive", "no array");
            const names = Object.keys(v);
            if (names.length < v.length) return wrong("hole", "an array with a hole");
            if (names.length > v.length) return wrong("undeclared", "an array with properties");
            let types = v.map(() => t.type);
            if (t.k === "tuple") {
                const start = t.elements.findIndex(e => e.rest), before = start < 0 ? t.elements : t.elements.slice(0, start);
                const after = start < 0 ? [] : t.elements.slice(start + 1);
                if (after.some(e => e.rest)) throw new Unsupported("Two rest elements");
                const least = [...before, ...after].filter(e => !e.optional).length;
                if (v.length < least || start < 0 && v.length > before.length) return wrong("length", "another length");
                let rest;
                if (start >= 0) {
                    rest = work(t.elements[start].type, aliases);
                    if (rest.k !== "array") throw new Unsupported("Rest element");
                }
                types = v.map((_, i) => i < before.length ? before[i].type : i >= v.length - after.length ? after[i - v.length + after.length].type : rest.type);
            }
            for (let i = 0; i < v.length; i++) {
                const found = compare(v[i], types[i], program, `${path}[${i}]`, count);
                if (found) return found;
            }
            return undefined;
        }
        case "record":
            if (!isPlain(v)) return wrong("class", "no record");
            return compareRecord(Reflect.ownKeys(v), t);
    }
    throw new Unsupported(`Values of ${t.k}`);
    function compareRecord(names, { props, index }) {
        for (const [key, p] of Object.entries(props)) {
            if (!Object.hasOwn(v, key)) {
                if (!p.optional) return wrong("missing", `no property ${key}`, `${path}.${key}`);
            }
            else if (p.optional && v[key] === undefined) return wrong("undefined", `the optional property ${key} is undefined`, `${path}.${key}`);
        }
        for (const key of names) {
            const part = `${path}.${String(key)}`;
            if (props[key] === undefined && !index) return wrong("undeclared", `the undeclared property ${String(key)}`, part);
            const found = compare(v[key], props[key] ? props[key].type : index, program, part, count);
            if (found) return found;
        }
        return undefined;
    }
};

// The comparison itself: right and wrong values, with the kind of false type that it has to find
const checkComparison = () => {
    class Box {
        constructor(n) {
            this.n = n;
        }
    }
    class Other extends Box {}
    const declarations = `type F = () => string;
type Tree = { v: double; next?: Tree } | null;
type Same<T> = { [P in keyof T]: T[P] };
type Kind<T> = T extends string ? "text" : "other";
export declare class Box { readonly n: bigint; constructor(n: bigint); }
`;
    const cases = [
        ["1", 1n],
        ["1", 1, "literal"],
        ["1.0", 1],
        ["1.0", 1n, "literal"],
        ["1.0", NaN, "literal"],
        ["0.0", -0],
        [`"a" | "b"`, "c", "literal"],
        ["true", false, "literal"],
        ["double", 1n, "primitive"],
        ["double", NaN],
        ["bigint", 1, "primitive"],
        ["string", undefined, "primitive"],
        ["boolean", null, "primitive"],
        ["undefined", null, "primitive"],
        ["null", undefined, "primitive"],
        ["string | bigint", 1.5, "primitive"],
        ["never", undefined, "never"],
        ["{ a: string }", { a: "" }],
        ["{ a: string }", {}, "missing"],
        ["{ a: string | undefined }", {}, "missing"],
        ["{ a: string | undefined }", { a: undefined }],
        ["{ a: string }", { a: 1n }, "primitive"],
        ["{ a: string }", { a: "", b: 1n }, "undeclared"],
        ["{}", { b: 1n }, "undeclared"],
        ["{}", [], "class"],
        ["{}", /a/, "class"],
        ["{ a?: bigint }", /a/, "class"],
        ["{ a?: string }", {}],
        ["{ a?: string }", { a: undefined }, "undefined"],
        ["{ a?: string | undefined }", { a: undefined }, "undefined"],
        ["{ a: { b?: string } }[]", [{ a: {} }, { a: { b: undefined } }], "undefined"],
        ["{ toString: string }", {}, "missing"],
        ["{ toString?: string }", {}],
        ["{ kind: 1; a: string } | { kind: 2; b: string }", { kind: 1n, a: "", b: "" }, "undeclared"],
        ["{ kind: 1; a: string } | { kind: 2; b: string }", { kind: 2n, a: "" }, "missing"],
        ["{ [key: string]: string }", { a: "" }],
        ["{ [key: string]: string }", { a: undefined }, "primitive"],
        ["{ [key: string]: string | undefined }", { a: undefined }],
        ["{ a: 1; [key: string]: bigint }", { a: 2n }, "literal"],
        ["{ a: 1; [key: string]: bigint }", { b: 2n }, "missing"],
        ["{ a: 1; [key: string]: bigint }", { a: 1n, b: 2 }, "primitive"],
        ["double[]", [1, , 2], "hole"],
        ["(double | undefined)[]", [1, , 2], "hole"],
        ["(double | undefined)[]", [1, undefined, 2]],
        ["double[]", { length: 0 }, "primitive"],
        ["[]", [1], "length"],
        ["[string, bigint?]", [""]],
        ["[string, bigint?]", [], "length"],
        ["[string, bigint?]", ["", 1n, 1n], "length"],
        ["[string?, bigint?]", [1n], "primitive"],
        ["[string, ...bigint[], true]", ["", 1n, 1n, true]],
        ["[string, ...bigint[], true]", ["", 1n, 1n, 1n], "literal"],
        ["[...string[]]", [1n], "primitive"],
        ["F", () => ""],
        ["F", "", "primitive"],
        ["Error", new Error(""), "class"],
        ["Box", new Box(1n)],
        ["Box", { n: 1n }, "class"],
        ["Box", new Other(1n), "class"],
        ["Box", new Box(1), "primitive"],
        ["{ n: bigint }", new Box(1n), "class"],
        ["Tree", { v: 1, next: { v: 2, next: null } }],
        ["Tree", { v: 1, next: { v: 2n } }, "primitive"],
        [`Omit<{ a: string; b: bigint }, "a"> & { a: double }`, { a: 1, b: 1n }],
        [`Omit<{ a: string; b: bigint }, "a"> & { a: double }`, { a: "", b: 1n }, "primitive"],
        [`Omit<{ a: string; b: bigint } | { a: 1 }, "a">`, { a: 1n }, "undeclared"],
        [`Omit<{ a: string; [key: string]: string }, "a">`, { c: "" }],
        ["Same<{ a?: string }>", { a: 1n }, "primitive"],
        ["Same<{ a?: string }>", { a: undefined }, "undefined"],
        [`{ [P in "a" | "b"]?: P }`, { a: "b" }, "literal"],
        ["keyof { a: string; b: string }", "c", "literal"],
        [`{ a: string; b?: bigint }["b"]`, undefined],
        [`{ a: string; b?: bigint }["b"]`, "", "primitive"],
        ["Kind<1 | string>", "text"],
        ["Kind<1>", "text", "literal"],
        ["Unmatched<string | null, null | undefined>", null, "primitive"],
        ["`${double}px`", "1.5px"],
        ["`${double}px`", "x", "literal"],
        ['`a${bigint}${"b" | "c"}`', "a12c"],
        ['`a${bigint}${"b" | "c"}`', "a1.5c", "literal"],
    ];
    for (const [type, value, expected] of cases) {
        const declared = parseDeclarations(`${declarations}export declare const v: ${type};\n`);
        const found = compare(value, declared.values.get("v"), { ...declared, kinds: { Box, Error: class {} } })?.kind;
        if (found !== expected) throw new Error(`The comparison is wrong: ${show(value)} for ${type} is ${found ?? "right"}, not ${expected ?? "right"}`);
    }
    return cases.length;
};
const checked = checkComparison();
if (seed0 === "check") {
    console.log(`${checked} comparisons are right`);
    process.exit();
}

// Random numbers. Each program has its own, so that ONLY repeats it without the others.
let state = 0;
const random = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const chance = p => random() < p;
const pick = a => a[Math.floor(random() * a.length)];
const some = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const shuffle = a => a.map(v => [random(), v]).sort((x, y) => x[0] - y[0]).map(([, v]) => v);

const helpers = `type F = () => string;
type G = () => double;
type H = () => bigint;
type P = (p: { a: string }) => { a: string };
type Tree = { v: double; next?: Tree };
export class Box { readonly n: bigint; constructor(n: bigint) { this.n = n; } }
const f: F = () => "f", g: G = () => 1.5, h: H = () => 7, p: P = v => v;
const nan: double = 0.0 / 0.0;
const yes: boolean = "a" < "b", no: boolean = "b" < "a";
const empty: {} = {};
`;
const [F, G, H, P, Tree, Box, Json] = ["F", "G", "H", "P", "Tree", "Box", "Json"].map(name => ({ k: "ref", name, args: [] }));
const libraryTypes = parseDeclarations("type Json = null | boolean | decimal | string | Json[] | { [key: string]: Json };").aliases;
// The `.d.ts` file leaves out what isn't used.
const knownTypes = new Map([...libraryTypes, ...parseDeclarations(helpers.split("\n").slice(0, 5).join("\n")).aliases]);
let aliases = knownTypes;

const keys = ["a", "b", "x", "y"];
const contains = (t, f) => {
    if (f(t)) return true;
    const parts = [t.type, t.index, t.result, t.keys, t.key, t.as, t.arg, t.yes, t.no, ...t.types ?? [], ...t.args ?? [], ...t.elements?.map(e => e.type) ?? [], ...t.parameters?.map(p => p.type) ?? [], ...t.k === "record" ? Object.values(t.props).map(p => p.type) : []];
    return parts.some(part => part && contains(part, f));
};
const isParameter = t => t.k === "param";
const isAbsent = t => t === nothing || t === missing;
const isNumber = kind => t => t === (kind === "bigint" ? bigint : double) || t.k === "literal" && t.kind === kind;
const isNumeric = t => isNumber("bigint")(t) || isNumber("double")(t);
const isText = t => t === string || t.k === "template" || t.k === "literal" && t.kind === "string";
const isBoolean = t => t === boolean || t.k === "literal" && t.kind === "boolean";
const isRecord = t => t.k === "record";
const isList = t => t.k === "array" || t.k === "tuple";
const isFunction = t => t.k === "function";
/** Also the names of function types, without resolving them */
const isLabelled = t => isFunction(t) || t.k === "ref" && /^[FGHP]$/.test(t.name);
const attempt = f => {
    try {
        return f();
    }
    catch (e) {
        if (e instanceof Unsupported) return undefined;
        throw e;
    }
};
/** Whether `a` converts to `b`, roughly, for types without type parameters. */
const converts = (a, b, depth = 0) => {
    if (print(a) === print(b)) return true;
    if (depth > 4) return false;
    const [s, t] = [work(a, aliases), work(b, aliases)];
    const inner = (x, y) => converts(x, y, depth + 1);
    if (print(s) === print(t)) return true;
    if (s.k === "union") return s.types.every(m => inner(m, t));
    if (t.k === "union") return t.types.some(m => inner(s, m));
    if (s.k === "literal") return t === kindTypes[s.kind] || t === decimal && s.kind !== "string" && s.kind !== "boolean" || s.kind === "bigint" && (t === double || t.k === "literal" && t.kind === "double" && Number(s.value) === Number(t.value)) || s.kind === "string" && t.k === "template" && isTemplate(s.value, t.texts, t.types, aliases);
    if (s.k === "template") return t === string;
    if (isRecord(s) && isRecord(t)) {
        const present = type => ({ k: "union", types: members(work(type, aliases)).filter(m => m !== missing) });
        const isRight = Object.entries(t.props).every(([key, q]) => {
            const o = s.props[key];
            if (!o) return q.optional && !s.index;
            return q.optional ? inner(present(o.type), q.type) : !o.optional && inner(o.type, q.type);
        });
        if (!t.index) return isRight;
        return isRight && Object.values(s.props).every(p => inner(present(p.type), t.index)) && (!s.index || inner(s.index, t.index));
    }
    if (s.k === "tuple" && t.k === "array") return s.elements.every(e => inner(e.rest ? work(e.type, aliases).type ?? e.type : e.optional ? union(e.type, missing) : e.type, t.type));
    if (s.k === "tuple" && t.k === "tuple") return !t.elements.some(e => e.rest) && !s.elements.some(e => e.rest) && s.elements.length <= t.elements.length && t.elements.every((e, i) => s.elements[i] ? (e.optional || !s.elements[i].optional) && inner(s.elements[i].type, e.type) : e.optional);
    if (s.k === "array" && t.k === "array") return inner(s.type, t.type);
    if (isFunction(s) && isFunction(t)) return !s.generics.length && !t.generics.length && s.parameters.length <= t.parameters.length && s.parameters.every((p, i) => !p.rest && !t.parameters[i].rest && inner(t.parameters[i].type, p.type)) && (t.result === missing || inner(s.result, t.result));
    return false;
};
/** A union that can be written: no later member converts to an earlier one. */
const orderly = (...types) => {
    const all = [];
    for (const t of members(union(...types))) {
        const isLost = attempt(() => all.some(other => converts(t, other) && !(t.k === "literal" && kindTypes[t.kind] === other && !isNumber(t.kind)(t))));
        if (isLost !== false && !contains(t, isParameter)) continue;
        all.push(t);
    }
    return union(...all);
};

// Random types
const texts = ["a", "b", "x"].map(v => literal("string", v));
// The compiler writes `1` instead of `1.0` in the `.d.ts` file for a type that it copies: ticket 176
const numbers = [literal("bigint", "1"), literal("bigint", "2"), ...(isLeftOut("176") ? ["1.5", "2.5"] : ["1.5", "1.0", "0.0"]).map(v => literal("double", v))];
const truths = ["true", "false"].map(v => literal("boolean", v));
const functions = [F, G, H, P];
const randomType = (depth, leaves = []) => {
    const r = random();
    if (leaves.length && r < 0.25) return pick(leaves);
    if (depth === 0 || r < 0.5) return pick([string, string, double, double, double, bigint, bigint, bigint, decimal, boolean, boolean, nothing, missing, missing, ...texts, ...numbers, ...truths, ...functions, error, Box, ...chance(0.2) ? [Tree, Json, { k: "template", texts: ["", "px"], types: [double] }] : []]);
    const inner = () => randomType(depth - 1, leaves);
    if (r < 0.70) return randomRecord(inner);
    if (r < 0.76) return array(inner());
    if (r < 0.83) return randomTuple(inner);
    // An entry that is `undefined` gets lost if the type of the entries is a `T`: ticket 159
    if (r < 0.88) return randomDictionary(() => randomType(depth - 1, isLeftOut("159") ? [] : leaves));
    if (r < 0.90) return { k: "function", generics: [], parameters: some(pick([0, 1, 2]), i => ({ name: `p${i}`, type: inner(), optional: false, rest: false })), result: inner() };
    return orderly(inner(), inner(), ...chance(0.3) ? [inner()] : []);
};
const randomRecord = inner => record(Object.fromEntries(some(pick([1, 1, 2, 2, 3]), () => [pick(keys), prop(inner(), chance(0.3))])));
const randomTuple = inner => {
    const n = pick([1, 1, 2, 2, 3]), required = pick([0, 1, n, n]);
    return tuple([...some(n, i => element(inner(), i >= required)), ...chance(0.15) ? [element(array(inner()), false, true)] : []]);
};
const randomDictionary = inner => {
    const index = inner();
    return record(chance(0.3) ? { [pick(keys)]: prop(narrower(index)) } : {}, index);
};
const narrower = t => t === string ? pick(texts) : t === bigint ? numbers[0] : t === double ? numbers[2] : t.k === "union" ? pick(t.types) : t;
/** Several records with a `kind`, or without one */
const randomChoice = inner => {
    const hasKind = chance(0.7), n = pick([2, 2, 3]);
    return (hasKind ? union : orderly)(...some(n, i => record({ ...hasKind ? { kind: prop(pick([texts, texts, numbers.slice(0, 3)])[i]) } : {}, ...randomRecord(inner).props })));
};
/** A type whose values the type `t` accepts, mostly without a conversion, such as a type argument for the constraint `t` */
const refine = t => {
    if (t === string && chance(0.4)) return pick(texts);
    if (t === boolean && chance(0.3)) return pick(truths);
    if (t.k === "union") {
        const rest = t.types.filter(() => chance(0.6));
        return union(...(rest.length ? rest : [pick(t.types)]).map(refine));
    }
    if (t.k === "array") return chance(0.35) ? tuple(some(pick([0, 1, 2]), () => element(refine(t.type)))) : array(refine(t.type));
    if (t.k === "tuple") return tuple(t.elements.map(e => ({ ...e, type: e.rest ? e.type : refine(e.type) })));
    if (t.k !== "record") return t;
    const props = {};
    for (const [key, p] of Object.entries(t.props)) {
        // `{ x: undefined }` is accepted for `{ x?: undefined }`: ticket 155
        const isOnlyUndefined = p.optional && members(p.type).includes(missing) && isLeftOut("155");
        if (!p.optional || chance(0.7)) props[key] = prop(refine(p.type), p.optional && (isOnlyUndefined || chance(0.5)));
    }
    if (chance(0.5)) {
        const extra = pick(keys);
        if (!Object.hasOwn(props, extra) && !Object.hasOwn(t.props, extra)) props[extra] = prop(t.index ? refine(t.index) : randomType(1), !t.index && chance(0.3));
    }
    return record(props, t.index && refine(t.index));
};
/** A type to which `t` converts, mostly */
const widen = (t, leaves = []) => {
    if (t.k === "literal" && chance(0.4)) return pick([kindTypes[t.kind], ...t.kind === "bigint" ? [double, decimal] : t.kind === "double" ? [decimal] : []]);
    if (chance(0.15)) return orderly(...shuffle([t, randomType(1, leaves)]));
    if (t.k === "union") return orderly(...shuffle(t.types).map(m => widen(m, leaves)));
    if (t.k === "array") return array(widen(t.type, leaves));
    if (t.k === "tuple") {
        if (chance(0.25)) return array(orderly(...t.elements.map(e => e.rest ? e.type.type ?? string : e.optional ? union(e.type, missing) : e.type)));
        return tuple([...t.elements.map((e, i) => ({ ...e, type: e.rest ? e.type : widen(e.type, leaves), optional: e.optional || !e.rest && t.elements.slice(i).every(o => !o.rest) && chance(0.1) })), ...chance(0.15) && !t.elements.some(e => e.rest) ? [element(randomType(1, leaves), true)] : []]);
    }
    if (t.k === "function") return { ...t, parameters: [...t.parameters, ...chance(0.2) && !t.parameters.some(q => q.rest) ? [{ name: "q", type: randomType(1), optional: chance(0.5), rest: false }] : []], result: chance(0.2) ? missing : widen(t.result, leaves) };
    if (t.k !== "record") return t;
    if (!t.index && chance(0.12) && !(isLeftOut("159") && contains(t, isParameter))) return record({}, orderly(...Object.values(t.props).map(p => p.type), ...chance(0.3) ? [randomType(0)] : []));
    const props = {};
    for (const [key, p] of Object.entries(t.props)) {
        if (!chance(0.2)) props[key] = prop(chance(0.6) ? p.type : widen(p.type, leaves), p.optional || !t.index && chance(0.2));
    }
    const extra = pick(keys);
    if (chance(0.12) && !t.index && !t.props[extra]) props[extra] = prop(randomType(1, leaves), true);
    return record(props, t.index && !chance(0.1) ? chance(0.6) ? t.index : widen(t.index, leaves) : undefined);
};

/** A type in the text of a program */
const source = t => {
    hasWhole ||= contains(t, m => m.k === "literal" && m.kind === "double" && /^-?\d+\.0$/.test(m.value));
    return print(t);
};
let hasWhole = false;
/** The text of a value for a type without type parameters, or undefined */
const value = (t, depth = 0) => {
    if (depth > 6) return undefined;
    const all = list => list.includes(undefined) ? undefined : list;
    const inner = part => value(part, depth + 1);
    if (t.k === "ref" && functions.includes(t)) return t.name.toLowerCase();
    const w = attempt(() => work(t, aliases));
    switch (w?.k) {
        case "literal":
            return print(w);
        case "union":
            return inner(pick(w.types));
        case "array":
            return all(some(pick([0, 1, 2, 2]), () => inner(w.type)))?.reduce((a, b) => a + (a === "[" ? "" : ", ") + b, "[").concat("]");
        case "tuple": {
            const required = w.elements.filter(e => !e.optional && !e.rest).length;
            const parts = all(w.elements.filter(e => !e.rest).slice(0, pick([required, w.elements.length])).map(e => inner(e.type)));
            return parts && `[${parts.join(", ")}]`;
        }
        case "record": {
            const props = Object.entries(w.props).filter(([, q]) => !q.optional || chance(0.5)).map(([key, q]) => [key, inner(q.type)]);
            // The type of a constant forgets every record next to a `{}` that was written as a value: ticket 177
            if (w.index) { for (const key of [...keys, "constructor"]) if (!w.props[key] && chance(key === "constructor" ? 0.05 : 0.4)) props.push([key, inner(w.index)]); }
            return props.some(([, v]) => v === undefined) ? undefined : props.length ? `{ ${shuffle(props).map(([key, v]) => `${printKey(key)}: ${v}`).join(", ")} }` : !isLeftOut("177") ? "{}" : Object.keys(w.props).length || w.index ? `((c: ${source(t)}) => c)({})` : "empty";
        }
        case "function": {
            const result = w.result === missing ? "undefined" : inner(w.result);
            if (w.generics.length || result === undefined) return undefined;
            return `((${w.parameters.map(q => `${q.rest ? "..." : ""}${q.name}${q.optional ? "?" : ""}: ${source(q.type)}`).join(", ")}): ${source(w.result)} => ${/^\{/.test(result) ? `(${result})` : result})`;
        }
        case "template":
            return w.types.length === 1 && w.types[0] === double ? JSON.stringify(w.texts[0] + pick(["1.5", "2"]) + w.texts[1]) : undefined;
        case "named":
            switch (w.name) {
                case "string":
                    return pick([`"a"`, `"b"`, `"x"`, `"a"`, `"b"`, `"x"`, `"y"`, `"s"`, `""`, ...chance(0.3) ? [`"constructor"`] : []]);
                case "double":
                    return pick(["1.5", "1.0", "2", "0.0", "nan", "nan", "-2.5"]);
                case "decimal":
                    return pick(["1.5", "1", "0.1"]);
                case "bigint":
                    return pick(["1", "2", "0", "-1"]);
                case "boolean":
                    return pick(["yes", "no"]);
                case "Error":
                    return `new Error("e")`;
                case "Box":
                    return `new Box(3)`;
                case "never":
                    return undefined;
                default:
                    return w.name;
            }
    }
    return undefined;
};

// Expressions are { text, uses, type }. `uses` has the names of the steps, and `type` is only known for some of them.
const x = (strings, ...parts) => ({
    text: String.raw({ raw: strings }, ...parts.map(e => typeof e === "string" ? e : e.text)),
    uses: parts.flatMap(e => typeof e === "string" ? [] : e.uses),
});
const typed = (e, type) => ({ ...e, type });
const joined = (parts, separator = ", ") => ({ text: parts.map(e => e.text).join(separator), uses: parts.flatMap(e => e.uses) });
const word = text => ({ text, uses: [] });
/** The members of a type, where a type parameter counts as its constraint. A parameter without one stays. */
const top = (scope, t) => {
    const bounds = new Map(scope.generics.filter(q => q.bound).map(q => [q.name, q.bound]));
    return attempt(() => members(work(fill(fill(t, bounds), bounds), aliases))) ?? [];
};
const every = f => all => all.length > 0 && all.every(f);
/** Whether what is read from a value keeps undeclared properties, because its type has a `T` next to another record: ticket 153 */
const isReadWhole = (scope, t) => {
    const own = members(t);
    return isLeftOut("153") && (own.some(m => m.k === "and" && isOpen(m)) || own.length > 1 && own.some(m => isOpen(m) && top(scope, m).some(isRecord) && (isParameter(m) || contains(m, o => o.k === "ref" && isOpen(o)))));
};
/** Whether members of a constraint have the same property with records that one value can belong to, so that a read keeps an undeclared one: ticket 192 */
const hasOverlappingParts = (scope, t) => {
    const all = isLeftOut("192") && isOpen(t) ? top(scope, t).filter(isRecord) : [];
    return new Set(all.flatMap(m => Object.keys(m.props))).values().some(key => {
        const parts = all.flatMap(m => m.props[key] ? attempt(() => members(work(m.props[key].type, aliases))) ?? [] : []).filter(isRecord);
        return parts.some(a => parts.some(b => print(a) !== print(b) && Object.entries(a.props).every(([name, q]) => q.optional || b.props[name])));
    });
};
/** All variables of a scope, and the properties that can be read from them, with their types */
const poolOf = scope => {
    if (scope.pool?.size === scope.vars.length) return scope.pool.list;
    const list = [];
    const add = (e, depth) => {
        if (print(e.type).length > 260) return;
        list.push({ ...e, top: top(scope, e.type), depth });
        if (depth === 2) return;
        if (isReadWhole(scope, e.type) || hasOverlappingParts(scope, e.type)) return;
        // A read from a `T` has the type that the constraint declares, and one from a record that contains a `T` can have type `T`.
        const all = attempt(() => members(work(e.type, aliases)).flatMap(m => isParameter(m) ? top(scope, m) : [m])) ?? top(scope, e.type);
        const present = all.filter(m => !isAbsent(m) && m !== error);
        if (!present.length || !present.every(isRecord)) return;
        const absent = all.filter(m => isAbsent(m) || m === error);
        for (const key of new Set(present.flatMap(m => Object.keys(m.props)))) {
            const found = present.flatMap(m => m.props[key] ? [m.props[key].type, ...m.props[key].optional ? [missing] : []] : m.index ? [m.index, missing] : [undefined]);
            if (found.includes(undefined)) continue;
            add({ text: absent.length ? `${e.text}?.${printKey(key) === key ? key : `["${key}"]`}` : printKey(key) === key && chance(0.7) ? `${e.text}.${key}` : `${e.text}["${key}"]`, uses: e.uses, type: union(...found, ...absent.length ? [missing] : [], ...absent.includes(error) ? [error] : []) }, depth + 1);
        }
    };
    for (const v of scope.vars) add({ text: v.name, uses: [v.name], type: v.type }, 0);
    scope.pool = { size: scope.vars.length, list };
    return list;
};
const find = (scope, condition) => {
    const found = poolOf(scope).filter(e => condition(e.top, e));
    // Prefers what was added last.
    return found.length ? chance(0.3) ? found.at(-1 - Math.floor(random() * Math.min(4, found.length))) : pick(found) : undefined;
};
/** An expression for a type, which can contain type parameters */
const make = (scope, t, depth = 0) => {
    const name = print(t);
    const isOpen = contains(t, isParameter);
    if (chance(0.55) || isOpen) {
        const found = find(scope, (_, e) => print(e.type) === name || !isOpen && !contains(e.type, isParameter) && attempt(() => converts(e.type, t)));
        if (found) return found;
    }
    if (!isOpen) {
        const text = value(t);
        return text && typed(word(text), t);
    }
    if (depth > 3) return undefined;
    const inner = part => make(scope, part, depth + 1);
    if (t.k === "union") return inner(pick(t.types));
    if (t.k === "array") return chance(0.2) ? word("[]") : (e => e && x`[${e}]`)(inner(t.type));
    if (t.k === "tuple" && !t.elements.some(e => e.rest)) {
        const parts = t.elements.map(e => inner(e.type));
        return parts.includes(undefined) ? undefined : x`[${joined(parts)}]`;
    }
    if (t.k === "record") {
        const parts = Object.entries(t.props).map(([key, q]) => (e => e && x`${key}: ${e}`)(inner(q.type)));
        return parts.includes(undefined) ? undefined : x`{ ${joined(parts)} }`;
    }
    if (t.k === "function") return (e => e && x`((${t.parameters.map(q => `${q.name}: ${source(q.type)}`).join(", ")}) => ${/^\{/.test(e.text) ? x`(${e})` : e})`)(inner(t.result));
    return undefined;
};
const leavesOf = scope => scope.generics.filter(q => !q.isKey);
/** A value of a declared type, whose literals the compiler doesn't see */
const fresh = (scope, t = randomType(1)) => (text => text && typed(chance(0.5) ? word(text) : word(`((c: ${source(t)}): ${source(t)} => c)(${text})`), t))(value(t));
/** Any operand: a variable, a read, a new value, or an expression in parentheses */
const operand = (scope, condition = () => true, depth = 0) => {
    if (depth < 2 && chance(0.12)) {
        const nested = kinds[pick(["choose", "orElse", "object", "list", "merge", "read"])](scope, depth + 1);
        if (nested?.type && condition(top(scope, nested.type), nested)) return typed(x`(${nested})`, nested.type);
    }
    return (chance(0.88) && find(scope, condition)) || (t => condition(top(scope, t)) ? fresh(scope, t) : undefined)(randomType(1)) || find(scope, condition);
};
const condition = scope => {
    const r = random();
    if (r < 0.35) return word(pick(["yes", "no"]));
    if (r < 0.5) return find(scope, every(isBoolean)) ?? word("yes");
    const e = find(scope, all => all.some(m => isAbsent(m) || m.k === "literal") && all.length > 1) ?? find(scope, all => all.length > 1);
    if (!e) return word("no");
    const tested = pick(e.top.filter(m => isAbsent(m) || m.k === "literal" && !(isLeftOut("197") && isBoolean(m))));
    return tested ? x`${e} ${chance(0.5) ? "===" : "!=="} ${source(tested)}` : word("no");
};
/** A key of a record that isn't known when the program is compiled, with its type */
const key = scope => {
    const e = find(scope, every(isText));
    if (e && chance(0.6)) return e;
    const t = pick([string, string, union(texts[0], texts[1]), union(texts[1], texts[2]), texts[0], { k: "template", texts: ["", "a"], types: [string] }]);
    if (t.k === "template") return typed(word('(`${((c: string) => c)("")}a` as const)'), t);
    return typed(word(`((c: ${source(t)}): ${source(t)} => c)(${value(t)})`), t);
};
const isMerged = (scope, a, b) => {
    // An optional property over another one whose type converts to it, or the other way round: ticket 144
    if (!isLeftOut("144")) return true;
    for (const m of a) {
        for (const o of b) {
            if (!isRecord(m) || !isRecord(o)) continue;
            for (const [name, q] of Object.entries(o.props)) {
                const before = m.props[name];
                if (!before || !q.optional || print(before.type) === print(q.type)) continue;
                const all = [...top(scope, before.type), ...top(scope, q.type)];
                if (all.some(s => all.some(t => s !== t && s.k !== "literal" && s.k !== "named" && attempt(() => converts(s, t)) !== false))) return false;
            }
        }
    }
    return true;
};
const isOpen = t => contains(t, isParameter);
const canBeMissing = (scope, t) => top(scope, t).some(m => m === missing || isParameter(m));
/** Whether an annotation has a dictionary for a `T`, which keeps the undeclared entries of the `T` in lists: ticket 186 */
const hasOpenDictionary = (scope, t, annotation) => isLeftOut("186") && isOpen(t) && contains(annotation, m => isRecord(m) && m.index);
/** Whether a type has a `T` next to another record, and an annotation an optional property, which the `T` can have with another type: ticket 191. Inside of a value, the error is also missing for a `T` alone: ticket 196 */
const hasOpenRecord = (scope, t, annotation) => contains(t, m => (isLeftOut("191") && m.k === "union" && m.types.some(isOpen) || isParameter(m) && (isLeftOut("196") && m !== t || isLeftOut("191") && annotation.k === "union")) && top(scope, m).filter(o => isRecord(o) || isParameter(o)).length > 1) && contains(annotation, m => isRecord(m) && Object.values(m.props).some(q => q.optional));
/** Whether the type after `const v: A | B = w` can name another member than the one that `w` converts to: tickets 154, 187 and 190 */
const isMisread = annotation => (isLeftOut("154") || isLeftOut("187") || isLeftOut("190")) && contains(annotation, m => m.k === "union" && (m.types.some(isParameter) || m.types.filter(o => attempt(() => isRecord(work(o, aliases))) ?? true).length > 1 && !m.types.every(o => isRecord(o) && o.props.kind?.type.k === "literal")));
/** Whether a type is that of `{ ...v, x: 1 }` for a `T` with several members, for which the wrong member is found: ticket 157 */
const isSpreadOfUnion = (scope, t) => isLeftOut("157") && contains(t, m => m.k === "ref" && m.name === "Omit" && isOpen(m.args[0]) && top(scope, m.args[0]).length > 1);
/** Whether `??` has a `{}` and a value that isn't a record, which gets the type `{}`: ticket 183 */
const isForgotten = (...types) => {
    const all = types.filter(Boolean);
    return isLeftOut("183") && all.some(t => contains(t, m => isRecord(m) && !m.index && !Object.keys(m.props).length || isParameter(m) || m.k === "ref" && m.name === "Omit")) && all.some(t => contains(t, m => !isRecord(m) && !isAbsent(m) && m.k !== "union"));
};
/** Whether a member of `a` converts to a member of `b` of another type */
const canConvertTo = (scope, a, b) => {
    const others = [...top(scope, b), ...isOpen(b) ? members(b) : []];
    return [...top(scope, a), ...isOpen(a) ? members(a) : []].some(s => others.some(t => print(s) !== print(t) && !(s.k === "literal" && kindTypes[s.kind] === t) && (isOpen(s) || isOpen(t) || attempt(() => converts(s, t)) !== false)));
};
const isDictionary = all => all.some(m => isRecord(m) && m.index);
const kinds = {
    arithmetic: scope => {
        const kind = pick(["bigint", "double"]);
        const a = operand(scope, every(chance(0.8) ? isNumber(kind) : isNumeric));
        if (!a) return;
        const r = random();
        if (r < 0.15) return x`${pick(["-", "+", "-"])}${a}`;
        const b = chance(0.35) ? word(pick(["2", "1.5", "3"])) : operand(scope, every(isNumber(kind))) ?? word("2");
        if (r < 0.25) return x`(${a}) ${pick(["%", "**"])} ${pick(["2", "3", "2.0"])}`;
        return x`${a} ${pick(["+", "-", "*", "/"])} ${b}`;
    },
    bits: scope => {
        const a = operand(scope, every(chance(0.9) ? isNumber("bigint") : isNumeric));
        if (!a) return;
        return chance(0.3) ? x`~${a}` : x`${a} ${pick(["&", "|", "^", "<<", ">>"])} ${pick(["1", "2"])}`;
    },
    compare: scope => {
        if (chance(0.35)) {
            const isKind = pick([isNumeric, isText]);
            const a = operand(scope, every(isKind)), b = operand(scope, every(isKind));
            return a && b && typed(x`${a} ${pick(["<", ">", "<=", ">="])} ${b}`, boolean);
        }
        const a = operand(scope), b = a && find(scope, all => all.some(m => a.top?.some(o => m === o || m.k !== "named" && m.k === o.k)));
        return a && b && typed(x`${a} ${pick(["===", "!=="])} ${b}`, boolean);
    },
    logic: scope => {
        // Mostly errors if the operands aren't `boolean`
        const isKind = chance(0.8) ? every(isBoolean) : chance(0.5) ? every(isNumber("double")) : () => true;
        const a = operand(scope, isKind), b = operand(scope, chance(0.7) ? isKind : () => true);
        if (!a || !b) return;
        return chance(0.15) ? x`!${a}` : x`${a} ${pick(["&&", "&&", "||"])} ${b}`;
    },
    text: scope => {
        const isKind = every(m => isText(m) || isNumeric(m) || isBoolean(m) || m === decimal);
        const a = operand(scope, isKind), b = operand(scope, isKind);
        if (!a) return;
        const r = random();
        if (r < 0.3) return x`"a" + ${a}`;
        if (r < 0.5 && b) return x`\`\${${a}}\${${b}}\``;
        return r < 0.75 ? x`\`\${${a}}px\`` : x`\`\${${a}}px\` as const`;
    },
    choose: (scope, depth) => {
        const a = operand(scope, undefined, depth), b = operand(scope, undefined, depth);
        if (!a || !b) return;
        return typed(x`${condition(scope)} ? ${a} : ${b}`, union(a.type, b.type));
    },
    // The same variable in the condition and in a branch, which has a narrower type there
    narrow: scope => {
        const v = find(scope, (all, e) => all.length > 1 && (e.depth === 0 || !/\?/.test(e.text)));
        if (!v) return;
        const present = v.top.filter(m => !isAbsent(m));
        const isChoice = present.length > 1 && present.every(m => isRecord(m) && m.props.kind);
        // A constant that is compared with `true` narrows the record that it comes from to `never`: ticket 197
        const simple = v.top.filter(m => isAbsent(m) || m.k === "literal" || m === boolean || m === string).filter(m => !(isLeftOut("197") && isBoolean(m) && !v.top.every(isBoolean)));
        const test = isChoice && present.length === v.top.length ? x`${v}.kind === ${print(pick(present).props.kind.type)}`
            : present.every(isRecord) && chance(0.3) && present.length ? (name => name && x`${v}${present.length < v.top.length ? "?" : ""}.${name} ${pick(["===", "!=="])} ${pick(["undefined", "undefined", `"a"`, "1"])}`)(pick(Object.keys(present[0].props)))
            : simple.length ? (m => x`${v} ${pick(["===", "!=="])} ${m === boolean ? "true" : m === string ? `"a"` : print(m)}`)(pick(simple)) : undefined;
        if (!test) return;
        const name = present.every(isRecord) && !isReadWhole(scope, v.type) && !hasOverlappingParts(scope, v.type) ? pick([...new Set(present.flatMap(m => Object.keys(m.props)))]) : undefined;
        const part = () => name && chance(0.55) ? x`${v}.${name}` : chance(0.7) ? v : operand(scope);
        const a = part(), b = part();
        if (!a || !b) return;
        const r = random();
        // Variables from one pattern narrow each other.
        if (r < 0.2 && isChoice && name && name !== "kind") return x`(({ kind, ${name} }${chance(0.5) ? `: ${source(v.type)}` : ""}) => kind === ${print(pick(present).props.kind.type)} ? ${name} : undefined)(${v})`;
        return r < 0.7 ? x`${test} ? ${a} : ${b}` : x`(() => { if (${test}) return ${a}; return ${b}; })()`;
    },
    orElse: scope => {
        const a = operand(scope, all => all.some(isAbsent) || all.some(isParameter)), b = operand(scope);
        return a && b && !isForgotten(a.type, b.type) && typed(x`${a} ?? ${b}`, union(...members(a.type).filter(m => !isAbsent(m)), b.type));
    },
    object: (scope, depth) => {
        const parts = [], props = {};
        for (const name of shuffle(keys).slice(0, pick([1, 2, 2, 3]))) {
            const e = operand(scope, undefined, depth);
            if (!e) continue;
            parts.push(x`${name}: ${e}`);
            props[name] = prop(e.type);
        }
        return parts.length ? typed(x`{ ${joined(parts)} }`, record(props)) : undefined;
    },
    // Object literals with spreads and computed keys
    merge: scope => {
        const isGenericEntry = e => e.type && isOpen(e.type) && canBeMissing(scope, e.type);
        const spreads = all => all.length > 0 && all.every(m => isRecord(m) || isAbsent(m) && chance(0.1));
        const parts = [], before = [];
        const computed = [];
        let hasGenericEntry = false, isComputed = false;
        let parameters = 0;
        for (let i = pick([2, 2, 3, 4]); i > 0; i--) {
            const r = random();
            if (r < 0.45) {
                const e = operand(scope, spreads);
                if (!e?.type) continue;
                // Two spreads of type parameters are an error.
                if (isOpen(e.type) && parameters++) continue;
                const all = top(scope, e.type);
                if (!before.every(o => isMerged(scope, o, all))) continue;
                // An optional `T` keeps undeclared properties: ticket 184
                if (isLeftOut("184") && isOpen(e.type) && members(e.type).length > 1) continue;
                // `{ ...v.b }` gives a `y?: undefined` for a `b?: { y: undefined }`, but keeps the `undefined`, and so does a union: ticket 178
                if (isLeftOut("178") && all.length > 1 && all.some(m => isRecord(m) && Object.values(m.props).some(q => canBeMissing(scope, q.type)))) continue;
                if (isOpen(e.type) && all.some(m => isRecord(m) && [...Object.values(m.props).map(q => q.type), m.index].some(t => t && canBeMissing(scope, t)))) hasGenericEntry = true;
                if (isDictionary(all)) isComputed = true;
                parts.push(x`...${e}`);
                before.push(all);
            }
            else if (r < 0.65) {
                const k = key(scope), e = operand(scope);
                if (!k || !e) continue;
                const name = k.type?.k === "literal" ? k.type.value : undefined;
                // The compiler crashes for some of them: ticket 179
                if (name && parts.some(o => o.name === name)) continue;
                parts.push({ ...x`[${k}]: ${e}`, name });
                isComputed ||= !name;
                if (!name) computed.push(e.type);
                hasGenericEntry ||= isGenericEntry(e);
            }
            else {
                const name = pick(keys), e = operand(scope);
                if (!e || parts.some(o => o.name === name)) continue;
                parts.push({ ...x`${name}: ${e}`, name });
                hasGenericEntry ||= isGenericEntry(e);
                before.push([record({ [name]: prop(e.type) })]);
            }
        }
        // The labels of functions convert a number too: ticket 195
        const hasPart = f => before.flat().some(t => contains(t, f)) || computed.some(t => t && contains(t, f));
        if (isLeftOut("195") && isComputed && hasPart(isLabelled) && hasPart(m => m === double || m === decimal) && hasPart(m => m === bigint || m.k === "literal" && m.kind !== "string")) return;
        // An entry or a known key that is `undefined` gets lost if its type is a `T`: ticket 159
        if (isLeftOut("159") && isComputed && hasGenericEntry) return;
        // The value under a computed key converts to an earlier type of the entries, which the type of a known key ignores: ticket 185
        const others = before.flat().flatMap(m => isRecord(m) ? [...Object.values(m.props).map(q => q.type), ...m.index ? [m.index] : []] : []).concat(computed).filter(Boolean);
        if (isLeftOut("185") && computed.some(t => !t || others.some(o => canConvertTo(scope, t, o)))) return;
        return parts.length ? x`{ ${joined(parts)} }` : undefined;
    },
    list: (scope, depth) => {
        const parts = some(pick([1, 2, 2, 3]), () => operand(scope, undefined, depth)).filter(Boolean);
        return parts.length ? typed(x`[${joined(parts)}]`, array(union(...parts.map(e => e.type)))) : undefined;
    },
    // Array literals with spreads and holes
    combine: scope => {
        const parts = [], types = [];
        for (let i = pick([1, 2, 2, 3]); i > 0; i--) {
            const r = random();
            const t = r < 0.6 ? pick([[string, true], [bigint, true], [union(string, bigint), true], [double, false], [F, true]]) : undefined;
            const e = r < 0.4 ? find(scope, every(isList)) ?? fresh(scope, tuple([element(t[0], t[1])])) : r < 0.6 ? fresh(scope, tuple([element(t[0], t[1])])) : r < 0.75 ? word("") : operand(scope);
            if (!e) continue;
            parts.push(r < 0.6 ? x`...${e}` : e);
            if (r >= 0.6) types.push(element(e.type ?? missing));
            else {
                const all = top(scope, e.type);
                if (all.length === 1 && all[0].k === "tuple") types.push(...all[0].elements);
                else types.push(element(array(union(...all.flatMap(m => m.k === "array" ? [m.type] : m.elements.map(q => q.optional ? union(q.type, missing) : q.rest ? q.type.type : q.type)))), false, true));
            }
        }
        if (!parts.length) return;
        // The place after the spread gets the type `bigint?` for a `bigint | undefined`: ticket 180
        const isMoved = isLeftOut("180") && types.some((q, i) => q.optional && types.slice(i + 1).some(o => canBeMissing(scope, o.rest ? o.type.type ?? missing : o.type)));
        // A function in one of the parts converts a number in another one: ticket 195
        const hasPart = f => types.some(q => contains(q.type, f));
        const isWidened = isLeftOut("195") && types.some(q => q.rest) && hasPart(isLabelled) && hasPart(m => m === double || m === decimal) && hasPart(m => m === bigint || m.k === "literal" && m.kind !== "string");
        if (isWidened) return;
        const e = x`[${joined(parts)}${parts.at(-1).text === "" ? "," : ""}]`;
        const r = random();
        if (r < 0.35 && !isMoved) return x`${e} as const`;
        if (r < 0.6 && !isMoved && types.filter(q => q.rest).length < 2) return { ...e, annotation: tuple(types) };
        return r < 0.7 ? x`${e}.map(c => ${pick([`"a"`, "c", "1.5", "[c]"])})` : e;
    },
    read: scope => {
        const r = random();
        if (r < 0.2) {
            const e = find(scope, every(m => isList(m) || isText(m)));
            return e && typed(x`${e}.length`, bigint);
        }
        if (r < 0.5) {
            const e = find(scope, every(isList));
            // An element keeps undeclared properties like a property: ticket 153
            if (e && isLeftOut("153") && members(e.type).length > 1 && members(e.type).some(isOpen)) return;
            return e && x`${e}[${pick(["0", "1", "0", "-1", "2"])}]`;
        }
        if (r < 0.8) {
            const e = find(scope, all => all.length > 0 && all.every(isRecord));
            if (e && hasOverlappingParts(scope, e.type)) return;
            const k = scope.vars.find(v => v.keyOf && e?.type.name === v.keyOf);
            return e && x`${e}[${k && chance(0.8) ? { text: k.name, uses: [k.name] } : key(scope)}]`;
        }
        return find(scope, (_, e) => e.depth > 0);
    },
    pattern: scope => {
        const isTuple = chance(0.3);
        const v = find(scope, every(isTuple ? isList : isRecord));
        if (v && hasOverlappingParts(scope, v.type)) return;
        // A default gives an optional `T` the type of its constraint: ticket 193
        const hasDefaults = v && !(isLeftOut("193") && isOpen(v.type));
        if (!v || isLeftOut("153") && members(v.type).length > 1 && members(v.type).some(isOpen)) return;
        const annotation = chance(0.5) ? `: ${source(v.type)}` : "";
        if (isTuple) return pick([x`(([m, n]${annotation}) => ({ m, n }))(${v})`, x`(([m, ...n]${annotation}) => ({ m, n }))(${v})`, x`(([, m${hasDefaults ? ` = ${pick([`"a"`, "1.5"])}` : ""}]${annotation}) => m)(${v})`]);
        const names = shuffle([...new Set(v.top.flatMap(m => Object.keys(m.props)))]).slice(0, pick([0, 1, 1, 2]));
        const chosen = chance(0.35) ? key(scope) : undefined;
        // A generic key of a union of dictionaries can find nothing: ticket 181
        const computed = isLeftOut("181") && scope.generics.length && v.top.length > 1 && isDictionary(v.top) ? undefined : chosen;
        const rest = chance(0.6);
        const parts = names.map((name, i) => `${name}: m${i}${hasDefaults && chance(0.15) ? ` = ${pick([`"a"`, "1.5", "1"])}` : ""}`);
        const all = [...parts.map(word), ...computed ? [x`[${computed}]: n`] : [], ...rest ? [word("...r")] : []];
        if (!all.length) return;
        return x`(({ ${joined(all)} }${annotation}) => ({ ${[...names.map((_, i) => `m${i}`), ...computed ? ["n"] : [], ...rest ? ["r"] : []].join(", ")} }))(${v})`;
    },
    convert: scope => {
        const v = operand(scope, (_, e) => !!e);
        if (!v?.type || isSpreadOfUnion(scope, v.type)) return;
        const isConstraint = isOpen(v.type) && chance(0.4);
        const from = isConstraint ? union(...top(scope, v.type)) : v.type.k === "ref" || v.type.k === "and" ? union(...top(scope, v.type)) : v.type;
        const annotation = widen(from, leavesOf(scope));
        if (isLeftOut("190") && (isOpen(v.type) || v.depth && scope.generics.length) && contains(annotation, m => m.k === "union" && m.types.filter(o => [double, decimal, bigint].includes(o)).length > 1)) return;
        // A constant for a key can name another literal: ticket 187
        if (isLeftOut("187") && v.depth && scope.generics.some(q => q.isKey) && contains(annotation, m => m.k === "keyof" || m.k === "union" && m.types.some(o => o.k === "literal"))) return;
        // A literal in a `T` doesn't become a `double` next to another type parameter: ticket 194
        if (isLeftOut("194") && isOpen(v.type) && isOpen(annotation) && contains(annotation, m => m === double || m === decimal)) return;
        if (hasOpenDictionary(scope, v.type, annotation) || hasOpenRecord(scope, v.type, annotation)) return;
        // After a call, the constant can be any member.
        return isMisread(annotation) ? x`((c: ${source(annotation)}): ${source(annotation)} => c)(${v})` : { ...v, type: undefined, annotation };
    },
    // Calls of functions in variables
    apply: scope => {
        const e = find(scope, every(m => isFunction(m) && !m.generics.length));
        if (!e) return;
        const parameters = e.top[0].parameters;
        const args = parameters.filter((q, i) => !(q.optional && parameters.slice(i).every(o => o.optional || o.rest) && chance(0.3))).flatMap(q => q.rest ? some(pick([0, 1, 2]), () => q.type.k === "array" ? make(scope, q.type.type) : undefined) : [make(scope, q.type)]);
        return args.includes(undefined) ? undefined : x`${e}(${joined(args)})`;
    },
    // A function that converts to a type with other parameters
    adapt: scope => {
        const inner = () => randomType(pick([0, 0, 1]));
        const accepted = inner();
        const hasRest = chance(0.6);
        const parameters = [...some(pick([0, 1, 2]), i => ({ name: `p${i}`, type: inner(), optional: false, rest: false })), ...hasRest ? [{ name: "r", type: array(accepted), optional: false, rest: true }] : []];
        const count = Math.max(1, parameters.length + pick([-1, 0, 0, 1]));
        const own = some(count, i => ({ name: `q${i}`, type: i < parameters.length && !parameters[i].rest ? parameters[i].type : hasRest ? accepted : parameters.at(-1)?.type ?? accepted, isAnnotated: chance(0.6), optional: chance(0.2) }));
        const returned = pick(own);
        const result = chance(0.7) ? returned.type : widen(returned.type);
        const list = own.map((q, i) => `${q.name}${q.isAnnotated && q.optional && own.slice(i).every(o => o.optional && o.isAnnotated) ? "?" : ""}${q.isAnnotated ? `: ${source(q.type)}` : ""}`).join(", ");
        const hasRecord = chance(0.3);
        return { ...word(`(${list}) => ${hasRecord ? `({ a: ${returned.name} })` : returned.name}`), annotation: { k: "function", generics: [], parameters, result: hasRecord ? record({ a: prop(result) }) : result } };
    },
    library: scope => {
        const e = find(scope, every(isList));
        if (!e) return;
        const r = random();
        // Its elements keep undeclared properties if they have a function with a parameter: ticket 182
        if (isLeftOut("182") && isOpen(e.type) && e.top.some(m => contains(m, o => o.name === "Json") || contains(m, o => isFunction(work(o, aliases)) && work(o, aliases).parameters.length))) return;
        if (r < 0.2) return x`${e}.filter(c => ${pick(["yes", "no", "c !== undefined"])})`;
        const body = r < 0.5 ? word("c") : r < 0.7 ? word("({ x: c })") : r < 0.8 ? word("[c, c]") : operand(scope);
        return body && x`${e}.map(${pick(["c", "c", `(c: ${source(union(...top(scope, e.type).flatMap(m => m.k === "array" ? [m.type] : m.elements.map(q => q.type))))})`])} => ${/^\{/.test(body.text) ? x`(${body})` : body})`;
    },
    match: scope => {
        const v = find(scope, all => all.length > 1) ?? find(scope, all => all.length > 0);
        if (!v || isSpreadOfUnion(scope, v.type)) return;
        // A `T` next to the rest of a pattern stays whole if it has functions: ticket 196
        if (isLeftOut("196") && contains(v.type, m => m.k === "ref" && m.name === "Omit" && isOpen(m)) && scope.generics.some(q => q.bound && contains(q.bound, isLabelled))) return;
        const handled = shuffle(v.top.filter(m => !isParameter(m))).slice(0, pick([1, 2, 3]));
        if (!handled.length) return;
        const handlers = handled.map(m => {
            const t = isRecord(m) && chance(0.3) ? record(Object.fromEntries(Object.entries(m.props).slice(0, 1))) : m;
            const read = isRecord(t) && Object.keys(t.props).length ? x`c.${pick(Object.keys(t.props))}` : isFunction(t) && !t.parameters.length && !t.generics.length ? word("c()") : word("c");
            const result = pick([read, read, word("c"), operand(scope) ?? word("c")]);
            return x`(c: ${source(t)}) => ${/^\{/.test(result.text) ? x`(${result})` : result}`;
        });
        const rest = pick([word("rest"), word(`"other"`), operand(scope) ?? word("rest")]);
        if (handled.length === v.top.length && chance(0.9)) return x`match(${v}, ${joined(handlers)})`;
        return x`match(${v}, ${joined([...handlers, x`rest => ${/^\{/.test(rest.text) ? x`(${rest})` : rest}`])})`;
    },
    // Calls of the functions of the program that come before
    call: (scope, _, current) => {
        const callable = current.functions.filter(q => q.type && !q.isDropped && q.at < (scope.at ?? Infinity));
        if (!callable.length) return;
        // The later ones have been called least.
        const q = scope.isModule ? callable.toSorted((a, b) => a.calls - b.calls)[0] : pick(callable);
        const types = new Map();
        for (const { name, bound, isKey } of q.generics) {
            const filled = bound && fill(bound, types);
            const own = leavesOf(scope).find(leaf => print(leaf.bound ?? never) === print(bound ?? never));
            if (isKey) {
                const names = attempt(() => members(work(filled, aliases)));
                if (!names?.length) return;
                types.set(name, names.every(m => m.k === "literal") && chance(0.7) ? pick(names) : union(...names));
            }
            else types.set(name, own && chance(0.6) ? own : filled ? refine(filled) : chance(0.3) ? randomChoice(() => randomType(1)) : randomType(2, scope.vars.length && chance(0.5) ? leavesOf(scope) : []));
        }
        const args = q.parameters.map(o => make(scope, fill(o.type, types)));
        if (args.includes(undefined)) return;
        q.calls++;
        // An inferred `{ x: undefined }` is accepted for a `{ x?: … }`: ticket 155
        // Nor does a read with a `K` find out that the key can be missing if `T` is a union of dictionaries: ticket 181
        // Its type argument can be a dictionary inside of a record, which the `.d.ts` file writes as a record: ticket 189
        const hasInnerDictionary = q.generics.some(({ bound }) => bound && contains(bound, m => isRecord(m) && m.index) && !(isRecord(bound) && bound.index));
        // The `undefined` of an optional property gets lost in an inferred type argument: ticket 180
        const isOptionalRead = args.some(o => o.depth && o.top?.includes(missing));
        const isInferred = chance(0.4) && !(isLeftOut("180") && isOptionalRead) && !(isLeftOut("189") && hasInnerDictionary) && !(isLeftOut("181") && q.generics.some(o => o.isKey) && contains(q.generics[0].bound, m => isRecord(m) && m.index)) && !(isLeftOut("155") && q.generics.some(({ bound }) => bound && contains(bound, m => isRecord(m) && Object.values(m.props).some(o => o.optional))));
        return x`${{ text: q.name, uses: [q.name] }}${isInferred || !types.size ? "" : `<${[...types.values()].map(source).join(", ")}>`}(${joined(args)})`;
    },
    // Small generic functions with a declared result, and a call
    declare: scope => {
        const bound = chance(0.75) ? record(randomRecord(() => randomType(0)).props) : pick([union(double, bigint), array(string), union(numbers[0], double), boolean]);
        const T = { k: "param", name: "A", bound }, K = { k: "param", name: "B", bound: { k: "keyof", type: T } };
        const all = [T, K];
        const names = isRecord(bound) ? Object.keys(bound.props) : [];
        const name = names.length ? pick(names) : undefined;
        const parts = name ? [{ k: "access", type: T, key: literal("string", name) }, { k: "keyof", type: T }, { k: "access", type: T, key: K }, { k: "ref", name: "Omit", args: [T, literal("string", name)] }, { k: "mapped", name: "Q", keys: { k: "keyof", type: T }, modifier: pick(["", "?"]), type: pick([bigint, { k: "access", type: T, key: { k: "param", name: "Q" } }]) }] : [];
        const wraps = [t => t, t => t, t => t, t => array(t), t => record({ x: prop(t) }), t => orderly(t, missing)];
        const part = parts.length ? pick(parts) : T;
        const result = parts.length ? pick(wraps)(part) : pick([double, bigint, T, union(double, bigint)]);
        const local = { generics: all, vars: [{ name: "v", type: T }, { name: "k", type: K }] };
        const declared = name && bound.props[name].type;
        // Mostly one that TypeScript accepts for the result
        const likely = part.k === "keyof" ? [() => word("k"), () => word(JSON.stringify(name)), () => word(JSON.stringify(name))]
            : part.k === "access" ? part.key === K ? [() => word("v[k]"), () => word("v[k]"), () => word(value(declared) ?? "v")] : [() => word(value(declared) ?? "v"), () => word(`v.${name}`)]
            : part.k === "ref" ? [() => word(`(({ ${name}, ...r }) => r)(v)`), () => word("v"), () => word("{ ...v }")]
            : part.k === "mapped" ? [() => word("v"), () => word("{}"), () => word(`{ ${name}: ${value(declared) ?? "v"} }`)] : undefined;
        const body = name && likely && chance(0.75) ? pick(likely)() : name
            ? pick([() => word(value(declared) ?? "v"), () => word(JSON.stringify(name)), () => word("k"), () => word("v[k]"), () => word(`v.${name}`), () => word("v"), () => kinds.merge(local), () => kinds.pattern(local), () => word("{}"), () => word(`{ ${name}: ${value(declared) ?? "v"} }`)])()
            : pick([() => word("-v"), () => word("v"), () => word("v * v"), () => word("v + 1"), () => word(value(bound) ?? "v"), () => word("v && yes")])();
        if (!body || body.uses.some(use => use !== "v" && use !== "k")) return;
        const wrapped = result.k === "array" ? x`[${body}]` : result.k === "record" ? x`{ x: ${body} }` : body;
        const argument = refine(bound), keyNames = attempt(() => members(work({ k: "keyof", type: argument }, aliases))) ?? [];
        const v = value(argument), chosen = keyNames.filter(m => m.k === "literal");
        if (!v || name && !chosen.length) return;
        const k = pick(chosen);
        return x`(${{ text: `<A extends ${source(bound)}${name ? ", B extends keyof A" : ""}>(v: A${name ? ", k: B" : ""}): ${source(result)} => `, uses: [] }}${/^\{/.test(wrapped.text) ? x`(${wrapped})` : wrapped})<${source(argument)}${name ? `, ${source(chance(0.7) ? k : union(...chosen))}` : ""}>(${v}${name ? `, ${print(k)}` : ""})`;
    },
    constant: scope => {
        const t = chance(0.3) ? randomChoice(() => randomType(1)) : randomType(2);
        const e = fresh(scope, t);
        return e && { ...e, annotation: chance(0.7) && !isMisread(t) ? t : undefined };
    },
    regular: () => ({ ...word("/a/"), annotation: chance(0.7) ? pick([record({}), record({ a: prop(string, true) })]) : undefined }),
};
const chosenKinds = Object.entries({ arithmetic: 4, bits: 1, compare: 2, logic: 1.5, text: 1.5, choose: 3, narrow: 4, orElse: 2, object: 2, merge: 6, list: 1.5, combine: 4, read: 4, pattern: 4, convert: 4, apply: 2, adapt: 2, library: 2, match: 3, call: 2, declare: 3, constant: 1, regular: 0.1 }).flatMap(([name, weight]) => Array(Math.round(weight * 10)).fill(name));

const randomBound = () => {
    const r = random();
    if (r < 0.3) return undefined;
    if (r < 0.62) return randomRecord(() => randomType(1));
    if (r < 0.75) return randomChoice(() => randomType(1));
    if (r < 0.80) return array(randomType(1));
    if (r < 0.84) return randomDictionary(() => randomType(1));
    if (r < 0.88) return orderly(string, nothing, missing);
    return pick([union(double, bigint), bigint, double, boolean, string, union(F, G), union(numbers[0], numbers[1])]);
};
const newFunction = at => {
    const generics = [];
    if (chance(0.6)) {
        const T = { k: "param", name: "T", bound: randomBound() };
        generics.push(T);
        const r = random();
        // A read of `v.x` keeps undeclared properties if the constraint mentions another type parameter: ticket 153
        if (r < 0.2) generics.push({ k: "param", name: "U", bound: !isLeftOut("153") && chance(0.5) ? record({ x: prop(T) }) : randomBound() });
        else if (r < 0.45 && T.bound && attempt(() => every(isRecord)(members(work(T.bound, aliases)))) && !(isLeftOut("181") && T.bound.k === "union" && isDictionary(T.bound.types))) generics.push({ k: "param", name: "K", bound: { k: "keyof", type: T }, isKey: true });
    }
    const leaves = generics.filter(q => !q.isKey);
    const parameters = some(pick([1, 2, 2, 3]), i => {
        const type = leaves[i] ?? (chance(0.35) ? randomChoice(() => randomType(1, leaves)) : chance(0.2) ? randomType(0) : randomType(2, leaves));
        return { name: `v${i}`, type };
    });
    if (generics.some(q => q.isKey)) parameters.push({ name: "k", type: generics.at(-1), keyOf: "T" });
    return { name: `fn${at}`, at, generics, parameters, vars: [...parameters], steps: [], calls: 0, count: 0 };
};
const newProgram = i => {
    const functions = [];
    return { i, state: (Number(seed0) * 7919 + i * 104729) | 0, functions, module: { isModule: true, generics: [], vars: [], steps: [], count: 0 }, helperLines: helpers.split("\n").length };
};
const expressions = {};
const addStep = (scope, program, chosen = pick(chosenKinds)) => {
    hasWhole = false;
    const e = attempt(() => kinds[chosen](scope, 0, program));
    if (!e || hasWhole && isLeftOut("176") || e.text.length > 1500) return false;
    const annotation = e.annotation && source(e.annotation);
    if (hasWhole && isLeftOut("176")) return false;
    scope.steps.push({ name: `${scope.isModule ? "c" : "s"}${scope.count++}`, kind: chosen, text: e.text, annotation, uses: [...new Set(e.uses)] });
    return true;
};
/** Adds steps to all parts of a program. */
const grow = (program, round) => {
    aliases = program.declared?.aliases ?? knownTypes;
    state = program.state;
    if (round === 0) {
        const n = pick([1, 2, 2, 3]);
        for (let at = 0; at < n; at++) program.functions.push(newFunction(at));
        for (let i = 0; i < 2; i++) addStep(program.module, program, "constant");
    }
    for (const scope of program.functions) {
        if (scope.isDropped) continue;
        for (let i = 0, added = 0; i < 12 && added < 2; i++) if (addStep(scope, program)) added++;
    }
    for (let i = 0, added = 0; i < 12 && added < 2; i++) if (addStep(program.module, program)) added++;
    // Function bodies only have something to compare when they are called.
    if (round > 0) { for (let i = 0; i < program.functions.length + 1; i++) addStep(program.module, program, "call"); }
    program.state = state;
};
/** The text of a program, and which step is on which line */
const write = program => {
    const lines = helpers.split("\n").slice(0, -1), places = [];
    const add = (line, place) => {
        lines.push(line);
        places[lines.length] = place;
    };
    const step = s => `const ${s.name}${s.annotation ? `: ${s.annotation}` : ""} = ${s.text};`;
    for (const q of program.functions) {
        if (q.isDropped) continue;
        const generics = q.generics.map(t => t.name + (t.bound ? ` extends ${print(t.bound)}` : "")).join(", ");
        add(`export const ${q.name} = ${generics && `<${generics}>`}(${q.parameters.map(v => `${v.name}: ${print(v.type)}`).join(", ")}) => {`, { drop: q });
        for (const s of q.steps) add(`    ${step(s)}`, { drop: s, scope: q });
        add(`    return { ${q.steps.map(s => s.name).join(", ")} };`, { drop: q });
        add("};", { drop: q });
    }
    for (const s of program.module.steps) add(`export ${step(s)}`, { drop: s, scope: program.module });
    program.places = places;
    return lines.join("\n") + "\n";
};
/** Leaves out steps, and those that use them. */
const drop = (program, dropped) => {
    for (const q of program.functions) {
        if (dropped.has(q)) q.isDropped = true;
        if (q.isDropped) dropped.add(q);
    }
    const scopes = [...program.functions, program.module];
    for (const scope of scopes) {
        const names = new Set([...program.functions.filter(q => q.isDropped).map(q => q.name)]);
        scope.steps = scope.steps.filter(s => {
            if (!dropped.has(s) && !s.uses.some(use => names.has(use))) return true;
            names.add(s.name);
            return false;
        });
        scope.vars = scope.vars.filter(v => !names.has(v.name));
        scope.pool = undefined;
    }
};

const dir = mkdtempSync(join(tmpdir(), "exported-values-")) + "/";
if (!KEEP) process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
else console.log(dir);
writeFileSync(dir + "package.json", `{ "type": "module" }`);
let directories = 0;
const crashes = [], unplaced = [];
/** Compiles programs into a directory of their own, and returns the errors of each. */
const compile = programs => {
    const name = directories++, source = `${dir}${name}/`;
    mkdirSync(source);
    for (const p of programs) {
        writeFileSync(`${source}p${p.i}.ts`, write(p));
        p.out = `${dir}out${name}/p${p.i}`;
    }
    writeFileSync(source + "tsconfig.json", JSON.stringify({ compilerOptions: { static: true, declaration: true, target: "esnext", module: "nodenext", rootDir: ".", outDir: `../out${name}`, types: [] }, include: ["*.ts"] }));
    const { stdout, stderr, error } = spawnSync(resolve(binary), ["-p", source, "--pretty", "false"], { encoding: "utf8", maxBuffer: 1 << 28 });
    if (error) throw error;
    if (stderr) {
        if (programs.length > 1) return new Map([...compile(programs.slice(0, programs.length / 2)), ...compile(programs.slice(programs.length / 2))]);
        // The message, and the function of the checker that failed
        return new Map([[programs[0], [{ crash: `${stderr.split("\n")[0]} in ${/\n\S*\/internal\/(\S+)\(/.exec(stderr)?.[1]}` }]]]);
    }
    const errors = new Map();
    for (const line of stdout.split("\n").filter(line => /error TS/.test(line) && !/^\s/.test(line))) {
        const m = /p(\d+)\.ts\((\d+),(\d+)\): error TS(\d+): (.*)/.exec(line);
        // An error without a place, see ticket 95
        if (!m) {
            unplaced.push(line);
            continue;
        }
        const p = programs.find(q => q.i === +m[1]);
        errors.set(p, [...errors.get(p) ?? [], { at: +m[2], column: +m[3], code: m[4], message: m[5] }]);
    }
    return errors;
};
const counts = { written: {}, rejected: {}, compared: {}, codes: {}, wrong: {} };
const add = (count, name, n = 1) => count[name] = (count[name] ?? 0) + n;
/** Leaves out what has an error. Returns whether there was one. */
const leaveOut = (p, errors) => {
    if (!errors) return false;
    if (errors[0].crash) {
        p.crash = errors[0].crash;
        // Both crash only if the program also has an error.
        const isKnown = isLeftOut("179") && /in ast.\(\*Node\).Expression$/.test(p.crash) || isLeftOut("188") && /in checker.(?:someType|\(\*Checker\).getUnionTypeEx)$/.test(p.crash);
        if (isKnown) totals.knownCrashes++;
        else crashes.push(p);
        return false;
    }
    const dropped = new Set();
    for (const e of errors) {
        const place = p.places[e.at];
        if (!place) throw new Error(`An error in the helpers: ${e.at} ${e.message}`);
        if (!dropped.has(place.drop)) {
            if (place.drop.kind) add(counts.rejected, place.drop.kind);
            add(counts.codes, e.code);
            if (ERRORS === e.code) console.log(`${p.i}: ${place.drop.text ? `${place.drop.annotation ?? ""} = ${place.drop.text}` : write(p).split("\n")[e.at - 1]}\n    ${e.column} ${e.message}`);
        }
        dropped.add(place.drop);
    }
    drop(p, dropped);
    return true;
};
/** Reads the types of all steps from the `.d.ts` file. */
const readTypes = p => {
    const declared = parseDeclarations(readFileSync(`${p.out}.d.ts`, "utf8"));
    for (const [name, a] of knownTypes) declared.aliases.set(name, a);
    p.declared = declared;
    const typeOf = name => (t => t instanceof Unsupported ? undefined : t)(declared.values.get(name));
    const addVars = (scope, find) => {
        const known = new Set(scope.vars.map(v => v.name));
        for (const s of scope.steps) {
            const type = known.has(s.name) ? undefined : find(s.name);
            if (type) scope.vars.push({ name: s.name, type });
        }
        scope.pool = undefined;
    };
    for (const q of p.functions) {
        if (q.isDropped) continue;
        q.type = typeOf(q.name);
        addVars(q, name => q.type?.result.props?.[name]?.type);
    }
    addVars(p.module, typeOf);
};

const totals = { values: 0, parts: 0, uncompared: 0, panics: 0, knownCrashes: 0 };
/**
 * Runs a program and compares its exports. Returns the first false type, and lists the kinds of expressions of all in `kinds`. KIND
 * ignores all other expressions, which helps to search for one bug among others.
 */
const check = async (p, count = false) => {
    const { values, ...declared } = parseDeclarations(readFileSync(`${p.out}.d.ts`, "utf8"));
    for (const [name, a] of knownTypes) declared.aliases.set(name, a);
    let module, runtime;
    try {
        module = await import(pathToFileURL(`${p.out}.js`).href);
        runtime = await import(pathToFileURL(join(p.out, "../ts-static-runtime.mjs")).href).catch(() => ({}));
    }
    catch (e) {
        // `bigint` operators can throw a RangeError, for `%` by zero, a negative exponent or a number that is too large.
        if (e instanceof RangeError || KIND) {
            if (count) totals.panics++;
            return undefined;
        }
        const line = /\.js:(\d+):/.exec(e.stack ?? "")?.[1];
        return { kind: "threw", path: "", text: `threw ${e}`, kinds: ["threw"], source: line && readFileSync(`${p.out}.js`, "utf8").split("\n")[line - 1] };
    }
    const program = { ...declared, kinds: { Box: module.Box, Error: runtime.Error, decimal: runtime.decimal } };
    const all = [];
    /** Compares one value. `step` made it, and `exported` is the step of the module that exports it. */
    const compareStep = (value, type, step, exported) => {
        const found = attempt(() => {
            if (!type || type instanceof Unsupported) throw type ?? new Unsupported("No type");
            let parts = 0;
            const wrong = compare(value, type, program, "", () => parts++);
            if (count) {
                totals.values++;
                totals.parts += parts;
                add(counts.compared, step.kind);
            }
            return { wrong };
        });
        if (!found && count) totals.uncompared++;
        const wrong = found?.wrong;
        if (wrong && (!KIND || KIND === step.kind)) all.push({ ...wrong, step: exported, inner: step, type: print(type) });
    };
    for (const s of p.module.steps) {
        const type = values.get(s.name), value = module[s.name];
        if (SHOW && count) console.log(`${s.name}: ${type instanceof Unsupported ? type.message : print(type)} = ${show(value)}`);
        // The result of a function has the result of each of its steps.
        const q = s.kind === "call" && p.functions.find(o => s.uses.includes(o.name) && s.text.startsWith(o.name));
        const isWhole = q && isRecord(type) && isPlain(value) && Reflect.ownKeys(value).every(name => type.props[name]) && Object.keys(type.props).every(name => Object.hasOwn(value, name));
        if (!isWhole) compareStep(value, type, s, s);
        else for (const inner of q.steps) compareStep(value[inner.name], type.props[inner.name].type, inner, s);
    }
    return all.length ? { ...all[0], kinds: all.map(found => found.inner.kind) } : undefined;
};
/** Leaves out steps as long as there is a false type of the same kind. */
const reduce = async (p, original) => {
    let last = original;
    const isStillWrong = async () => {
        const errors = compile([p]).get(p);
        if (errors?.[0].crash) return original.kind === "crash" ? original : undefined;
        if (errors || original.kind === "crash") return undefined;
        const found = await check(p);
        return found?.kind === original.kind && found.inner?.kind === original.inner?.kind ? found : undefined;
    };
    const save = () => [...p.functions, p.module].map(scope => [scope, scope.steps, scope.isDropped]);
    const without = async dropped => {
        const before = save();
        drop(p, dropped);
        const found = await isStillWrong();
        if (found) return last = found, true;
        for (const [scope, steps, isDropped] of before) Object.assign(scope, { steps, isDropped });
        return false;
    };
    const needed = original.step;
    if (needed) await without(new Set(p.module.steps.filter(s => s !== needed && !needed.uses.includes(s.name))));
    for (const s of p.module.steps.toReversed()) if (p.module.steps.length > 1 && p.module.steps.includes(s)) await without(new Set([s]));
    for (const q of p.functions.toReversed()) {
        if (q.isDropped || await without(new Set([q]))) continue;
        for (const s of q.steps.toReversed()) if (q.steps.includes(s)) await without(new Set([s]));
    }
    compile([p]);
    return last;
};

const programs = Array.from({ length: +N }, (_, i) => newProgram(i)).filter(p => !ONLY || p.i === +ONLY);
let running = programs;
const rounds = 5;
for (let round = 0; round < rounds; round++) {
    for (const p of running) grow(p, round);
    let errors = compile(running);
    // A syntax error hides all other errors.
    while ([...errors.values()].flat().some(e => /^(?:1|17)\d{3}$/.test(e.code) && e.code !== "1117")) {
        for (const p of running) leaveOut(p, errors.get(p));
        running = running.filter(p => !p.crash);
        errors = compile(running);
    }
    let again = running.filter(p => leaveOut(p, errors.get(p)));
    running = running.filter(p => !p.crash);
    // Without the steps that have errors, only a few programs still have one.
    for (let i = 0; again.length && i < 4; i++) {
        const more = compile(again);
        again = again.filter(p => leaveOut(p, more.get(p)));
    }
    running = running.filter(p => !p.crash && !again.includes(p));
    for (const p of running) readTypes(p);
}
const wrong = [];
for (const p of running) {
    for (const s of [...p.functions.flatMap(q => q.isDropped ? [] : q.steps), ...p.module.steps]) add(counts.written, s.kind);
    if (SHOW) console.log(`// ${p.i}\n${write(p)}`);
    const found = await check(p, true);
    if (found) wrong.push([p, found]);
    for (const kind of new Set(found?.kinds)) add(counts.wrong, kind);
}
const describe = (p, found) => `WRONG program ${p.i}, ${found.kind}\n${write(p).replace(helpers, "")}${found.step ? `${found.step === found.inner ? "" : `${found.step.name}.`}${found.inner.name}: ${found.type}\n` : ""}${found.text}${found.source ? `\n${found.source.trim()}` : ""}`;
for (const [p, found] of wrong.slice(0, +WRONG)) console.log(describe(p, await reduce(p, found)) + "\n");
if (wrong.length > +WRONG) console.log(`Also wrong: ${wrong.slice(+WRONG).map(([p]) => p.i).join(", ")}\n`);
for (const p of crashes) console.log(`${describe(p, await reduce(p, { kind: "crash", text: p.crash }))}\n`);
if (wrong.length || crashes.length) process.exitCode = 1;
const sum = count => Object.values(count).reduce((a, b) => a + b, 0);
const table = Object.fromEntries(Object.keys(kinds).map(kind => [kind, `${counts.written[kind] ?? 0} of ${(counts.written[kind] ?? 0) + (counts.rejected[kind] ?? 0)}, ${counts.compared[kind] ?? 0} values`]));
if (TABLE) console.log(table, Object.entries(counts.codes).sort((a, b) => b[1] - a[1]).slice(0, 25).map(e => e.join(": ")).join(", "));
console.log({ seed: seed0, programs: programs.length, compared: running.length, steps: sum(counts.written), rejected: sum(counts.rejected), ...totals, wrong: wrong.length, crashes: crashes.length, ...wrong.length ? { wrongIn: counts.wrong } : {}, ...unplaced.length ? { unplaced: unplaced.slice(0, 5) } : {} });
