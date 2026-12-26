// A value whose type isn't a member of a union becomes the first member that its type converts to: see
// docs/ts-static/type-theory.md.

const a: { x: 1; y: 2; z: 3 } = { x: 1, y: 2, z: 3 };

// Converts to both members, and the second one would keep nothing that is lost.
const b: { x: 1 } | { y: 2 } = { x: 1 };
const both: { x: 1; y: 2 } | { y: 2; z?: "s" } = a;

// Each member converts on its own: `{ x: 1 }` to the first member and `{ y: 2 }` to the second.
const c = (b: { x: 1 } | { y: 2 }): { x: 1; y?: "s" } | { y: 2; x?: "t" } => b;

// `a` itself converts to neither member.
const direct: { x: 1; y?: "s" } | { y: 2; x?: "t" } = a;

// The source is itself a member.
const d: { x: 1; y: 2 } | { x: 1 } = { x: 1, y: 2 } satisfies { x: 1; y: 2 };
const e: { x: 1; y: 2 } | { x: 1 } | undefined = d;

// Several members give the same value.
const empty: string[] | double[] = [];
const optional: { x: double; y?: string } | { x: double; y?: double } = { x: 1.0 };

// Every member of the source must convert to a member.
const f = (b: { x: 1 } | { y: 2 }): { x: 1 } | { z: 3 } => b;
