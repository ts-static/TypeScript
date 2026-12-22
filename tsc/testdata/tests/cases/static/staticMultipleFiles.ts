// @filename: greeting.ts
export const greeting = "hello from another file";

// @filename: main.ts
import { greeting } from "./greeting.js";

for (const word of [greeting, "and a loop"]) {
    console.log(word);
}
