// The rules of docs/ts-static/type-theory.md for recursive types: conversions, calls of converted functions, and fit.
// A type is a name, and each name stands for a union of plain types whose parts are names again. So types can refer
// to themselves in every position, also in parameters. `≤` is the largest relation that the rules allow.
// Usage: node 10-recursive-types.mjs [cases] [first case] [assume]
// assume: accepts a pair of types after looking only one level deep, which has to give a counterexample.
let seed = 1;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const pick = a => a[rnd(a.length)];
const N = +process.argv[2] || 4000, FROM = +process.argv[3] || 0, ASSUME = process.argv.includes("assume");
const st = { systems: 0, lostIfSmallest: 0, conversions: 0, split: 0, calls: 0, fits: 0, appended: 0, appendChangedSplit: 0 };
class Diverge extends Error {}
const LITS = ["a", "b", 3n];
let defs, LE, EQ, FIT, depth;

// Types
const base = b => ({ k: "base", b }), lit = v => ({ k: "lit", v });
function plain(n) {
    const name = () => rnd(n);
    switch (rnd(9)) {
        case 0:
            return lit(pick(LITS));
        case 1:
            return base(pick(["string", "bigint", "double"]));
        case 2:
            return { k: "arr", e: name() };
        case 3:
        case 4:
            return { k: "fn", p: name(), r: name() };
        default:
            return { k: "rec", f: Object.fromEntries(["x", "y", "z"].filter(() => rnd(2)).map(p => [p, { o: !rnd(3), t: rnd(4) ? name() : 3 }])) };
    }
}
const isPrimitive = t => t.k === "lit" || t.k === "base";
const baseOf = v => typeof v === "string" ? "string" : "bigint";
// Splits a record by its unions of literals and its optional properties. Names 0 to 2 are the literals.
function parts(P) {
    let r = [{ ...P, f: { ...P.f } }];
    for (const [p, d] of Object.entries(P.f)) {
        const m = defs[d.t], choices = m.length > 1 && m.every(t => t.k === "lit") ? m.map(t => LITS.indexOf(t.v)) : [d.t];
        if (choices.length === 1 && !d.o) continue;
        r = r.flatMap(q => [
            ...choices.map(t => ({ k: "rec", f: { ...q.f, [p]: { o: false, t } } })),
            ...(d.o ? [{ k: "rec", f: Object.fromEntries(Object.entries(q.f).filter(([o]) => o !== p)) }] : []),
        ]);
    }
    return r;
}
function leP(P, Q, R) {
    if (P.k === "lit" && Q.k === "lit") return P.v === Q.v;
    if (Q.k === "base") return P.k === "base" ? P.b === Q.b : P.k === "lit" && (baseOf(P.v) === Q.b || P.v === 3n && Q.b === "double");
    if (P.k !== Q.k) return false;
    if (P.k === "arr") return R[P.e][Q.e];
    if (P.k === "fn") return R[Q.p][P.p] && R[P.r][Q.r];
    return Object.entries(Q.f).every(([p, d]) => P.f[p] ? (d.o || !P.f[p].o) && R[P.f[p].t][d.t] : d.o);
}
const leU = (P, T, R) => defs[T].some(Q => leP(P, Q, R)) || P.k === "rec" && parts(P).every(p => defs[T].some(Q => leP(p, Q, R)));
const eqP = (P, Q, R) =>
    P.k === Q.k && (P.k === "lit" ? P.v === Q.v : P.k === "base" ? P.b === Q.b : P.k === "arr" ? R[P.e][Q.e] : P.k === "fn" ? R[P.p][Q.p] && R[P.r][Q.r]
        : Object.keys(P.f).length === Object.keys(Q.f).length && Object.entries(P.f).every(([p, d]) => Q.f[p] && Q.f[p].o === d.o && R[d.t][Q.f[p].t]));
// Every value of P fits Q. A function fits by `≤`, and a literal doesn't fit `double`.
const fitP = (P, Q, R) => P.k === "fn" ? Q.k === "fn" && leP(P, Q, LE) : P.k === "lit" && Q.k === "base" ? baseOf(P.v) === Q.b : leP(P, Q, R);
// The largest relation (start = true) or the smallest one that is consistent with a rule
function fixpoint(rule, start = true, rounds = Infinity) {
    let R = defs.map(() => defs.map(() => start)), changed = true;
    while (changed && rounds--) {
        changed = false;
        const next = R.map((row, a) => row.map((old, b) => {
            const now = rule(a, b, R);
            changed ||= now !== old;
            return now;
        }));
        R = next;
    }
    return R;
}
const every = f => (a, b, R) => defs[a].every(P => f(P, b, R));
const relate = () => {
    LE = fixpoint(every(leU), true, ASSUME ? 1 : Infinity);
    EQ = fixpoint((a, b, R) => defs[a].length === defs[b].length && defs[a].every((P, i) => eqP(P, defs[b][i], R)));
    FIT = fixpoint(every((P, b, R) => defs[b].some(Q => fitP(P, Q, R))));
};

// Values. A function knows its current type and checks its argument.
class Fn {
    constructor(cur, call) {
        this.cur = cur;
        this.call = call;
    }
}
const kind = v => v instanceof Fn ? "fn" : Array.isArray(v) ? "arr" : typeof v === "object" ? "rec" : typeof v === "number" ? "double" : typeof v;
const isP = (v, P) => {
    const k = kind(v);
    if (P.k === "lit") return v === P.v;
    if (P.k === "base") return k === P.b;
    if (P.k !== k) return false;
    if (k === "fn") return eqP(v.cur, P, EQ);
    if (k === "arr") return v.every(e => is(e, P.e));
    return Object.keys(v).every(p => P.f[p] && is(v[p], P.f[p].t)) && Object.entries(P.f).every(([p, d]) => d.o || p in v);
};
const is = (v, T) => defs[T].some(P => isP(v, P));
const depthP = P => P.k === "rec" ? 1 + Math.max(0, ...Object.values(P.f).filter(d => !d.o).map(d => depth[d.t])) : 1;
function make(T, fuel) {
    if (depth[T] === Infinity) throw new Diverge();
    const ok = defs[T].filter(P => depthP(P) <= Math.max(fuel, depth[T]));
    const P = pick(ok);
    if (P.k === "lit") return P.v;
    if (P.k === "base") return P.b === "string" ? pick(["a", "b", "c"]) : P.b === "bigint" ? pick([3n, 4n]) : pick([3, 1.5]);
    if (P.k === "arr") return depth[P.e] === Infinity || fuel <= 0 ? [] : Array.from({ length: rnd(3) }, () => make(P.e, fuel - 1));
    if (P.k === "fn") {
        return new Fn(P, a => {
            if (!is(a, P.p)) throw new Error("a function received an argument of a wrong type");
            return make(P.r, 3);
        });
    }
    return Object.fromEntries(Object.entries(P.f).filter(([, d]) => !d.o || depth[d.t] < fuel && rnd(2)).map(([p, d]) => [p, make(d.t, fuel - 1)]));
}
function convP(v, P, Q) {
    if (Q.k === "lit") return v;
    if (Q.k === "base") return P.k === "lit" && Q.b === "double" ? Number(v) : v;
    if (Q.k === "arr") return v.map(e => conv(e, P.e, Q.e));
    if (Q.k === "fn") return new Fn(Q, a => conv(v.call(conv(a, Q.p, P.p)), P.r, Q.r));
    return Object.fromEntries(Object.keys(Q.f).filter(p => p in v).map(p => [p, conv(v[p], P.f[p].t, Q.f[p].t)]));
}
function conv(v, S, T) {
    let P = defs[S].find(P => isP(v, P));
    if (!P) throw new Error("the source of a conversion has a wrong type");
    let Q = defs[T].find(Q => leP(P, Q, LE));
    if (!Q && P.k === "rec") {
        st.split++;
        P = parts(P).find(p => isP(v, p));
        Q = defs[T].find(Q => leP(P, Q, LE));
    }
    if (!Q) throw new Error("no member takes the value");
    return convP(v, P, Q);
}
const fitsP = (v, Q) => {
    if (Q.k === "lit" || Q.k === "base") return isP(v, Q);
    if (Q.k !== kind(v)) return false;
    if (Q.k === "fn") return leP(v.cur, Q, LE);
    if (Q.k === "arr") return v.every(e => fits(e, Q.e));
    return Object.entries(Q.f).every(([p, d]) => p in v ? fits(v[p], d.t) : d.o);
};
const fits = (v, T) => defs[T].some(Q => fitsP(v, Q));
// Converts a value that fits, going by its contents
function take(v, T) {
    const Q = defs[T].find(Q => fitsP(v, Q));
    if (Q.k === "fn") return convP(v, v.cur, Q);
    if (Q.k === "arr") return v.map(e => take(e, Q.e));
    if (Q.k === "rec") return Object.fromEntries(Object.keys(Q.f).filter(p => p in v).map(p => [p, take(v[p], Q.f[p].t)]));
    return v;
}
// Checks the type of a value, and of the results of the functions in it
function check(v, T, calls) {
    if (!is(v, T)) throw new Error("false type");
    const visit = v => {
        if (v instanceof Fn) {
            if (!calls) return;
            try {
                st.calls++;
                check(v.call(make(v.cur.p, 2)), v.cur.r, calls - 1);
            }
            catch (e) {
                if (!(e instanceof Diverge)) throw e;
            }
        }
        else if (typeof v === "object") Object.values(v).forEach(visit);
    };
    visit(v);
}
function change(t) {
    if (t.k === "lit" && !rnd(3)) return base(baseOf(t.v));
    if (t.k !== "rec") return t;
    const f = { ...t.f };
    for (const p of Object.keys(f)) if (!rnd(4)) rnd(2) ? delete f[p] : f[p] = { ...f[p], o: !f[p].o };
    return { k: "rec", f };
}
// Sometimes replaces a record by one for each literal of a property, which splits conversions to it
function discriminate(t) {
    const p = t.k === "rec" && Object.keys(t.f).find(p => t.f[p].t === 3);
    return p && rnd(3) ? [0, 1].map(j => ({ k: "rec", f: { ...t.f, [p]: { o: false, t: j } } })) : [t];
}
const shift = (t, n) => t.k === "arr" ? { ...t, e: t.e + n } : t.k === "fn" ? { ...t, p: t.p + n, r: t.r + n } : t.k === "rec" ? { ...t, f: Object.fromEntries(Object.entries(t.f).map(([p, d]) => [p, { ...d, t: d.t + n }])) } : t;
for (let i = FROM; i < FROM + N; i++) {
    seed = i * 7919 + 13;
    const n = 8;
    defs = LITS.map(v => [lit(v)]);
    defs.push([lit("a"), lit("b")]);
    while (defs.length < n) defs.push(Array.from({ length: 1 + rnd(3) }, () => plain(n)));
    // The same types again with small changes, so that many pairs are related, and each with one member more
    defs.push(...defs.map((m, j) => j < 4 ? m : [...m.flatMap(discriminate).map(t => shift(change(t), n)), ...(rnd(3) ? [] : [plain(2 * n)])]));
    const extended = defs.map((_, j) => j);
    for (const j of extended) defs.push([...defs[j], plain(2 * n)]);
    // Leaves out members that convert to an earlier one
    for (let again = true; again;) {
        again = false;
        relate();
        for (const m of defs) {
            const j = m.findIndex((P, j) => m.slice(0, j).some(Q => leP(P, Q, LE) && !(isPrimitive(P) && !(Q.b === "double" && P.k === "lit") && !eqP(P, Q, EQ))));
            if (j > 0) again = !!m.splice(j, 1);
        }
    }
    depth = defs.map(() => Infinity);
    for (let k = 0; k <= defs.length; k++) depth = defs.map(m => Math.min(...m.map(depthP)));
    st.systems++;
    const smallest = fixpoint(every(leU), false);
    try {
        for (let S = 3; S < 2 * n; S++) {
            for (let T = 3; T < 2 * n; T++) {
                const related = LE[S][T];
                if (related && !smallest[S][T]) st.lostIfSmallest++;
                if (depth[S] === Infinity) continue;
                for (let k = 0; k < 3; k++) {
                    const v = make(S, 4);
                    if (!is(v, S)) throw new Error("the model made a wrong value");
                    if (related && S !== T) {
                        st.conversions++;
                        check(conv(v, S, T), T, 3);
                        const P = defs[S].find(P => isP(v, P)), before = defs[T].find(Q => leP(P, Q, LE)), longer = defs[2 * n + T];
                        // Only if the longer union still starts with the same members
                        if (defs[T].every((Q, j) => longer[j] && eqP(Q, longer[j], EQ))) {
                            const after = longer.find(Q => leP(P, Q, LE));
                            st.appended++;
                            if (before && !eqP(before, after, EQ)) throw new Error("appending a member changed a result");
                            if (!before && after) st.appendChangedSplit++;
                        }
                    }
                    if (FIT[S][T] && !fits(v, T)) throw new Error("a value of a member that was ruled out doesn't fit");
                    if (fits(v, T)) {
                        st.fits++;
                        check(take(v, T), T, 2);
                    }
                }
            }
        }
    }
    catch (e) {
        if (e instanceof Diverge) continue;
        console.log("COUNTEREXAMPLE", e.message, "in case", i);
        console.log(defs.slice(0, 2 * n).map((m, j) => j + " = " + m.map(t => JSON.stringify(t, (_, v) => typeof v === "bigint" ? v + "n" : v)).join(" | ")).join("\n"));
        process.exit(1);
    }
}
console.log(JSON.stringify(st));
