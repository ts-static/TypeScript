//// [tests/cases/static/staticRemovedStatements.ts] ////

//// [staticRemovedStatements.ts]
// Statements and operators that change a variable, or depend on one that changes.

let a = 1;
var b = 2;
let c: double, d: double;
a = 2;
a += 1;
a++;
--b;
const e = 1;
e = 2;

function parameters(p: double, xs: double[], o: { x: double }) {
    p = 1.0;
    p += 1.0;
    p++;
    -p;
    [p] = xs;
    ({ x: p } = o);
    [] = xs;
    ({} = o);
    for (p of xs) {}
    delete o.x;
}

while (a > 1) {}
do {} while (a > 1);
for (;;) {}
for (let i = 0; i < 1; i++) {}
for (const k in { x: 1 }) {}
for (let x of [1]) {}
switch (e) {
    case 1: break;
}
try {
    console.log(1);
} catch (error) {
} finally {
}

export {};


//// [staticRemovedStatements.js]
// Statements and operators that change a variable, or depend on one that changes.
let a = 1;
var b = 2;
let c, d;
a = 2;
a += 1;
a++;
--b;
const e = 1;
e = 2;
function parameters(p, xs, o) {
    p = 1.0;
    p += 1.0;
    p++;
    -p;
    [p] = xs;
    ({ x: p } = o);
    [] = xs;
    ({} = o);
    for (p of xs) { }
    delete o.x;
}
while (a > 1) { }
do { } while (a > 1);
for (;;) { }
for (let i = 0; i < 1; i++) { }
for (const k in { x: 1 }) { }
for (let x of [1]) { }
switch (e) {
    case 1: break;
}
try {
    console.log(1);
}
catch (error) {
}
finally {
}
export {};
