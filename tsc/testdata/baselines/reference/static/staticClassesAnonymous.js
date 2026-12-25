//// [tests/cases/static/staticClassesAnonymous.ts] ////

//// [staticClassesAnonymous.ts]
// A class without a name couldn't be tested for.

export default class { x: bigint = 1; }


//// [staticClassesAnonymous.js]
// A class without a name couldn't be tested for.
export default class {
    x = 1n;
}
