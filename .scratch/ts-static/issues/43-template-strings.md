# Template strings

Status: resolved
Milestone: 1b
Blocked by: none

Spec: `.scratch/ts-static/spec.md`

Requested by the user on 2026-12-24: template strings should work, also in `match`.

## What works today

Checked with the compiler of commit 491f882c4c. Template strings of primitives print correctly. A template string converts to a template literal type, as in `` const r = (s: string): `/users/${string}` => `/users/${s}` ``. A handler for a wider type, such as `string` or `bigint`, accepts a value that has a template literal type.

## Problems

1. **`match` can't test a template literal type.** This is error 18232, "not supported yet", for a `string`, for a union of templates, and inside a record:

   ```ts
   match(v, (user: `/users/${string}`) => "user", rest => "other");
   ```

2. **`` `${double}` `` is a false type.** TypeScript assumes that a number in a template is finite, but `double` includes `NaN` and `Infinity`:

   ```ts
   const px = (d: double): `${double}px` => `${d}px`;
   px(0.0 / 0.0); // "NaNpx", but "NaNpx" is not assignable to `${double}px`
   ```

   `match` would give a wrong answer for this value, so this comes first.

3. **Any value can be inserted.** `` `${{ x: 1 }}` `` is `[object Object]`, a function gives its JavaScript code, an array of `bigint` drops its brackets, and an `Error` is `[object Object]`. The same holds for `"a" + v`.

4. **`` `${decimal}` `` is an error as a type**, although a `decimal` prints correctly in a template string.

## Decisions

Settled with the user on 2026-12-24.

### Which texts fit

- `` `${double}` `` accepts every number in decimal notation: digits with an optional sign, decimal point and exponent. So `"1.50px"` fits `` `${double}px` ``. It also accepts `NaN` and the infinities, because a `double` can print them.
- `` `${decimal}` `` accepts the same texts, except `NaN` and the infinities
- `` `${bigint}` `` accepts digits with an optional sign, also with leading zeros, so `"2026-12-05"` fits `` `${bigint}-${bigint}-${bigint}` ``
- A text fits if there is *some* way to split it into the fixed texts and the parts
- Two templates in a union can overlap, as `` `a${string}` `` and `` `${string}b` `` do. The first handler that fits wins. Converting a string doesn't change it, so such a union needs no label.

### What can be inserted

Only a `string`, `boolean`, `double`, `bigint` or `decimal`, with `${…}` or with `+` next to a string. `undefined`, `null`, records, arrays, functions and `Error` are errors. In generic code, the constraint of `T` has to prove it.

### Receiving the parts

An array pattern on a text with a template literal type takes it apart. This works wherever a pattern does, so `match` needs no rule of its own, and a handler still has exactly one parameter.

```ts
type Address = `${string}:${bigint}`;
type Connection = { from: Address; to: Address };

match(line, ([user, post]: `/users/${string}/posts/${bigint}`) => …, rest => …);  // string, bigint
({ from: [host, port], to: [toHost, toPort] }: Connection) => …                   // inside a record
addresses.map(([host, port]) => …)                                                // in a list
const [host, port] = address;                                                     // outside of `match`
```

- **Parts** are the placeholders from left to right: `string`, `bigint`, `double`, `decimal`, other templates, and fixed choices, which are `boolean` and unions of literals such as `${"px" | "%"}`. As in TypeScript, a placeholder with a single literal becomes fixed text.
- **A template inside a template is one part**, a text with the type of the inner template. It can be passed on whole, or taken apart by a nested pattern:

  ```ts
  type Size = `${double}${"px" | "%"}`;
  type Pair = `${Size} ${Size}`;

  ([width, height]: Pair) => area(width, height)  // two texts of type Size
  ([[w, unit], height]: Pair) => …                // double, "px" | "%", Size
  ```

  So the positions stay the same if `Size` gets another part.
- **Parts arrive converted**, as a `bigint`, `double`, `decimal`, `boolean` or the chosen literal. Only a `string` and an inner template stay texts. `"007"` becomes `7n`. A `decimal` is exact. To keep the whole text too, name the parameter and destructure it in the body.
- **Split:** if there are several ways, strings are as short as possible, numbers as long as possible, and the choice that is written first wins, decided from left to right. An inner template is split by the same rules, as a part of the whole text. `"a-b-c"` gives `"a"` and `"b-c"` for `` `${string}-${string}` ``, and `"12a"` gives `12` and `"a"` for `` `${bigint}${string}` ``.
- **The static type decides** how a text is split. After a conversion to another template type, the parts can be different ones.
- **Unions:** the first member that the text fits decides. The type of a part is the union of the types at its position, with `undefined` if some member has no part there:

  ```ts
  ([size, unit]: `${double}px` | `${double} ${string}`) => …  // double, string | undefined
  ```

  A literal in a union is a template without placeholders, so it has no parts: ``([size]: "auto" | `${double}px`)`` gives `double | undefined`.

  In a union that is written out, as in `` `${double}px` | `${double}%` ``, the unit is no choice and so no part.
- **Too many elements:** reading a part that no member has is an error, also for a literal alone. Reading fewer is allowed.
- **Any `string`:** an array pattern on a text that can be any `string` is an error, also in a union such as `` string | `${string}:${bigint}` ``. For a `text: string`, `const [a, b] = text` gives characters today, and `[host, port]` would silently give characters too once an `Address` has become a `string`. In a union, `undefined` would wrongly say that the text has no parts. The error suggests `[...text]` for characters, and `match` to test the text first.

### Remembering choices and inner templates

TypeScript keeps neither. It expands a template with a choice to a union: `Size` becomes `` `${double}px` | `${double}%` ``, and `` `${"light" | "dark"}-${"red" | "blue"}` `` becomes four literals. The placeholders of an inner template become placeholders of the outer one, so `Pair` becomes a union of four templates with two `double` each.

The members have to remember which of their text was a choice, and which of it belongs to an inner template, also when `match` has ruled some of them out, and when they are placed in another template. A template with this structure is then another type than the same one written out without it, but they convert to each other without a change, like literals of `double` that were written with different digits.

**Start with an experiment** that shows whether one mechanism can remember both. Literals such as `"light-red"` are the hardest case. If it costs too much, come back to the user. The fallback for inner templates is TypeScript's flat list, in which `Pair` has four parts.

### Not part of the first step

A text of a type parameter, `T extends Address`: the type argument can be a template that splits differently. An array pattern on it is an error at first.

### `infer`

`infer` in a template literal type splits a text as `match` does if a placeholder is a number type, as in `` `${infer N extends bigint}${infer R}` ``: `"12a"` gives `12` and `"a"`. TypeScript gives `"1"` and `"2a"`. Without number types, it stays as in TypeScript.

## Deviations from TypeScript

The text that a template string produces never changes.

| | TypeScript | ts-static | Why |
| --- | --- | --- | --- |
| `"NaN"`, `"Infinity"` as `` `${double}` `` | no | yes | needed: `` `${d}px` `` can produce them |
| Ways to split a text | tries one | any that works | needed: `` `${-1.0}${"a"}` `` is `"-1a"`, which TypeScript rejects as `` `${double}${string}` `` |
| `` `${decimal}` `` | doesn't exist | exact decimal numbers | `decimal` is a type of ts-static |
| Inserting `undefined` or `null` | allowed | error | usually hides a mistake |
| Inserting records, arrays, functions, `Error` | allowed | error | gives texts such as `[object Object]` |
| `"0x10"`, `" 1 "`, `" "` as `` `${double}` `` | yes | no | `" "` would arrive as `0.0` |
| `"0x10"` as `` `${bigint}` `` | yes | no | the same rule for all number types |
| `"007"`, `"+7"` as `` `${bigint}` `` | no | yes | dates such as `"2026-12-05"` |
| Array pattern on a template type | characters | parts | receiving the parts |
| Type of a template with choices or inner templates | the same as written out | another type, which converts without a change | receiving the parts |
| Array pattern on a `string` | characters | error | the same pattern would change its meaning with the type |
| `infer` next to a number type | shortest text | longest number | agrees with `match` |

## Considered options for receiving the parts

New syntax is ruled out (ADR 0001).

- **One more parameter of the handler for each part**, or a tuple as second parameter: works only in `match`. For templates inside of records, the parameters would shift with each new property, and lists aren't possible.
- **A second parameter in the shape of the value**, `(_: Connection, { from: [host, port] }) => …`: the shape is written twice, and has no end for recursive types
- **A nested `match` for each text**: one more level for each of them
- **A flat list of all parts**, also those of inner templates, as TypeScript stores them: easier to build, but the text of an inner template can't be received whole, and positions shift when it gets another part. This is the fallback.
- **A record type that names the parts**, such as ``({ id }: Parts<`/users/${string}`, ["id"]>) => …``, or names inside the template: the handler would receive a record although a string was matched, so "fit" would need an exception
- **A library function** `parts(text)`: the text alone doesn't say which template it was tested against
- **A tagged template as a pattern**, such as `` path`/users/${id}` ``: `${id}` is an expression there and can't declare a variable

## Done when

- [x] A test with printed output matches templates against a `string`, a union of templates, a property of a record, and `Json`
- [x] It covers templates with several parts, `double`, `bigint`, `decimal` and `boolean`, line breaks, and characters that have a meaning in regular expressions
- [x] Each row of the table of deviations has a test
- [x] Coverage and unreachable handlers are right for templates that overlap, contain each other, or have nothing in common
- [x] A test with printed output receives parts of each type, with texts that can be split in several ways, and `undefined` in a union, also for a literal such as `"auto"`
- [x] It covers patterns in handlers, other functions, `const` and `for...of`, and templates in records, lists, optional properties and other templates
- [x] Choices are parts, also after `match` has ruled some of them out, and for a template that has only choices
- [x] An inner template arrives whole, can be passed to a function that expects its type, and can be taken apart by a nested pattern, also when it is a union
- [x] Reading a part that no member has, and an array pattern on a `string`, also in a union, are errors. `staticIteration.ts` destructures a `string` and has to change.
- [x] `match`, `infer` and the conversion of literals agree about random texts and templates
- [x] The spec, `type-theory.md` and the playground describe the rules

## Answer

Implemented on 2026-12-25. The experiment succeeded, so the fallback wasn't needed: one mechanism remembers choices and inner templates, and the user agreed to it with the limits below. The code is in `checker/templateparts.go` (parts) and `checker/statictemplates.go` (which texts fit), the rules are under "Parts of texts" in `docs/ts-static/type-theory.md`, and the tests are `staticTemplate*`, `staticInsertedValues`, `staticIntroMatchParts` and `staticIntroMatchInner`. The random models are 11 and 12.

Known limits:

- A type that the compiler writes out, such as in a `.d.ts` file after narrowing, loses its parts
- `pick("light-red", shade)` infers one type for both arguments, and the plain literal comes first, so `"light-red"` has no parts there
- As in TypeScript, a literal disappears from a union with a template that accepts it, such as ``Shade | `${string}-red` ``, together with its parts
- `infer` gives inner templates written out, without their parts
- Two members of a union that are functions, and whose types differ only in how a template is written, are an error (18220)
- An unreachable handler can go unnoticed if the containment of two templates needs a number type to be compared, as with `` `${double}%` `` before `` `${bigint}%` ``. TypeScript doesn't convert the second to the first either.
- An array pattern on a text that depends on a type parameter is error 18249
- A pattern that reads a text both whole and in parts, such as `{ from, from: [host] }`, is error 18251
- Next to a fixed text that contains half of a surrogate pair, `infer` splits as TypeScript does
