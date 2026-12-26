# TypeScript's unsound rules in ts-static

TypeScript accepts some programs although a type is false when they run. This lists its rules of this kind, and says what ts-static does with each one, as of 2026-12-25.

- **Bans** it: programs that use the rule are errors
- **Fixes** it: the program compiles, and its types are true
- **Accepts** it: the type can be wrong, on purpose
- **Open**: the type can be wrong, and a ticket in `.scratch/ts-static/issues/` has a program that shows it

The tests are in `tsc/testdata/tests/cases/static/`. The short names `Rules` and `RulesErrors` stand for `staticUnsoundRules` and `staticUnsoundRulesErrors`, which cover the rules that had no test before.

## How the list was made

- **Documentation:** the TypeScript handbook on [type compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html), which names bivariant parameters and rest parameters as unsound, and the [release notes of 4.1](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html) on indexes that aren't checked
- **Literature:** Bierman, Abadi and Torgersen, [Understanding TypeScript](https://users.soe.ucsc.edu/~abadi/Papers/FTS-submitted.pdf), ECOOP 2014. It names casts, `any` with unchecked indexing, and covariance of properties and parameters. It leaves out generic types.
- **Code:** the comparison of types in `checker/relater.go`, read by hand, and the types of operators, literals, spreads and reads in `checker/checker.go`, read in parts

For each rule, small programs were compiled with `static` and run, about 300 in total. That shows where a rule fails, but not that the others never do. Tickets 51 and 52 test the same areas with random programs. The areas looked at least are JSX, `import =` and `export =`, and types with very many members.

## Summary

The review found 14 new rules that can fail: tickets 55 to 68. All of these are done, and so are ticket 77, which the work on ticket 68 found, and tickets 35, 45, 48 and 49, which were known before. The work on ticket 48 found ticket 96, which is done, and that one found ticket 121, which is done too. Ticket 121 found ticket 143, which is done as well. Most of the new ones are in generic code, where a rule looks only at the constraint of a type parameter, and in literals and patterns with keys or elements that aren't known.

## Claims without proof

| Rule | ts-static | Where |
| --- | --- | --- |
| `any` converts to and from every type | bans | `staticRemovedTypes`, `staticInferredAny` |
| `v as T`, `<T>v` and `v!` | bans | `staticRemovedExpressions` |
| `x!: T` in a class | bans | `staticClassesErrors` |
| `x is T` and `asserts x` | bans | `staticRemovedTypes` |
| `@ts-ignore` and similar comments | bans | `staticCommentDirectives`, `staticNoCheckComment` |
| `declare`, and types of files that aren't ts-static | bans | `staticRemovedDeclarations`, `staticForeignFiles` |
| An overload whose implementation returns something else | bans, until ticket 17 | `staticRemovedDeclarations` |

## Converting values

| Rule | ts-static | Where |
| --- | --- | --- |
| Arrays and properties are covariant although they can be changed | bans the change | `staticHoles`, `staticImmutable`, `staticCovariance` |
| `readonly` values convert to ones that can be changed | bans the change | `staticReadonly` |
| Undeclared properties stay in the value, and come back with another type | fixes | `staticConversionDeclarations`, `staticConversionFunctions` |
| The same for `Pick`, `Omit` and `T & { … }` in generic code | fixes | `Rules` |
| A dictionary converts to optional properties of another type | bans, also for the same type | `staticUncheckedParts`, `staticDictionariesErrors`, `RulesErrors` |
| An optional property and one that is `undefined` count as the same | fixes | `staticOptionalUndefined`, `staticOptionalUndefinedErrors` |
| A union accepts a record that fits none of its members when a property is missing | bans | `staticUnionMissing`, `staticUnionMissingErrors` |
| Types that grow endlessly are accepted at some depth | bans, unless their declarations show that it is right. "No" also needs a proof where it allows something, as for the first member of a union. | `staticEndlessNames`, `staticMatchEndless`, `staticConstraintsRecursiveErrors`, `staticUndecidedComparisons`, `staticGrowingConversionsErrors`, models 14 and 15 |
| So are types with more than three levels of the same declaration | fixes | `staticConstraintsRecursiveErrors`, model 14 |
| Every value except `null` and `undefined` converts to `{}` | bans, also for the constraint `T extends {}` and in `T & {}` | `staticClassesNominalErrors`, `staticConversionUnsupported`, `staticRemovedTypes`, `staticRecordConstraintErrors`, `staticPresentErrors` |
| A regular expression converts to `{}` and to records with optional properties | bans regular expressions, until ticket 72 | `staticRemovedExpressions` |

## Functions

| Rule | ts-static | Where |
| --- | --- | --- |
| Parameters of methods are bivariant | bans | `staticMethodParameters` |
| An optional parameter changes its type through a function type that doesn't mention it | fixes | `staticConversionFunctions`, `Rules` |
| JavaScript passes more arguments than the type of a callback says | fixes | `staticHiddenArguments`, `Rules` |
| A rest parameter counts as endlessly many arguments, so required parameters accept it | bans, unless they accept `undefined` | `staticRestParametersErrors`, `staticRestParameters` |
| The same with a tuple type or an array that is spread in a call | bans | `RulesErrors` |
| A function that returns something converts to one that returns `void` | fixes | `Rules` |
| Type parameters are compared as `any` in methods | bans | `staticMethodParameters`, `RulesErrors` |
| Methods lose their `this` when they are read | fixes for names, and for keys that are literals | `staticMethods`, `staticMethodsGeneric` |
| The same with a generic key | bans | `staticGenericKeysErrors` |

## Reading values

| Rule | ts-static | Where |
| --- | --- | --- |
| An index or key that isn't in the value | fixes, the type includes `undefined` | `staticIndexes`, `RulesErrors` |
| The same in a union with a member that has the property | fixes, the type includes `undefined` | `staticUnionReads`, `staticUnionReadsErrors` |
| The same for `T[K]`, if `T` is a dictionary | fixes, `T[K]` includes `undefined` | `staticGenericKeys`, `staticGenericKeysErrors` |
| The same for `T[K]`, if `T` is an array | bans, `keyof` is `never` | `staticGenericKeysErrors` |
| `T[K]` is the type of the entries for `K = string`, also if the key finds a property with a narrower type | fixes, the value is converted in a version for `K` | `staticGenericKnownKeys`, `staticGenericKnownKeysErrors` |
| `m[k]` for a mapped type over `keyof T` ignores that `T` can be a dictionary or have optional properties | fixes, the type includes `undefined` | `staticGenericKeys`, `staticGenericKeysErrors` |
| The same for a mapped type over `K extends string`, if `K` is `string` | fixes, the type includes `undefined` | `staticGenericKeys`, `staticGenericKeysErrors` |
| `T[K]` converts to `Required<T>[K]` | bans, unless the constraint requires the key | `staticGenericKeys`, `staticGenericKeysErrors` |
| `length` is a plain number in JavaScript | fixes for names, and for keys that are literals | `staticBigintPlaces`, `staticIndexErrors` |
| The same with a generic key | bans, `keyof` is `never` | `staticGenericKeysErrors` |
| Every record has properties such as `toString` | fixes | `staticInheritedProperties`, `staticInheritedGeneric`, model 9 |

## Literals, spreads and patterns

| Rule | ts-static | Where |
| --- | --- | --- |
| An array spread into an object has a `length` | bans | `staticSpreadErrors` |
| A property that a later spread may leave out has the type of only one side, but keeps the value of the other | fixes, the value is converted | `staticSpreadConversions`, `staticSpreadConversionsErrors` |
| The spread of an optional record makes its properties optional, but copies the ones that are `undefined` | **open** | ticket 178 |
| `{ ...t, ...u }` has type `T & U` | bans | `staticSpreadGenericErrors` |
| A computed key or a dictionary overwrites an earlier property | fixes, the type has both | `staticDictionaries`, `staticDictionariesErrors` |
| A later part of the literal hides that the entries of a dictionary are still there | fixes, the literal is a dictionary | `staticDictionaries`, `staticDictionariesErrors` |
| A rest pattern after a computed key claims that all possible keys are gone | fixes for dictionaries, whose rest forgets these keys and converts their values. Bans for records, unless the key is a single literal. | `staticDictionaryRest`, `staticDictionaryRestErrors`, `staticRestKeysErrors`, `staticRestKeys` |
| A hole in an array is skipped by `map` and `filter` | fixes, it is filled with `undefined` | `staticArrayHoles`, `staticArrayHolesErrors` |
| Elements move when an optional one before them is missing | fixes, a type is added to all places that its element can move to | `staticSpreadMoves`, `staticSpreadMovesErrors`, `Rules` |
| The same if the element that moves is an optional property without a value, which stays as `undefined` | **open** | ticket 180 |
| The same for arguments after a spread in a call | bans, unless the argument fits every parameter that it can reach | `staticArgumentMoves`, `staticArgumentMovesErrors` |

## Generic code

| Rule | ts-static | Where |
| --- | --- | --- |
| A value converts to `T["a"]` if it fits the constraint | bans | `staticExactPartsErrors` |
| A value converts to `Sizes[K]` if it fits every property, also if `K` is `never` | bans | `staticNeverKeysErrors`, `staticNeverKeys` |
| The same for a mapped type, such as `{ [P in K]: double }[K]`, or `{ [P in keyof T]: double }["a"]` if `T` is `never` | bans | `staticMappedNeverKeysErrors`, `staticMappedNeverKeys` |
| The same for a known key, such as `{ [P in keyof T]: double }["a"]`, if `T` is `never` | **open** | ticket 143 |
| `U["a"]` converts to `T["a"]` if `U` converts to `T`, also if `U` has no `a` | bans | `staticExactPartsErrors` |
| A key converts to `keyof T` if it fits the constraint | bans, except for the keys that the constraint requires | `staticExactPartsErrors` |
| `keyof U` converts to `keyof T` if `T` converts to `U`, also if `T` has no `a?` of `U` | bans | `staticExactPartsErrors` |
| `{}` converts to `{ [P in keyof T]?: … }`, also if `T` can be a string or an array | bans | `staticMappedGenericErrors` |
| A record converts to it, also if `T` doesn't have its keys | bans | `staticMappedGenericErrors`, `staticExactPartsErrors` |
| A value converts to a conditional type that is `never` for `T = never` | bans | `staticConditionalGenericErrors` |
| Conditional types with related conditions convert to each other | bans | `staticConditionalGenericErrors` |
| The variance of a type parameter ignores that a type contains itself with other type arguments | fixes, by comparing the types | `staticConstraintsRecursiveErrors`, model 14 |
| Values convert to other conditional and mapped types | bans | `RulesErrors` |
| Type arguments of an alias are compared by a variance that was worked out before | fixes, by comparing the types | `RulesErrors` |
| A type parameter that can't be inferred is `unknown` | bans | `staticInferredAny` |
| A narrowed `T` keeps its constraint only | fixes, with `Unmatched` | `staticMatchGeneric`, `staticPresent`, model 7 |
| The spread of an optional `T` has the type of the constraint, but copies all properties | **open** | ticket 184 |

## Operators

| Rule | ts-static | Where |
| --- | --- | --- |
| `d && v` has type `0.0` for a false `d`, but `NaN` is false too | bans, conditions are `boolean` | `staticConditionsErrors` |
| `t && v` leaves out that a `T extends boolean` can be `false` | fixes | `staticConditions`, `staticConditionsErrors` |
| `v ?? w` leaves out the primitive types of `v` if `w` has the type `{}` | **open** | ticket 183 |
| Operators on a `T` that can be a `bigint` give a `double` | bans, or fixes the type | `staticOperatorsGeneric`, `staticOperatorsGenericErrors` |
| `-s`, `+s` and `~s` for a string give a `double`, which is usually `NaN` | bans | `staticUnaryErrors`, `staticBitwiseErrors` |
| `-v` for a `string \| bigint` gives a `bigint`, but `NaN` for a string | bans | `staticUnaryErrors` |
| Bitwise operators drop the fraction of a `double` and wrap it to 32 bits | bans, only `bigint` is allowed | `staticBitwiseErrors` |
| Operators on literals keep a literal type that is too narrow | bans | `RulesErrors` |
| `==` converts its operands | bans | `staticRemovedExpressions` |
| `<` compares records, arrays, booleans and functions as texts or numbers. The result is a `boolean`, but has no meaning | bans, except for two numbers or two texts | `staticOrderErrors` |
| `0.0 === -0.0`, so a value with type `0.0` can be `-0.0` | accepts, see "Numbers" in the spec | `staticEqualityContents` |

## Narrowing

| Rule | ts-static | Where |
| --- | --- | --- |
| A function call or a callback changes a narrowed variable | bans the change | `staticHoles` |
| A property tells members of a union apart, although a value can have it without declaring it | fixes, as values have no undeclared properties | `Rules`, `staticUnionConversion`, model 5 |
| `in`, `instanceof` and `typeof` | bans | `staticRemovedExpressions` |
| Predicates that the compiler infers | switched off until ticket 17 | `RulesErrors` |
| One destructured variable narrows another, also with a default value | fixes and bans | `staticDestructuring`, `RulesErrors` |
| A constant with a union type is narrowed by its value, to another member than the one that the value converts to | **open** | tickets 187 and 154 |
| `===` narrows to the type of the other side, also where the values have different types | fixes | `staticEqualityWidening`, `Rules`, model 13 |

## Classes and modules

| Rule | ts-static | Where |
| --- | --- | --- |
| Classes with the same members convert to each other | bans | `staticClassesNominalErrors` |
| A field is read before it is assigned, or by a method during construction | bans | `staticClassesAssignments`, `staticClassesThis` |
| Static fields are read before they are assigned | bans | `staticClassesErrors` |
| An overridden method with other parameters, or an overridden field | bans, there is no `extends` | `staticClassesErrors` |
| A constant is read before it is assigned, through a function or between files | accepts, as a panic: there is no value | none |

## Library

| Rule | ts-static | Where |
| --- | --- | --- |
| Declarations with `any`, such as `JSON.parse` | fixes, the library is its own | `staticJson` |
| Functions that can fail, but don't say so in their type | fixes | `staticReadTextFile`, `staticJson`, `staticDecimalConversions` |
| Iterators change with every call of `next` | bans their use | `staticSymbolErrors` |
| Strings and arrays convert to `String`, `Iterable` and records with their members | bans, also the name `String` | `RulesErrors`, `staticConversionUnsupported`, `staticLibraryNamesErrors` |

## Keeping this list

Add a rule when a review or a model finds one, and change its row when its ticket is done. A row that says "fixes" or "bans" needs a test.
