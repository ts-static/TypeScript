//// [tests/cases/static/staticMultipleFiles.ts] ////

//// [greeting.ts]
export const greeting = "hello from another file";

//// [main.ts]
import { greeting } from "./greeting.js";

for (const word of [greeting, "and a loop"]) {
    console.log(word);
}


//// [greeting.js]
export const greeting = "hello from another file";
//// [main.js]
import { greeting } from "./greeting.js";
for (const word of [greeting, "and a loop"]) {
    console.log(word);
}
