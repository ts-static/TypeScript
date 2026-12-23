// Without an ambiguous union there are no labels, and nothing is emitted if no label has to change.

type F = () => string;
type G = () => double;
type H = () => boolean;

// Contents or kinds tell the members apart.
const a = (v: F | undefined): F | undefined => v;
const b = (v: { k: "a"; f: F } | { k: "b"; f: G }): { k: "b"; f: G } | { k: "a"; f: F } => v;
const c = (v: { k: "a"; f: F } | { k: "b"; f: G }): string | double => v.k === "a" ? v.f() : 1.0;
const d = (v: F | { f: G } | G[]): G[] | { f: G } | F => v;

// A longer union keeps all indices.
const e = (v: F | G): F | G | H => v;
const f = (v: { x: 1.0; f: F } | { x: 1.0; f: G }): { x: 1.0; f: F } | { x: 1.0; f: G } | { x: 1.0; f: H } => v;
const g = (v: (F | G)[]): (F | G | H)[] => v;
const h = (v: () => F | G): () => F | G | H => v;

// The labels of `v.f` are those of its type.
const i = (v: { x: 1.0; f: F | G } | { x: 1.0; f: H }): F | G | H => v.f;
const j = (v: { h: F | G; next?: { h: F | G } }) => v.next?.h;
const k = ({ h }: { h: F | G }): F | G => h;

export {};
