# Examples

Open `examples.code-workspace` in VS Code. Its tasks build and run the examples with the compiler of this repository, which `npx hereby build` builds.

`config-program` is a project with several files. It reads, decodes and prints a config. `programs` contains small programs with one file each:

| Program | What it shows |
| --- | --- |
| `calculator` | A parser and evaluator, recursive unions, failures as values |
| `searchTree` | A generic data structure in which old versions stay valid |
| `queens` | A search with backtracking |
| `decoder` | Decoding JSON with messages that say where it doesn't fit |
| `middleware` | Functions that wrap functions |

These are harder to express with the design of the language:

| Program | What is missing | How it is done instead |
| --- | --- | --- |
| `streams` | Laziness | The rest of a list is a function |
| `longLoop` | `while`, and tail calls until milestone 3 | Nested calls that double the number of steps |
| `widgets` | `unknown`, for values whose type is hidden | A function that is generic in the hidden type |
| `typedExpressions` | Type assertions | Each expression contains a function that converts its result |
| `graphs` | Cyclic data and identity | Functions that return the neighbours, and names for nodes |
| `state` | Variables | Every function also returns the next state |
| `statistics` | Conversions between `bigint` and `double`, until ticket 24 | Through the text of the number and `JSON.parse` |
| `effects` | `async` | A program is a value that says what to do next |

Each of them is also a test, `staticProgram<Name>.ts` in `tsc/testdata/tests/cases/static`, with the same text.

## What can't be written

Every calculation can be written, because functions can call themselves and data can grow. These programs can't:

| Program | Why | Plan |
| --- | --- | --- |
| Print any JSON, or count the words of a text in a dictionary and list them | The keys of a dictionary can't be listed | Ticket 24 |
| `contains(list, value)` for every type of element | `===` on a type parameter | Ticket 08. Until then, the caller passes a function that compares. |
| `object({ name: text, amount: number })` as a decoder, `mapValues` for a record | The result is a mapped type | Milestones 4 and 5 |
| One `map` for lists, trees and streams | A type parameter can't stand for a generic type. TypeScript can't do this either. | None |
| A function that remembers its results, or a counter that others share | Nothing can change, so the state has to be passed on | None. The planned local mutability can't be captured by functions. |
| Changing an element of a large array in constant time | Every change copies | Local mutability, see "Later" in the spec |
| A server, a timer, or several things at once | No `async` | Later |
| A dialogue in the terminal, a program that writes a file, or one that needs the time or real random numbers | The library only reads whole files and arguments, and prints | None |
| A test runner that continues after a panic | A panic can't be caught | None, by design |
