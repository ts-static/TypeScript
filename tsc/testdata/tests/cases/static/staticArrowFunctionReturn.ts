// The error for the returned value doesn't suggest `async`, which needs a `Promise` type that the library doesn't have.

const apply = (f: (x: "a" | "t") => "t"): "t" => f("a");
apply(x => x);
