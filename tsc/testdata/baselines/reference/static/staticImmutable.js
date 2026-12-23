//// [tests/cases/static/staticImmutable.ts] ////

//// [staticImmutable.ts]
// Objects and arrays can't be modified, whether or not their types say `readonly`.

interface Point {
    x: double;
    y?: double;
}

interface Dictionary {
    [key: string]: double;
}

function modify(p: Point, q: { readonly x: double }, xs: double[], ys: readonly double[], pair: [double, string], d: Dictionary) {
    p.x = 2.0;
    p["x"] = 2.0;
    p.x += 1.0;
    p.x++;
    --p.x;
    delete p.y;
    q.x = 2.0;

    xs.push(1.0);
    ys.push(1.0);
    xs[0] = 1.0;
    ys[0] = 1.0;
    xs.length = 0;
    delete xs[0];
    pair[0] = 1.0;

    d.a = 1.0;
    d["a"] = 1.0;
    delete d.a;

    [p.x, xs[0]] = [1.0, 2.0];
    ({ x: p.x } = q);
    for (p.x of xs) {}
}

function modifyGeneric<T extends Point, K extends keyof T>(value: T, key: K, replacement: T[K], xs: T[]) {
    value.x = 1.0;
    value[key] = replacement;
    delete value[key];
    xs[0] = value;
}

type Writable<T> = { -readonly [K in keyof T]: T[K] };

function modifyMapped<T>(p: Writable<Readonly<Point>>, t: Writable<T>, key: keyof T, replacement: T[keyof T]) {
    p.x = 2.0;
    t[key] = replacement;
}

type Readonly<T> = { readonly [K in keyof T]: T[K] };

const literal = { x: 1.0, nested: { xs: [1.0, 2.0] } };
literal.x = 2.0;
literal.nested.xs = [];
literal.nested.xs[0] = 2.0;


//// [staticImmutable.js]
"use strict";
// Objects and arrays can't be modified, whether or not their types say `readonly`.
function modify(p, q, xs, ys, pair, d) {
    p.x = 2.0;
    p["x"] = 2.0;
    p.x += 1.0;
    p.x++;
    --p.x;
    delete p.y;
    q.x = 2.0;
    xs.push(1.0);
    ys.push(1.0);
    xs[0] = 1.0;
    ys[0] = 1.0;
    BigInt(xs.length) = 0n;
    delete xs[0];
    pair[0] = 1.0;
    d.a = 1.0;
    d["a"] = 1.0;
    delete d.a;
    [p.x, xs[0]] = [1.0, 2.0];
    ({ x: p.x } = q);
    for (p.x of xs) { }
}
function modifyGeneric(value, key, replacement, xs) {
    value.x = 1.0;
    value[key] = replacement;
    delete value[key];
    xs[0] = value;
}
function modifyMapped(p, t, key, replacement) {
    p.x = 2.0;
    t[key] = replacement;
}
const literal = { x: 1.0, nested: { xs: [1.0, 2.0] } };
literal.x = 2.0;
literal.nested.xs = [];
literal.nested.xs[0] = 2.0;
