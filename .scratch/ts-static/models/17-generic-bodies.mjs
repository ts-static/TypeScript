// Compares generic functions of several steps with the same functions written for the type arguments (ADR 0006). Model 8 does this
// for one `match` or one conversion. Here, each step reads a property, matches, spreads, compares, converts, or joins values, and
// can use the results of earlier steps. It has no model of the rules, and relies on the compiler being right for the written function.
//
// Both programs have the same text, because the written one declares `type T = …`. There is one exception: a read from a `T` goes
// through its constraint, so the written function converts the value to the constraint first (ticket 48).
//
// - A step with an error is left out of both functions, together with the steps that use it. The errors that only one of the
//   functions has are counted by their code.
// - A handler that is never reached for these type arguments is left out of the written function. So is a comparison that is never
//   true, which is replaced by `false`. If only the generic function has such an error, many more calls check that leaving it out
//   there changes no result. Other errors in the generic function don't count as wrong, because ts-static is often stricter there.
// - If only the written function has an error of types, such as 2322, the generic one may accept a false type. These are counted
//   as `accepted`, and printed with SHOW=<code>. Those with 18196 come from ticket 146: the written function has a `{}` next to
//   other values, where the generic one has a `T`.
//
// Usage: node 17-generic-bodies.mjs <tsc binary> [seed] [cases] [checkers]
// SHOW=<code> prints steps for which only one function has this error. ONLY=<case> prints the programs of one case. KEEP=1 keeps the files.
import { spawnSync } from "node:child_process";
import {
    mkdirSync,
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    join,
    resolve,
} from "node:path";
import { pathToFileURL } from "node:url";
const [, , binary, seed0 = "1", N = "300", checkers = "4"] = process.argv;
if (!binary) throw new Error("Usage: node 17-generic-bodies.mjs <tsc binary> [seed] [cases] [checkers]");
const { SHOW, ONLY, KEEP, KNOWN = "" } = process.env;
/** Whether to leave out programs that find a known bug, by its ticket. KNOWN=153,155 generates them. */
const isLeftOut = ticket => !KNOWN.split(",").includes(ticket);
let seed = +seed0;
const random = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const chance = p => random() < p;
const pick = a => a[Math.floor(random() * a.length)];
const some = (n, f) => Array.from({ length: n }, f);

// Types. A record maps each key to { type, optional }. `omit` is the type of `{ ...v, key: … }` for a `v` that depends on a parameter.
const named = name => ({ kind: "named", name });
const literal = name => ({ kind: "literal", name });
const parameter = name => ({ kind: "parameter", name });
const record = props => ({ kind: "record", props });
const array = type => ({ kind: "array", type });
const tuple = types => ({ kind: "tuple", types });
const dictionary = type => ({ kind: "dictionary", type });
const prop = (type, optional = false) => ({ type, optional });
const [string, double, bigint, decimal, boolean, nothing, missing, F, G, H] = ["string", "double", "bigint", "decimal", "boolean", "null", "undefined", "F", "G", "H"].map(named);
const functions = [F, G, H];

const print = type => {
    switch (type.kind) {
        case "record":
            return `{ ${Object.entries(type.props).map(([key, p]) => `${key}${p.optional ? "?" : ""}: ${print(p.type)}`).join("; ")} }`.replace("{  }", "{}");
        case "array":
            return `(${print(type.type)})[]`;
        case "tuple":
            return `[${type.types.map(print).join(", ")}]`;
        case "dictionary":
            return `{ [key: string]: ${print(type.type)} }`;
        case "union":
            return type.types.map(print).join(" | ");
        case "omit":
            return `Omit<${print(type.type)}, ${Object.keys(type.props).map(key => `"${key}"`).join(" | ")}> & ${print(record(type.props))}`;
        default:
            return type.name;
    }
};
const members = type => type.kind === "union" ? type.types : [type];
const union = (...types) => {
    const all = types.flatMap(members);
    const distinct = all.filter((type, i) => all.findIndex(other => print(other) === print(type)) === i);
    return distinct.length === 1 ? distinct[0] : { kind: "union", types: distinct };
};
/** Replaces the parts of a type. */
const map = (type, f) => {
    const props = () => Object.fromEntries(Object.entries(type.props).map(([key, p]) => [key, prop(f(p.type), p.optional)]));
    switch (type.kind) {
        case "record":
            return record(props());
        case "array":
            return array(f(type.type));
        case "tuple":
            return tuple(type.types.map(f));
        case "dictionary":
            return dictionary(f(type.type));
        case "union":
            return union(...type.types.map(f));
        case "omit":
            return { ...type, type: f(type.type), props: props() };
        default:
            return type;
    }
};
/** Fills in type parameters, everywhere or only where the type as a whole is one. */
const fill = (type, types) => type.kind === "parameter" ? types[type.name] : map(type, part => fill(part, types));
const fillTop = (type, types) =>
    type.kind === "parameter" ? fillTop(types[type.name], types)
        : type.kind === "union" ? union(...type.types.map(part => fillTop(part, types)))
        : type.kind === "omit" ? union(...members(fillTop(type.type, types)).map(part => part.kind === "record" ? record({ ...part.props, ...type.props }) : part))
        : type;
const contains = (type, f) => {
    let found = f(type);
    map(type, part => (found ||= contains(part, f), part));
    return found;
};
const isParameter = type => type.kind === "parameter";
const isFunction = type => functions.includes(type);
const isAbsent = type => type === nothing || type === missing;

const isLossless = (type, target) => type.kind === "literal" && (target === string || target === boolean);
/** Whether `type` converts to `target`, roughly. Both have no type parameters. */
const converts = (type, target) => {
    if (print(type) === print(target)) return true;
    if (type.kind === "union") return type.types.every(part => converts(part, target));
    if (target.kind === "union") return target.types.some(part => converts(type, part));
    if (type.kind === "literal") return isLossless(type, target) ? /"/.test(type.name) === (target === string) : /^\d/.test(type.name) && [double, bigint, decimal].includes(target);
    if (type.kind === "record" && target.kind === "record") {
        // A property that is `undefined` is left out where it is optional.
        return Object.entries(target.props).every(([key, p]) => type.props[key] ? (p.optional || !type.props[key].optional) && converts(p.optional ? union(...members(type.props[key].type).filter(t => t !== missing), p.type) : type.props[key].type, p.type) : p.optional);
    }
    if (type.kind === "record" && target.kind === "dictionary") return Object.values(type.props).every(p => p.type === missing || converts(p.type, target.type));
    if (type.kind === "tuple") return target.kind === "tuple" ? type.types.length === target.types.length && type.types.every((t, i) => converts(t, target.types[i])) : target.kind === "array" && type.types.every(t => converts(t, target.type));
    return type.kind === target.kind && (type.kind === "array" || type.kind === "dictionary") && converts(type.type, target.type);
};
/** Whether two records have no property in common, which TypeScript reports as error 2559, see ticket 161. */
const isUnrelated = (type, target) =>
    type.kind === "record" && target.kind === "record" && Object.keys(type.props).length > 0
    && Object.keys(target.props).length > 0 && Object.values(target.props).every(p => p.optional) && !Object.keys(target.props).some(key => type.props[key]);
/** Whether some values of a type can fit another one, by their contents. It can say yes too often. */
const mayFit = (type, target) => {
    if (type.kind === "union") return type.types.some(part => mayFit(part, target));
    if (target.kind === "union") return target.types.some(part => mayFit(type, part));
    if (type.kind === "record" && target.kind === "record") {
        return Object.entries(target.props).every(([key, p]) => p.optional || !!type.props[key] && mayFit(type.props[key].type, p.type));
    }
    if (type.kind === "literal" && target.kind === "literal") return type.name === target.name;
    return print(type) === print(target) || converts(type, target) || converts(target, type) || type.kind !== "named" && type.kind !== "literal" && type.kind !== "record" && target.kind !== "named" && target.kind !== "literal";
};
/**
 * Whether a member of a union converts to another one. `c ? v : w`, `v ?? w`, an array literal and the handlers of `match` then drop
 * the first one, also if both have the same declared type: ticket 152. In generic code, this can't happen to a `T`.
 */
const losesMembers = types => {
    const all = members(union(...types));
    return all.some(a => all.some(b => a !== b && !isLossless(a, b) && converts(a, b)));
};

// Random types
const keys = ["x", "y", "q", "h"];
const primitives = [string, string, double, double, bigint, boolean, nothing, missing, decimal];
const literals = [`"a"`, `"b"`, "1", "2", "1.5", "true"].map(literal);
const randomType = (depth, leaves = []) => {
    const r = random();
    if (depth === 0 || r < 0.45) return pick([...primitives, ...literals, F, G, F, G, H, ...leaves, ...leaves, ...leaves, ...leaves, ...leaves, ...leaves, ...leaves]);
    const inner = () => randomType(depth - 1, leaves);
    if (r < 0.75) return randomRecord(inner);
    if (r < 0.82) return array(inner());
    if (r < 0.88) return tuple(some(pick([1, 2]), inner));
    if (r < 0.90) return dictionary(randomType(depth - 1, leaves.inEntries));
    return union(inner(), inner());
};
const randomRecord = inner => record(Object.fromEntries(some(pick([1, 1, 2, 3]), () => [pick(keys), prop(inner(), chance(0.3))])));
/** A type that satisfies the constraint `type`, mostly. */
const refine = type => {
    if (type === string && chance(0.3)) return literals[0];
    if (type === boolean && chance(0.3)) return literals[5];
    if (type.kind === "union") {
        const rest = type.types.filter(() => chance(0.6));
        return union(...(rest.length ? rest : [pick(type.types)]).map(refine));
    }
    if (type.kind === "array") return chance(0.4) ? tuple(some(pick([0, 1, 2]), () => refine(type.type))) : array(refine(type.type));
    if (type.kind !== "record") return map(type, refine);
    const props = {};
    for (const [key, p] of Object.entries(type.props)) {
        if (!p.optional || chance(0.75)) {
            const type = refine(p.type);
            // `{ x: undefined }` is accepted for `{ x?: undefined }`: ticket 155
            const isOnlyUndefined = p.optional && members(type).every(t => t === missing) && isLeftOut("155");
            props[key] = prop(type, p.optional && (isOnlyUndefined || chance(0.6)));
        }
    }
    const extra = pick(keys);
    if (chance(0.4) && !type.props[extra]) props[extra] = prop(randomType(1), chance(0.3));
    return record(props);
};
/** A type to which `type` converts, mostly. */
const widen = (type, leaves) => {
    if (type.kind === "literal" && chance(0.5)) {
        return type.name.startsWith(`"`) ? string : type.name === "true" ? boolean : pick(type.name === "1.5" ? [double, decimal] : [bigint, double, decimal]);
    }
    if (chance(0.15)) return chance(0.5) ? union(type, randomType(1, leaves)) : union(randomType(1, leaves), type);
    if (type.kind === "union") {
        const types = type.types.map(part => widen(part, leaves));
        return union(...chance(0.3) ? types.reverse() : types);
    }
    if (type.kind !== "record") return chance(0.7) ? type : map(type, part => widen(part, leaves));
    const props = {};
    for (const [key, p] of Object.entries(type.props)) {
        if (!chance(0.25)) props[key] = prop(chance(0.6) ? p.type : widen(p.type, leaves), p.optional || chance(0.15));
    }
    const extra = pick(keys);
    if (chance(0.15) && !type.props[extra]) props[extra] = chance(0.5) ? prop(missing) : prop(randomType(1, leaves), true);
    return record(props);
};
/** The text of a value. `types` are the type arguments. */
const value = (type, types) => {
    const inner = part => value(part, types);
    switch (type.kind) {
        case "parameter":
            return inner(types[type.name]);
        case "literal":
            return type.name;
        case "record":
            return `{ ${Object.entries(type.props).filter(([, p]) => !p.optional || chance(0.5)).map(([key, p]) => `${key}: ${inner(p.type)}`).join(", ")} }`;
        case "array":
            return `[${some(pick([0, 1, 2]), () => inner(type.type)).join(", ")}]`;
        case "tuple":
            return `[${type.types.map(inner).join(", ")}]`;
        case "dictionary":
            return `{ ${keys.filter(() => chance(0.4)).map(key => `${key}: ${inner(type.type)}`).join(", ")} }`;
        case "union":
            return inner(pick(type.types));
        case "omit":
            return inner(fillTop(type, types));
    }
    switch (type) {
        case string:
            return pick([`"a"`, `"b"`, `"s"`]);
        case double:
            return pick(["1.5", "1.0", "2"]);
        case decimal:
            return pick(["1.5", "1", "2"]);
        case bigint:
            return pick(["1", "2"]);
        case boolean:
            return pick(["true", "false"]);
        case F:
            return "f";
        case G:
            return "g";
        case H:
            return "h";
        default:
            return type.name;
    }
};

/** The handlers that call the functions in a value, for each place that can have one, in the order of the types. */
const callingHandlers = type => {
    const places = part =>
        isFunction(part) ? [[part, v => `${v}()`]]
            : part.kind === "union" ? part.types.flatMap(places)
            : part.kind === "record" ? Object.entries(part.props).flatMap(([key, p]) => places(p.type).map(([t, call]) => [record({ [key]: prop(t) }), v => call(`${v}.${key}`)]))
            : part.kind === "tuple" && part.types.length ? part.types.flatMap((t, i) => places(t).map(([u, call]) => [tuple(part.types.map((other, j) => i === j ? u : other)), v => call(`${v}[${i}]`)]))
            : [];
    const found = places(type);
    return found.filter(([t], i) => found.findIndex(([other]) => print(other) === print(t)) === i).slice(0, 6);
};
/** A `match` that calls the functions in a value, as lines. Handlers that are never reached can be left out. */
const tellApart = (text, type) => {
    const handlers = callingHandlers(type);
    return handlers.length ? [`match(${text},`, ...handlers.map(([t, call], i) => `(c: ${print(t)}) => \`${i} \${${call("c")}}\`,`), `r => "other",`, ")"] : undefined;
};
const isHandlerText = text => /^(?:\(c: |r => )/.test(text);

const letters = "abcdefghijklmno".split("");
const randomConstraint = () => {
    const r = random();
    const q = () => prop(randomType(1), chance(0.4));
    if (r < 0.25) return { text: "", type: undefined };
    if (r < 0.35) return { text: "Data", type: undefined };
    if (r < 0.40) return { type: union(string, double, ...chance(0.5) ? [nothing] : []) };
    if (r < 0.45) return { type: pick([union(F, G), union(F, G, nothing), union(G, F)]) };
    if (r < 0.55) return { type: array(pick([union(F, G), union(G, F), record({ h: prop(union(F, G)) }), randomType(1)])) };
    if (r < 0.80) return { type: randomRecord(() => randomType(1)), isData: chance(0.3) };
    // Several members that have `q`, told apart by `tag` or not
    const hasTag = chance(0.6);
    return { type: union(...some(pick([2, 2, 3]), (_, i) => record({ ...hasTag ? { tag: prop(literal(`"${letters[i]}"`)) } : {}, q: q(), ...chance(0.3) ? { [pick(["x", "y"])]: q() } : {} }))), isData: chance(0.2) };
};
const isNumberLiteral = type => type.kind === "literal" && /\d/.test(type.name);

const newCase = () => {
    const names = chance(0.4) ? ["T", "U"] : ["T"];
    const leaves = names.map(parameter);
    const constraints = {}, types = {}, wrappers = {};
    for (const name of names) {
        const c = constraints[name] = randomConstraint();
        // A read of `v.x` gives a `T` with undeclared properties and wrong labels: ticket 153
        if (name === "U" && chance(0.1) && !isLeftOut("153")) Object.assign(c, { text: undefined, type: record({ x: prop(parameter("T")) }), isData: false });
        c.text ??= c.isData ? `Data & (${print(c.type)})` : print(c.type);
        types[name] = c.type ? refine(fill(c.type, types)) : chance(0.35) ? union(randomType(1), randomType(1)) : randomType(2);
        // `outer` calls `fn` with a larger type.
        if (!c.type && !c.text && chance(0.2)) wrappers[name] = pick([t => record({ x: prop(t) }), array, t => tuple([t, double]), t => union(t, nothing)]);
    }
    // An entry that is `undefined` gets lost if the type of the entries is a `T`: ticket 159
    leaves.inEntries = leaves.filter(leaf => !isLeftOut("159") || !members(types[leaf.name]).includes(missing));
    leaves.inEntries.entries = leaves.inEntries;
    const inner = { ...types };
    for (const name in wrappers) types[name] = wrappers[name](types[name]);
    const bounds = Object.fromEntries(names.map(name => [name, constraints[name].type ?? named("unknown")]));
    const steps = [];
    const hasNumberLiteral = Object.values(types).some(type => contains(type, isNumberLiteral));
    // Every variable is a parameter or a step.
    const parameters = some(pick([1, 2, 2, 3]), (_, i) => {
        let type = i === 0 && chance(0.5) ? leaves[0] : pick(leaves);
        if (i > 0 && chance(0.2)) type = parametersOf[0];
        else if (chance(0.45)) type = chance(0.4) ? union(type, randomType(2, leaves)) : randomType(2, leaves);
        if (chance(0.06)) type = union(...letters.map(letter => literal(`"${letter}"`)), type);
        parametersOf[i] = type;
        return { name: `v${i}`, type, uses: [] };
    });
    const scope = [...parameters];
    const text = e => typeof e === "string" ? { generic: e, written: e } : e;
    const template = (strings, ...parts) => ({
        generic: String.raw({ raw: strings }, ...parts.map(e => text(e).generic)),
        written: String.raw({ raw: strings }, ...parts.map(e => text(e).written)),
    });
    const joinTexts = (parts, separator) => ({ generic: parts.map(e => text(e).generic).join(separator), written: parts.map(e => text(e).written).join(separator) });
    /** A value whose property is read. In the written function, it is converted to the constraint first. */
    const throughConstraint = (e, type) => {
        const top = fillTop(type, bounds);
        return print(top) === print(type) ? text(e) : { generic: text(e).generic, written: `((c: ${print(top)}) => c)(${text(e).written})` };
    };
    const propertiesOf = type => {
        const present = members(fillTop(type, bounds)).filter(t => !isAbsent(t));
        if (!present.length || !present.every(t => t.kind === "record")) return [];
        const common = [...new Set(present.flatMap(t => Object.keys(t.props)))].filter(key => present.every(t => t.props[key]));
        // A number is converted to an earlier member of the constraint: ticket 156
        const isConverted = key => {
            const declared = members(union(...present.map(t => fill(t.props[key].type, types))));
            const actual = members(fillTop(type, types)).flatMap(t => t.kind === "record" && t.props[key] ? members(filled(t.props[key].type)) : []);
            return isLeftOut("156") && (losesMembers(declared) || actual.some(t => declared.filter(d => converts(t, d)).length > 1));
        };
        return common.filter(key => !isConverted(key)).map(key => ({ key, type: union(...present.map(t => t.props[key].type), ...present.some(t => t.props[key].optional) ? [missing] : []) }));
    };
    const canBeAbsent = type => members(fillTop(type, bounds)).some(isAbsent);
    // What is read through a constraint keeps undeclared properties if the result mentions another type parameter, and what is read
    // from `{ ...v, x: 1 }` does too: ticket 153
    const keepsUndeclared = (type, result) => isLeftOut("153") && members(type).some(t => t.kind === "omit" || isParameter(t) && contains(result, isParameter));
    /** Reads a property of `e`, and sometimes one of the result. */
    const read = (e, type) => {
        const properties = propertiesOf(type);
        if (!properties.length) return undefined;
        const { key, type: found } = pick(properties);
        if (keepsUndeclared(type, found)) return undefined;
        const absent = canBeAbsent(type);
        const source = throughConstraint(e, type);
        const result = absent ? union(found, missing) : found;
        const r = random();
        const expression = absent ? r < 0.7 ? template`${source}?.${key}` : template`${source}?.["${key}"]`
            : r < 0.4 ? template`${source}.${key}`
            : r < 0.6 ? template`${source}["${key}"]`
            : r < 0.8 ? { generic: `((p: ${print(type)}) => { const { ${key} } = p; return ${key}; })(${text(e).generic})`, written: `((p: ${print(fillTop(type, bounds))}) => { const { ${key} } = p; return ${key}; })(${text(e).written})` }
            : { generic: `(({ ${key} }: ${print(type)}) => ${key})(${text(e).generic})`, written: `(({ ${key} }: ${print(fillTop(type, bounds))}) => ${key})(${text(e).written})` };
        return chance(0.3) && read(expression, result) || { expression, type: result };
    };
    /** Adds a handler, whose result can be a `match` with lines of its own. */
    const pushHandler = (step, start, result) => {
        const nested = Array.isArray(result) ? result : [];
        const parent = { isHandler: true, text: template`${start} ${nested[0] ?? template`${result},`}` };
        step.lines.push(parent, ...nested.slice(1).map((line, i) => ({ isHandler: isHandlerText(line), parent, text: text(line + (i === nested.length - 2 ? "," : "")) })));
    };
    const newStep = (variables, build) => {
        const name = `s${steps.length}`;
        const step = { name, uses: variables.map(v => v.name), lines: [] };
        const built = build(step);
        if (!built) return;
        const { type, annotation = chance(0.4) } = built;
        const isWritten = annotation && type && !choosesEarly(type, type);
        // Such a constant has a narrower type than the written one, which can be more exact in the generic function.
        // The label of its function is read as if its type was that of `v` in `const w: F | G | T = v`: ticket 154
        const isWronglyLabelled = isWritten && contains(type, isParameter) && contains(fill(type, types), isFunction) && isLeftOut("154");
        const isNarrowed = isWritten && !isWronglyLabelled && chance(0.25);
        const isCall = isWritten && !isNarrowed;
        step.first = isWritten ? `const ${name}: ${print(type)} =${isCall ? ` ((c: ${print(type)}): ${print(type)} => c)(` : ""}` : `const ${name} =`;
        step.last = isCall ? ");" : ";";
        step.isAnnotated = !!isWritten;
        if (built.expression) step.lines.push({ text: text(built.expression) });
        step.type = type;
        steps.push(step);
        if (type) scope.push(step);
    };
    /** A variable, preferably one whose type depends on a parameter, or a later one. */
    const variable = (condition = () => true) => {
        const found = scope.filter(v => condition(v.type));
        if (!found.length) return undefined;
        const weighted = found.flatMap(v => contains(v.type, isParameter) ? [v, v, v] : [v]);
        return pick(chance(0.3) ? found.slice(-2) : weighted);
    };
    const handlerType = type => {
        const candidates = [...members(type), ...members(fillTop(type, bounds)), ...members(fillTop(type, types)), ...members(fillTop(type, types))].filter(t => t.name !== "unknown" && t.kind !== "omit");
        if (!candidates.length || chance(0.1)) return randomType(2, leaves);
        const one = () => {
            const t = pick(candidates);
            const r = random();
            return r < 0.35 ? t : r < 0.75 ? widen(t, leaves) : refine(t);
        };
        // A value can fit a union by a property that it doesn't have, or that is there with another type.
        if (chance(0.15)) {
            const t = pick(candidates), key = pick(keys);
            const optional = chance(0.5) ? { [pick(keys)]: prop(pick(literals), true) } : {};
            const other = record({ ...chance(0.5) ? t.props : {}, ...optional, [key]: prop(missing) });
            if (t.kind === "record") return union(record({ ...t.props, ...Object.fromEntries(Object.keys(t.props).slice(0, 1).map(key => [key, prop(randomType(0, leaves))])) }), other);
        }
        return chance(0.3) ? union(one(), one()) : one();
    };
    /**
     * Whether a value of another type can enter a union with a `T`. The generic function chooses another member then, before `T` is
     * known, although the value would convert to the type argument (ADR 0004). It is no difference in the behaviour of a `T`.
     */
    const choosesEarly = (type, target) => {
        // A `T` has no type that converts to one of these members, so its contents choose the first that they fit.
        const isMixed = part => part.kind === "union" && part.types.some(t => t.kind === "dictionary") && part.types.some(t => t.kind === "record");
        if (contains(type, isParameter) && contains(filled(target), isMixed)) return true;
        // The members of the constraint are converted at once if the target mentions another type parameter: ticket 164
        const hasSeveral = t => isParameter(t) && members(bounds[t.name]).length > 1;
        if (isLeftOut("164") && members(type).some(t => hasSeveral(t) && members(target).some(other => isParameter(other) && other.name !== t.name))) return true;
        const isUnionOfParameter = part => part.kind === "union" && part.types.some(isParameter);
        const candidates = [];
        contains(type, part => (part.kind !== "union" && !isParameter(part) && candidates.push(part), false));
        // The first member that the type of the value converts to
        const choice = t => members(target).findIndex(member => converts(t, filled(member)) && !isUnrelated(t, filled(member)));
        // `outer` calls the function with a type that is only known in part.
        const inOuter = t => fill(t, Object.fromEntries(names.map(name => [name, wrappers[name]?.(parameter(name)) ?? parameter(name)])));
        const views = t => [fillTop(t, bounds), ...Object.keys(wrappers).length ? [fillTop(inOuter(t), bounds)] : []];
        // The 1.5 of `T | 1.5` could be a `T`: ticket 166
        if (isLeftOut("166") && members(type).some(isParameter) && members(type).some(isNumberLiteral)) return true;
        // The types of the properties choose a member for a part of the value, but only the contents of a `T` do.
        if (target.kind === "union" && members(type).some(t => contains(t, isParameter) && members(filled(t)).some(m => choice(m) < 0))) return true;
        const own = t => members(target).findIndex(member => print(member) === print(t));
        // For a `T`, a property that only the type argument declares can still fit an earlier member, and one that is optional
        // there keeps the constraint from converting to that member.
        const hasMore = (t, m) => {
            const before = members(target).slice(0, choice(m) + 1).map(filled);
            return before.slice(0, -1).some(member => mayFit(m, member))
                || members(fillTop(t, bounds)).some(bound => bound.kind === "record" && before.some(member => member.kind === "record" && Object.keys(member.props).some(key => !bound.props[key])));
        };
        if (target.kind === "union" && members(type).some(t => (isParameter(t) || t.kind === "omit") && own(t) < 0 && members(filled(t)).some(m => m.kind === "record" && hasMore(t, m)))) return true;
        // The literal of `(1 | double) | bigint` becomes a `double` in the written function: ticket 167
        const isMixOfNumbers = part => part.kind === "union" && part.types.filter(t => [bigint, double, decimal].includes(t)).length > 1;
        if (isLeftOut("167") && contains(filled(target), isMixOfNumbers) && contains(fill(type, types), isNumberLiteral)) return true;
        // A function gets no label if a number next to it is converted: ticket 168
        const hasLabels = part => isUnionOfParameter(part) && contains(filled(part), isFunction);
        if (isLeftOut("168") && contains(fill(type, types), isNumberLiteral) && contains(filled(target), t => t === double || t === decimal) && contains(target, hasLabels)) return true;
        // A `T` stays a `T`.
        if (target.kind === "union" && members(type).some(t => contains(t, isParameter) && own(t) >= 0 && members(filled(t)).some(m => choice(m) !== own(t) || members(target).slice(0, own(t)).some(member => mayFit(m, filled(member)))))) return true;
        if (
            target.kind === "union" && members(type).some(t =>
                contains(t, isParameter) && own(t) < 0 && members(filled(t)).some(m =>
                    !views(t).every(view => {
                        const possible = members(view).filter(bound => converts(m, filled(bound)));
                        return possible.length && possible.every(bound => choice(bound) === choice(m));
                    })
                )
            )
        ) return true;
        return contains(target, part => isUnionOfParameter(part) && candidates.some(t => part.types.some(p => isParameter(p) && converts(filled(t), filled(p)))));
    };
    const filled = type => fillTop(fill(type, types), types);
    // `match` converts a `{ y: string }` to `{ x?: string }` in such a union, but a `T` stays whole: ticket 161
    const mixesUnrelated = type => isLeftOut("161") && contains(fill(type, types), part => part.kind === "union" && losesMembers([part]));
    // The constraint of `{ ...v, x: 1 }` is wrong once a handler took a part of its values: ticket 157
    // `rest` is converted to another member of `T | { x: string }`: ticket 160
    const losesRest = type => {
        const all = members(filled(type));
        const required = t => record(Object.fromEntries(Object.entries(t.props).filter(([, p]) => !p.optional)));
        return isLeftOut("160") && all.some(a => a.kind === "record" && all.some(b => b !== a && converts(b, required(a))));
    };
    // Whether a literal fits a `double` or `decimal` depends on whether its type is known: ticket 138
    const widensNumber = (type, target) =>
        isLeftOut("138") && contains(type, isParameter) && contains(filled(target), t => t === double || t === decimal)
        && [types, bounds].some(all => contains(fill(type, all), isNumberLiteral));
    const isSpreadOfUnion = type => contains(type, part => part.kind === "omit" && contains(fill(part.type, bounds), isSplit));
    const isSplit = t => t === boolean || t.kind === "union" || t.kind === "record" && Object.values(t.props).some(p => p.optional);
    const kinds = {
        read: () => {
            const v = variable(type => propertiesOf(type).length > 0);
            return v && newStep([v], () => read(v.name, v.type));
        },
        match: () => {
            const v = variable();
            if (!v) return;
            if (isSpreadOfUnion(v.type) && isLeftOut("157") || losesRest(v.type)) return;
            newStep([v], step => {
                step.lines.push({ text: text(`match(${v.name},`) });
                const handlers = some(pick([1, 2, 2, 3, 4]), () => handlerType(v.type)).filter(t => !mixesUnrelated(t) && !widensNumber(v.type, t));
                if (!handlers.length) return;
                const many = pick([0, 9, 10, 11, 12, 15]);
                const isLong = chance(contains(v.type, t => t.name === `"o"`) ? 0.7 : 0.05);
                if (isLong && chance(0.5)) handlers.unshift(union(...letters.slice(0, many || 1).map(letter => literal(`"${letter}"`))));
                else if (isLong) handlers.unshift(...letters.slice(0, many).map(letter => literal(`"${letter}"`)));
                const results = [];
                const result = (name, type, i) => {
                    const count = results.length;
                    const found = anyResult(name, type, i);
                    if (!losesMembers(results.map(filled))) return found;
                    results.length = count;
                    results.push(string);
                    return text(`"${i}"`);
                };
                const anyResult = (name, type, i) => {
                    const r = random();
                    // The value could become another member than in the written function.
                    if (choosesEarly(v.type, type)) return results.push(string), text(`"${i}"`);
                    if (r < 0.4) return results.push(type), text(name);
                    const found = r < 0.55 ? read(name, type) : undefined;
                    if (found) return results.push(found.type), found.expression;
                    if (r < 0.65) return results.push(v.type), text(v.name);
                    results.push(string);
                    return (r < 0.85 ? tellApart(name, fillTop(type, types)) : undefined) ?? text(`"${i}"`);
                };
                handlers.forEach((type, i) => pushHandler(step, `(h: ${print(type)}) =>`, result("h", type, i)));
                // The type of `rest` has no name in the generic function, so only its functions are called.
                const isRecord = t => contains(filled(t), m => m.kind === "record" || m.kind === "dictionary");
                // The type of `rest` can be a part of a member, to which another result would then convert: ticket 152
                const rest = chance(0.4) && !(isRecord(v.type) && results.some(isRecord)) && !losesMembers([...results, v.type].map(filled)) ? (results.push(v.type), "rest") : (results.push(string), chance(0.5) && tellApart("rest", fillTop(v.type, types)) || `"rest"`);
                pushHandler(step, "rest =>", rest);
                step.lines.push({ text: text(")") });
                return { type: union(...results), annotation: chance(0.5) };
            });
        },
        spread: () => {
            const v = variable(type => {
                const all = members(fillTop(type, bounds));
                return all.every(t => t.kind === "record");
            });
            if (!v) return;
            const key = pick(keys);
            const type = randomType(1);
            const top = fillTop(v.type, bounds);
            const props = { [key]: prop(type) };
            const added = { type: members(v.type).some(t => isParameter(t) || t.kind === "omit") ? { kind: "omit", type: v.type, props } : union(...members(top).map(t => record({ ...t.props, ...props }))) };
            const target = union(...members(top).map(t => record({ ...t.props, ...props })));
            if (losesMembers([filled(added.type)])) return;
            newStep([v], () => {
                // As the type of the constraint, or as its own type
                const isConverted = chance(0.4) && !choosesEarly(added.type, target);
                return { expression: `{ ...${v.name}, ${key}: ${isConverted ? value(type, types) : `((c: ${print(type)}) => c)(${value(type, types)})`} }`, type: isConverted ? target : added.type, annotation: isConverted };
            });
        },
        equal: () => {
            const isData = type => !contains(type, isFunction) && !contains(type, t => isParameter(t) && !/Data/.test(constraints[t.name].text) && (!constraints[t.name].type || contains(constraints[t.name].type, isFunction)));
            const v = variable(isData);
            if (!v) return;
            // A number literal in a type argument doesn't widen in generic code, but does in the written function. That is known: ticket 135.
            const w = variable(type => isData(type) && (!hasNumberLiteral || print(type) === print(v.type)));
            // A number next to a spread of a `T` is said to have no overlap with that of the `T`: ticket 165
            if (w && isLeftOut("165") && [v.type, w.type].some(type => contains(type, t => t.kind === "omit") && contains(filled(type), isNumberLiteral))) return;
            const r = random();
            newStep([v, ...r < 0.6 && w ? [w] : []], step => {
                const top = fillTop(v.type, types);
                // Its type is filled in, because a new value never becomes a `T` (ADR 0004).
                const other = fill(hasNumberLiteral || chance(0.5) ? pick([string, literals[0], nothing, missing]) : r < 0.8 ? pick(members(top)) : widen(top, []), types);
                const right = r < 0.6 && w ? w.name : `((c: ${print(other)}) => c)(${value(other, types)})`;
                step.lines.push({ isComparison: true, text: text(`${v.name} ${chance(0.8) ? "===" : "!=="} ${right}`) });
                return { type: boolean, annotation: false };
            });
        },
        convert: () => {
            const v = variable();
            const top = fillTop(v.type, bounds);
            if (isSpreadOfUnion(v.type) && isLeftOut("157")) return;
            const type = widen(chance(0.6) || contains(top, t => t.name === "unknown") ? v.type : top, leaves);
            if (choosesEarly(v.type, type)) return;
            newStep([v], () => ({ expression: v.name, type, annotation: true }));
        },
        join: () => {
            const isList = type => members(fillTop(type, bounds)).every(t => t.kind === "array" || t.kind === "tuple");
            const r = random();
            const elements = type => union(...members(fillTop(type, bounds)).flatMap(t => t.kind === "array" ? [t.type] : t.types));
            if (r < 0.35) {
                const v = variable(isList), w = variable(isList);
                if (!v) return;
                const element = chance(0.4) ? variable() : undefined;
                const all = chance(0.5) ? [v, w] : [v];
                if (element) all.push(element);
                const parts = all.map(e => e === element ? e.name : `...${e.name}`);
                const type = array(union(...all.map(e => e === element ? e.type : elements(e.type))));
                if (losesMembers([fill(type.type, types), ...all.filter(e => e !== element).map(e => elements(fillTop(e.type, types)))].map(filled))) return;
                newStep(all, () => ({ expression: `[${parts.join(", ")}]`, type }));
                return;
            }
            const v = variable();
            const constant = chance(0.35) ? pick([F, G, string, double, literals[0], H]) : undefined;
            const w = constant ? { name: `((c: ${print(constant)}) => c)(${value(constant, {})})`, type: constant } : variable();
            const used = constant ? [v] : [v, w];
            if (r < 0.88 && losesMembers([v.type, w.type].map(filled))) return;
            if (r < 0.6) newStep(used, () => ({ expression: `b ? ${v.name} : ${w.name}`, type: union(v.type, w.type) }));
            // `v ?? w` has the constraint of `w` as its type, if that is a union: ticket 163
            else if (r < 0.75 && isLeftOut("163") && members(w.type).some(t => isParameter(t) && members(bounds[t.name]).length > 1)) return;
            else if (r < 0.75) newStep(used, () => ({ expression: `${v.name} ?? ${w.name}`, type: union(...members(v.type).filter(t => !isAbsent(t)), w.type) }));
            else if (r < 0.88) newStep(used, () => ({ expression: `[${v.name}, ${w.name}]`, type: chance(0.5) ? array(union(v.type, w.type)) : tuple([v.type, w.type]), annotation: true }));
            else newStep(used, () => ({ expression: `{ x: ${v.name}, h: ${w.name} }`, type: record({ x: prop(v.type), h: prop(w.type) }) }));
        },
        element: () => {
            const v = variable(type => members(fillTop(type, bounds)).every(t => t.kind === "array"));
            if (!v) return;
            const type = union(...members(fillTop(v.type, bounds)).map(t => t.type), missing);
            if (keepsUndeclared(v.type, type)) return;
            newStep([v], () => ({ expression: template`${throughConstraint(v.name, v.type)}[${pick(["0", "1"])}]`, type, annotation: false }));
        },
        // The handlers follow the actual types, so this often needs versions.
        tell: () => {
            const v = variable(type => callingHandlers(fill(type, types)).length > 0);
            if (!v || isSpreadOfUnion(v.type) && isLeftOut("157") || losesRest(v.type)) return;
            newStep([v], step => {
                step.lines.push({ text: text(`match(${v.name},`) });
                const handlers = callingHandlers(fill(v.type, types));
                handlers.forEach(([type, call], i) => step.lines.push({ isHandler: true, text: text(`(c: ${print(type)}) => \`${i} \${${call("c")}}\`,`) }));
                step.lines.push({ isHandler: true, text: text(`rest => "other",`) }, { text: text(")") });
                return { type: string, annotation: false };
            });
        },
        // Another generic function, which the written program has for the type of the argument
        call: () => {
            const v = variable();
            const handlers = some(pick([1, 2]), () => handlerType(v.type)).filter(t => !contains(t, isParameter) && !mixesUnrelated(t) && !widensNumber(v.type, t));
            if (!handlers.length) return;
            if (isSpreadOfUnion(v.type) && isLeftOut("157") || losesRest(v.type)) return;
            newStep([v], step => {
                // It has a name, because the compiler crashes if a function without one would need versions: ticket 151.
                step.before = { generic: `const c${step.name} = <A>(a: A) =>`, written: `const c${step.name} = (a: ${print(v.type)}) =>` };
                step.lines.push({ text: text("match(a,") });
                const isReturned = !losesMembers([...handlers, v.type, string].map(filled));
                handlers.forEach((type, i) => pushHandler(step, `(h: ${print(type)}) =>`, choosesEarly(v.type, type) ? `"${i}"` : isReturned && chance(0.6) ? "h" : tellApart("h", type) ?? `"${i}"`));
                const isRecord = t => contains(filled(t), m => m.kind === "record" || m.kind === "dictionary");
                const canReturnRest = isReturned && !(isRecord(v.type) && handlers.some(isRecord));
                step.lines.push({ isHandler: true, text: text(`rest => ${canReturnRest && chance(0.5) ? "rest" : `"rest"`},`) }, { text: text(");") });
                step.lines.push({ text: { generic: `const ${step.name} = c${step.name}<${print(v.type)}>(${v.name})`, written: `const ${step.name} = c${step.name}(${v.name})` } });
                return { type: undefined };
            });
        },
    };
    const chosen = ["read", "read", "read", "match", "match", "match", "match", "spread", "equal", "equal", "convert", "convert", "join", "join", "element", "tell", "tell", "call"];
    const count = pick([2, 3, 4, 5, 6]);
    for (let i = 0; i < 20 && steps.length < count; i++) kinds[pick(chosen)]();
    const newCall = () => {
        const values = [];
        parameters.forEach(({ type }, i) => {
            // The same value for the same type, so that some comparisons are true
            const j = parameters.findIndex(other => print(other.type) === print(type));
            values.push(j < i && chance(0.5) ? values[j] : value(type, types));
        });
        return [...values, pick(["true", "false"])].join(", ").replace(/\b([fgh])\b(?!:)/g, "$11");
    };
    return { names, constraints, types, inner, wrappers, parameters, steps, calls: some(4, newCall), newCall, isLocal: chance(0.4) };
};
// The types of the parameters of the current case, because a later parameter can repeat an earlier type
const parametersOf = [];

const helpers = `type F = () => string;
type G = () => double;
type H = () => bigint;
const f: F = () => "f";
const g: G = () => 1.5;
const h: H = () => 7;
const f1: F = () => "f", g1: G = () => 1.5, h1: H = () => 7;
`;
/** Writes the files of a case, and remembers which line belongs to what. */
const write = (dir, c, i) => {
    const args = Object.values(c.parameters).map(v => v.name).concat("b").join(", ");
    const signature = types => c.parameters.map(v => `${v.name}: ${print(fill(v.type, types))}`).concat("b: boolean").join(", ");
    const same = Object.fromEntries(c.names.map(name => [name, parameter(name)]));
    c.places = {};
    const body = (which, file, before) => {
        const out = before.split("\n").slice(0, -1);
        const places = c.places[file] = {};
        for (const step of c.steps) {
            if (step.isDropped) continue;
            out.push(step.before?.[which] ?? step.first);
            places[out.length] = { step };
            for (const line of step.lines) {
                if (line.parent?.dropped?.[which]) continue;
                if (line.dropped?.[which]) {
                    if (line.isComparison) out.push(/===/.test(line.text[which]) ? "    false" : "    true");
                    continue;
                }
                out.push("    " + line.text[which]);
                places[out.length] = { step, line };
            }
            out.push(step.last);
        }
        const results = c.steps.filter(step => !step.isDropped).map(step => step.name).join(", ");
        return out.join("\n") + `\nreturn { ${results} };\n}\n`;
    };
    // Outside of the function, the types are known, so `match` tells which labels the functions have.
    c.probes ??= c.steps.filter(step => step.isAnnotated).map(step => ({ step, lines: tellApart("", fill(step.type, c.types))?.slice(1).map(text => ({ text, isHandler: isHandlerText(text) })) })).filter(probe => probe.lines);
    /** Adds the calls to a file. */
    const addCalls = (file, before, calls) => {
        const out = before.split("\n").slice(0, -1);
        const places = c.places[file] ??= {};
        calls.forEach(([name, values], i) => {
            out.push(`export const r${i} = ${name}(${values});`);
            for (const { step, lines } of c.probes) {
                if (step.isDropped) continue;
                out.push(`export const r${i}_${step.name} = match(r${i}.${step.name},`);
                for (const line of lines) {
                    if (line.dropped) continue;
                    out.push("    " + line.text);
                    if (line.isHandler) places[out.length] = { probe: line };
                }
                out.push(";");
            }
        });
        return out.join("\n") + "\n";
    };
    const aliases = c.names.map(name => `type ${name} = ${print(c.types[name])};\n`).join("");
    const generics = c.names.map(name => name + (c.constraints[name].text ? ` extends ${c.constraints[name].text}` : "")).join(", ");
    const wrapped = Object.fromEntries(c.names.map(name => [name, c.wrappers[name]?.(parameter(name)) ?? parameter(name)]));
    const outer = fn => `export const outer = <${generics}>(${signature(wrapped)}) => ${fn}<${c.names.map(name => print(wrapped[name])).join(", ")}>(${args});\n`;
    const fn = `export function fn<${generics}>(${signature(same)}) {\n`;
    const generic = c.calls.flatMap(values => [[`fn<${c.names.join(", ")}>`, values], [`outer<${c.names.map(name => print(c.inner[name])).join(", ")}>`, values]]);
    const files = c.isLocal
        ? { [`g${i}`]: addCalls(`g${i}`, body("generic", `g${i}`, helpers + fn) + outer("fn") + aliases, generic) }
        : {
            [`h${i}`]: body("generic", `h${i}`, helpers + fn),
            [`i${i}`]: `import * as h${i} from "./h${i}.js";\n${helpers}${outer(`h${i}.fn`)}`,
            // The copies must not use the `f` of this file.
            [`g${i}`]: addCalls(`g${i}`, `import { fn } from "./h${i}.js";\nimport { outer } from "./i${i}.js";\n${helpers.replace(`"f"`, `"wrong"`)}${aliases}`, generic),
        };
    files[`s${i}`] = addCalls(`s${i}`, body("written", `s${i}`, helpers + aliases + `function fn(${signature(same)}) {\n`), c.calls.flatMap(values => [["fn", values], ["fn", values]]));
    c.files = files;
    for (const name in files) writeFileSync(`${dir}${name}.ts`, files[name]);
};

const dir = mkdtempSync(join(tmpdir(), "generic-bodies-")) + "/";
if (!KEEP) process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
else console.log(dir);
writeFileSync(dir + "package.json", `{ "type": "module" }`);
const unplaced = [];
let directories = 0;
/** Compiles cases into a directory of their own, and returns the errors of each. If the compiler crashes, searches for the case. */
const compile = list => {
    const name = directories++, source = `${dir}${name}/`;
    mkdirSync(source);
    for (const i of list) {
        write(source, cases[i], i);
        cases[i].out = `${dir}out${name}/`;
    }
    writeFileSync(source + "tsconfig.json", JSON.stringify({ compilerOptions: { static: true, target: "esnext", module: "nodenext", rootDir: ".", outDir: `../out${name}`, types: [] }, include: ["*.ts"] }));
    const { stdout, stderr, error } = spawnSync(resolve(binary), ["-p", source, "--pretty", "false", "--checkers", checkers], { encoding: "utf8", maxBuffer: 1 << 28 });
    if (error) throw error;
    if (stderr) {
        if (list.length > 1) return { ...compile(list.slice(0, list.length / 2)), ...compile(list.slice(list.length / 2)) };
        return { [list[0]]: [{ crash: stderr.slice(0, stderr.indexOf("\n")) }] };
    }
    const errors = {};
    for (const line of stdout.split("\n").filter(line => /error TS/.test(line) && !/^\s/.test(line))) {
        const m = /([ghis]\d+)\.ts\((\d+),\d+\): error TS(\d+): (.*)/.exec(line);
        // An error without a place, see ticket 95
        if (!m) unplaced.push(line);
        else (errors[m[1].slice(1)] ??= []).push({ file: m[1], at: +m[2], code: m[3], message: m[4] });
    }
    return errors;
};

const text = v =>
    typeof v === "function" ? `() => ${text(v())}`
        : Array.isArray(v) ? `[${v.map(text).join(", ")}]`
        : v && typeof v === "object" ? `{ ${Object.keys(v).sort().map(k => `${k}: ${text(v[k])}`).join(", ")} }`
        : typeof v === "bigint" ? `${v}n`
        : JSON.stringify(v) ?? "undefined";
/** The results are exports, because `console.log` accepts no functions. */
const run = async file => {
    try {
        const module = await import(pathToFileURL(file).href);
        return Object.keys(module).filter(key => /^r\d/.test(key)).sort().map(key => `${key}: ${text(module[key])}`);
    }
    catch (e) {
        return ["threw " + String(e.stack ?? e).split("\n").slice(0, 3).join(" ")];
    }
};
const difference = async i => {
    const actual = await run(`${cases[i].out}g${i}.js`), expected = await run(`${cases[i].out}s${i}.js`);
    const at = expected.findIndex((line, j) => line !== actual[j]);
    return at >= 0 || actual.length !== expected.length ? `${cases[i].suspicious ? `The handler was left out in the generic function because of this error: ${cases[i].suspicious}\n` : ""}expected ${expected[at]}\nactual   ${actual[at] ?? actual.at(-1)}` : undefined;
};

// The errors that make handlers and comparisons useless
const neverReached = new Set(["18230", "18231", "18235"]), neverEqual = new Set(["2367", "18262"]);
const typeErrors = new Set(["2322", "2345", "2339", "18196", "18269", "2532", "18048", "18047"]);
const counts = { rejected: {}, accepted: {}, lost: {} };
const add = (count, code) => {
    count[code] = (count[code] ?? 0) + 1;
};
const programs = c => Object.entries(c.files).map(([name, content]) => `// ${name}.ts\n${content.replace(helpers, "")}`).join("\n").replace(/^    /gm, " ");
const describe = e => e.crash ?? `${e.file}:${e.at} ${e.code} ${e.message}`;
const showErrors = (i, title, errors) => {
    if (SHOW && errors.some(e => e.code === SHOW)) console.log(`${title} ${i}\n${programs(cases[i])}\n${errors.map(describe).join("\n")}\n`);
};
/**
 * Leaves out what has an error. Returns whether something remains to be compiled again, or `error` if only the generic function has a
 * handler or comparison that is useless for every type argument.
 */
const leaveOut = (i, errors) => {
    const c = cases[i];
    if (errors[0].crash) return { error: errors[0].crash };
    const found = { generic: new Map(), written: new Map() };
    const others = [];
    let probes = 0;
    for (const e of errors) {
        const place = c.places[e.file]?.[e.at];
        if (place?.probe) {
            if (neverReached.has(e.code)) probes++, place.probe.dropped = true;
            else others.push(e);
        }
        else if (place) {
            const map = found[e.file[0] === "s" ? "written" : "generic"], key = place.line ?? place.step;
            map.set(key, [...map.get(key) ?? [], { ...place, ...e }]);
        }
        else others.push(e);
    }
    if (!found.generic.size && !found.written.size || others.some(e => e.code === "2344")) {
        if (!others.length) return { again: probes > 0 };
        // The type arguments or the calls have an error, in both programs or only in the generic one.
        const isBoth = others.some(e => e.file[0] === "s");
        add(counts.lost, isBoth ? "both" : others[0].code);
        showErrors(i, isBoth ? "BOTH CALLS" : "GENERIC CALL", errors);
        return {};
    }
    const steps = Object.fromEntries(Object.entries(found).map(([which, map]) => [which, new Set([...map.values()].map(list => list[0].step))]));
    for (const which of ["written", "generic"]) {
        for (const list of found[which].values()) {
            const { step, line } = list[0];
            // Its own errors can come from those of a step before it.
            if (step.uses.some(name => [...steps[which]].some(other => other.name === name))) continue;
            if (line && list.some(e => (line.isHandler ? neverReached : line.isComparison ? neverEqual : new Set()).has(e.code))) {
                const isInBoth = which === "written" || line.dropped?.written || line.parent?.dropped?.written;
                // The compiler doesn't report every useless handler of the written function at once.
                if (!isInBoth && steps.written.has(step)) continue;
                // The written function can also know less, such as which texts are left in a `string`. So the results decide, for many calls.
                if (!isInBoth && !c.suspicious) {
                    c.suspicious = describe(list[0]);
                    c.calls.push(...some(40, c.newCall));
                }
                (line.dropped ??= {})[which] = true;
                continue;
            }
            step.isDropped = true;
            if (steps[which === "generic" ? "written" : "generic"].has(step)) continue;
            const e = which === "generic" ? list[0] : list.find(e => typeErrors.has(e.code));
            if (e) add(counts[which === "generic" ? "rejected" : "accepted"], e.code), showErrors(i, `ONLY ${which}`, [e]);
        }
    }
    for (const step of c.steps) {
        if (step.uses.some(name => c.steps.find(s => s.name === name)?.isDropped)) step.isDropped = true;
    }
    return { again: c.steps.some(step => !step.isDropped) };
};

const cases = some(+N, newCase);
const compared = [], wrong = [];
let waiting = cases.map((c, i) => i).filter(i => cases[i].steps.length && (!ONLY || +ONLY === i));
for (let round = 0; waiting.length && round < 12; round++) {
    const errors = compile(waiting);
    const next = [];
    for (const i of waiting) {
        const { error, again } = errors[i] ? leaveOut(i, errors[i]) : { error: await difference(i) };
        if (!errors[i]) compared.push(i);
        if (error) wrong.push([i, error]);
        if (again) next.push(i);
    }
    waiting = next;
}

/** Leaves out steps, handlers and calls as long as the difference remains. */
const reduce = async (i, original) => {
    const c = cases[i];
    const kind = error => /^(?:The handler|expected)/.test(error) ? "" : error.replace(/^\w+:\d+ (\d+) .*/, "$1");
    const isStillWrong = async () => {
        const errors = compile([i])[i];
        if (!errors) return await difference(i);
        if (errors[0].crash) return errors[0].crash;
        if (/^(?:The handler|expected|panic)/.test(original)) return undefined;
        const places = errors.map(e => ({ ...c.places[e.file]?.[e.at], ...e }));
        const inWritten = places.filter(e => e.file[0] === "s");
        const error = places.find(e => e.file[0] !== "s" && e.code === kind(original) && e.line && !inWritten.some(other => other.step === e.step));
        return error && describe(error);
    };
    let last = original;
    const attempt = async (change, undo) => {
        change();
        const error = await isStillWrong();
        if (error && kind(error) === kind(original)) return last = error, true;
        undo();
        return false;
    };
    const uses = step => c.steps.some(s => !s.isDropped && s.uses.includes(step.name));
    for (const step of c.steps.toReversed()) {
        if (!step.isDropped && !uses(step)) await attempt(() => step.isDropped = true, () => step.isDropped = false);
    }
    for (const call of c.calls.slice()) {
        const all = c.calls;
        if (all.length > 1) await attempt(() => c.calls = all.filter(other => other !== call), () => c.calls = all);
    }
    for (const step of c.steps.filter(step => !step.isDropped)) {
        for (const line of step.lines.filter(line => line.isHandler && !/^r(est)? =>/.test(line.text.generic))) {
            const before = line.dropped;
            if (!before?.generic || !before.written) await attempt(() => line.dropped = { generic: true, written: true }, () => line.dropped = before);
        }
    }
    const probes = c.probes;
    await attempt(() => c.probes = [], () => c.probes = probes);
    write(dir + "0/", c, i);
    return last;
};
for (const [i, error] of wrong.slice(0, 4)) {
    const reduced = await reduce(i, error);
    console.log(`WRONG case ${i}\n${programs(cases[i])}\n${reduced}\n`);
}
if (wrong.length > 4) console.log(`Also wrong: ${wrong.slice(4).map(([i]) => i).join(", ")}\n`);
if (wrong.length) process.exitCode = 1;
const steps = compared.flatMap(i => cases[i].steps.filter(step => !step.isDropped)).length;
console.log({ seed: seed0, cases: cases.length, functions: compared.length, steps, calls: compared.length * 8, wrong: wrong.length, ...counts, ...unplaced.length ? { unplaced } : {} });
