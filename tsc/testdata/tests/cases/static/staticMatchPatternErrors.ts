// A pattern without a type annotation has to select a member, and names the properties for that.

type Shape = { radius: double } | { side: double; name: string } | null;
const unknownProperty = (v: Shape) => match(v, ({ missing }) => missing, rest => 0.0);
const onlyTogether = (v: Shape) => match(v, ({ radius, side }) => radius, rest => 0.0);
const uncovered = (v: Shape) => match(v, ({ radius }) => radius);
const twice = (v: Shape) => match(v, ({ radius }) => radius, ({ radius }) => radius, rest => 0.0);
const noRecord = (v: string | double[]) => match(v, ({ length }) => length, rest => 0);
const arrayPattern = (v: string | [double]) => match(v, ([first]) => first, rest => 0.0);
const computed = (v: Shape) => match(v, ({ ["radius"]: r }) => r, rest => 0.0);

export {};
