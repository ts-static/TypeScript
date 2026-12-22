// `import()` needs promises, which ts-static does not have.

// @module: esnext

// @filename: other.ts
export const a = 1;

// @filename: main.ts
import("./other.js");
import.defer("./other.js");
export {};
