# Working on ts-static

## Before building: settle the design

For every ticket that changes the language, show the user a proposal before writing compiler code:

- Settle one question per message. Tickets share a message only if one rule answers them all. Small independent fixes can share one table, with a line each.
- Start with the problem: a small realistic program, what it does today, and why that is wrong.
- Then give the proposed rule in one or two sentences without compiler terms, and the reason for it.
- Show the same programs side by side in a table: today, with the proposal, and with every alternative that is worth considering. Don't stop at the first one: look for solutions of another kind, such as an error, an annotation, another type, or leaving it as it is. Say in a line why an obvious one is missing. Use names with a meaning, such as `counts` and `key` instead of `m` and `k`, and include programs that get worse. Leave out the emitted JavaScript, unless the user asks for it.
- Ask only about what changes the programs people write. List the rest under "Follows from this" or "Stays as it is", so that the user can object.
- Say at the top if the proposal changes an earlier decision.
- Say what a ticket is about when you mention its number.
- End with one question and a recommendation.

If the user's answer leaves a question open, ask again instead of assuming that they agree.

Build when the user has confirmed. If the ticket already settles the design and marks nothing as proposed, start directly. If it is unclear whether a mechanism can work, try it in an experiment first, and report the result.

The ticket records every decision, also the details that the message only listed, and marks each as **decided** by the user or **proposed**. That includes details that the ticket lists without saying who decided them. What the user saw under "Follows from this" or "Stays as it is" and didn't object to counts as decided when they confirm the proposal. Name the sections to read in a `Read:` line.

A feature ticket also lists the existing features that it can meet, such as generic code, versions, unions, optional properties, literals, inferred types, recursive types and classes. Each one gets a test or a model that covers the combination, or a sentence that says why they can't affect each other. Most bugs so far were in such combinations.

## Bugs

A bug is first a **finding**, a short entry in `.scratch/ts-static/findings.md`. A **ticket** is a unit of work that the user decides on, with one cause or one rule. Many findings can belong to one ticket. Small bugs with causes of their own share one ticket, such as 201.

**When you find a bug:**

- **Fix it at once** if it is in the code that you are changing, needs no decision about the language, and the fix is small. Add a test. It needs no finding.
- **Otherwise record it at once** in `findings.md`, before you suggest a session or ask the user a question. A suggestion or a question can go unanswered, and then the bug is forgotten. The same applies to every bug that a review or a model finds. The file describes the format.
- Don't write a ticket for it, and don't look for its cause beyond what you already know.
- Tell the user in your next message if it is severe: common programs lose data or get a false type without an error. Don't interrupt your task for it, unless the user asks.

**Names of tickets** show what matters, because the user reads the list of files. `node .scratch/ts-static/issue-names.mjs` derives them from the lines at the top of each ticket. Run it after you create a ticket or change `Status:`, `Kind:` or `Part of:`, and rename a file by hand only to change the words at the end.

| Name | Meaning |
| --- | --- |
| `open-138-feature-….md` | open, with its kind |
| `open-202-part-153-false-type-….md` | ticket 153, a part of 202, which is listed directly before its parts |
| `open-023-undecided-….md` | `Status: needs-triage`: the user has to decide something first |
| `done-152-….md`, `rejected-011-….md` | finished, or `wontfix` |

Every open ticket has a `Kind:` line, with its worst effect if it is a bug: `crash`, `data-loss`, `false-type`, `incorrect-result`, `false-error` (a right program is an error), `docs`, `cleanup`, `feature`, or `group`. The words at the end say what goes wrong or what is built, in about five words, with `T` for a type parameter and without repeating the kind. A new ticket can start as `<number>-<words>.md`. Refer to tickets by their number, never by their filename.

**Sort the findings** when a batch of tickets ends, or before the user chooses the next work:

1. Run every finding again, and remove those that are fixed and that a compiler test covers. If only the test is missing, add it.
2. Find the cause of each of the others, as far as that is possible without fixing it. Group them by cause, not by symptom.
3. Show the user one table with a line for each group: the cause, the worst effect, the number of findings, and the ticket that it joins or the new ticket, with its place in the order. Mark causes that you only suspect.
4. After the user has confirmed, move the findings into the tickets and update the order in the spec's "Milestones". A finding keeps its ID there, and its program goes into the ticket's "Done when" list. Don't add to a finished ticket: write a new one that refers to it.

The order in the spec is the only place that says what comes next, and it lists tickets, not findings. Bugs have no `Priority:` line. Tickets for wrong results or false types come before new features.

A finding goes away only if a compiler test covers its fix, a ticket contains it, or the user rejects it.

**Don't search for more bugs while findings are unsorted**, for example with a new model or long runs of a model, unless the user asks for it. The models still run in every check.

To fix a bug, name its general cause and look for other places with the same cause. Test each of them. Fix them together, or record the rest as findings.

## Reading

Read `GLOSSARY.md`, the ticket, and what its `Read:` line names. Read sections of `spec.md` and `type-theory.md`, not the whole files: `grep -n '^#'` lists them. Then use this map instead of searching the compiler. Each file starts with a comment that explains it.

In `tsc/internal/checker`:

| Topic | Files |
| --- | --- |
| Features that ts-static removes, and rules of syntax | `staticrules.go` (`checkStaticRules`) |
| Conversions: which expressions need one, and what it does | `conversionwalker.go`, `conversions.go` (`getConversionsOfFile`, `getConversionPlan`) |
| `match`: handlers and coverage; whether a value fits a type | `match.go` (`getMatch`), `fits.go` |
| Labels of functions in ambiguous unions | `labels.go` (`getUnionLabels`), `labelwalker.go` (`getLabelUnion`) |
| Versions of generic functions | `versions.go`, `versionplans.go`; copies for other files in `versionexports.go` |
| `===`: errors, literals, `Data`, narrowing | `equality.go` (`checkStaticEquality`, `getComparison`) |
| `<`, `>`, `<=` and `>=` | `staticorder.go` (`getOrder`) |
| Dictionaries: literals, type arguments, conversions to records | `staticdictionaries.go`, `visitDictionaryLiteral` in `conversionwalker.go` |
| `keyof`, reads with a generic key, and what converts to `T["a"]` or `keyof T` | `staticgenerickeys.go`, `getPropertyTypeForIndexType` in `checker.go` |
| Values that a generic key finds | `staticgenericreads.go` (`visitGenericRead`) |
| The rest of a dictionary next to a computed key | `staticrestkeys.go` (`getRestOfDictionary`) |
| Comparisons that make a key of a dictionary known | `staticknownkeys.go` (`narrowTypeByKnownKey`) |
| Optional properties and `undefined` | `staticoptional.go`, `splitUndefined` in `conversions.go` |
| Nominal types and classes | `nominal.go`, `staticclasses.go` |
| Methods that are read without a call; inherited properties | `methods.go`, `inherited.go` |
| Whether a type argument satisfies its constraint | `staticconstraints.go` (`satisfiesWithoutConversion`) |
| The type of a `T` after a test for `undefined` or `null`; the `{}` in `T & {}` | `staticpresent.go` (`removeRuledOut`), `getUnmatchedType` in `fits.go` |
| Numbers and literals; spreads in generic code, and labels of properties that a later spread can replace (`visitSpreadLiteral`) | `staticnumbers.go`, `staticspread.go` |
| Parameters that take their value from a rest parameter | `staticrestparameters.go` |
| Tuple types: elements that move after the spread of an optional one | `staticmoves.go` |
| Arguments that move after a spread | `staticarguments.go` |
| Labels of functions where the parts of a tuple literal join; one function type for an intersection of them (`joinFunctionTypes`) | `staticjoins.go` |
| Template strings: whether a text fits; its parts | `statictemplates.go`, `templateparts.go` |
| Comparing types that contain themselves; conditional and mapped types in generic code | `staticproofs.go` |
| Conversions between types that contain ever larger versions of themselves | `staticgrowing.go` |
| Which member of a union takes a value, and the error if a later one would keep more (`checkChoice`) | `firstMatch` in `conversions.go`, `staticmembers.go` |
| Unions in their written order: how they are created and narrowed, and the assertion about it | `staticunions.go`; `staticunions_test.go` lists code that relies on upstream's order |
| Comparing tuples, and records with an optional discriminant | `staticrelations.go` |
| Changes to TypeScript's own rules | `grep -n 'c\.static\b' checker.go relater.go flow.go inference.go` |

Elsewhere in `tsc/internal`:

| Topic | Files |
| --- | --- |
| What the checker tells the emitter | `printer/conversion.go`, `printer/emitresolver.go` |
| Emitted conversions, comparisons, `match` and versions | `transformers/tstransforms/conversions.go` |
| Globals in emitted code, if the program uses their names | `transformers/globalnames.go` |
| Library: types and JavaScript | `bundled/libs/lib.static.d.ts`, `compiler/staticruntime.mjs` |
| Extra output files: runtime and hidden classes | `compiler/staticruntime.go`, `compiler/staticclasses.go` |
| Running the test programs | `testrunner/static_runner.go` |
| Error messages | `diagnostics/diagnosticMessages.json`, then `npx hereby generate:diagnostics` |

Add new files to the map.

## Staying close to upstream

The branch has to take in changes from upstream's `main` for a long time. Every line of upstream's code that it changes can conflict then, or stop working without a conflict.

- **New code goes into files of ts-static.** An edit in one of upstream's files is a hook, if possible one line: it calls a function in a file of ts-static, which does nothing without `static`.
- **Leave the rest of upstream's code as it is**, also where it could be better: don't rename, move, reorder or reformat it, and don't extract functions from it. If ts-static needs an upstream function to behave differently, add a hook to it instead of copying it, because a copy misses upstream's fixes.
- **Refactoring touches only code that is new in the branch.** An edit in an upstream file is fine if it makes the difference to upstream smaller, such as moving a block of ts-static into a file of its own. Merge duplicates only within ts-static, never between ts-static and upstream.
- **Check the difference** before a commit that touches upstream's files. It should contain only what the task needs:

  ```sh
  git diff --stat --diff-filter=M $(git merge-base main HEAD) -- tsc packages tools ':!tsc/testdata'
  ```

- **Rules of the checker that ts-static changes** can break without a conflict when upstream adds code: unions keep their written order instead of being sorted, `UnionReductionSubtype` can drop properties, so expressions that join values use `getJoinReduction` instead, and `conversionwalker.go` has to know every expression whose value meets an expected type.
- **Generated files** are generated again, not merged by hand.

### Updating from upstream

Only when the user asks for it: don't schedule or automate it, and don't start it as part of another task.

- **Merge upstream's `main` into `ts-static`, never rebase `ts-static` onto it.** Tickets, documents and models refer to commits of the branch by their id, and a rebase would also make us resolve the same conflict several times. Rebasing a topic branch onto `ts-static`, see "Parallel sessions", is fine.
- Generate the generated files again instead of resolving their conflicts.
- Afterwards, run the full check and all models, and look through upstream's changes to the checker for new places where types are compared.
- **Keep the list of `TestUsesOfUnionOrder` up to date** as part of the merge, if you are the agent that does it. The test fails if upstream adds code that sorts or searches with `CompareTypes`, or removes subtypes from a union. Its message says what to check. Fix the new code for ts-static if necessary, then add it to `usesOfUnionOrder` in `staticunions_test.go` with a reason. Ask the user only if a new place changes how ts-static behaves.
- If `assertUnionOrder` fails, new code creates a union in an order that ts-static doesn't allow. It can't tell whether members with a written order are swapped, so it doesn't replace the list.

Ticket 91 has the measurements.

## Tests

- While working: `node .scratch/ts-static/check.mjs quick`, a few seconds. `quick 7 8` also runs models 7 and 8, see `.scratch/ts-static/models/README.md`.
- To try a program: `node .scratch/ts-static/run.mjs program.ts`, which builds the compiler, prints the program's errors and runs it. `--show` also prints the JavaScript. Without a file, it only builds, and prints the compiler's path for the models. Use it instead of your own `go build`: without `-pgo=off`, that compiles everything twice.
- After a change to how a member of a union is chosen: `node .scratch/ts-static/members.mjs`, which runs the programs in `docs/ts-static/member-choice.md` and writes their results into it
- Before a commit, or once per batch for a subagent, see "Subagents": `node .scratch/ts-static/check.mjs full`, one to two minutes after a change to the compiler, less if nothing has to be compiled, and a few minutes in a new checkout. It runs all Go tests, lint, the format check and the models that test the compiler.

Don't sit through long commands. Run the full check in the background, and meanwhile write the ticket and the documents. Don't change the compiler, the library, the tests or the baselines until it has finished, or it checks a mixture. Don't build the playground at the same time either, because both need the whole processor.

While you develop a model or fix what it found, keep each run under about 30 seconds, with few rounds or only the failing seed. Do one long run at the end, in the background.

The models run with another seed each time and have to stay fast: a few seconds for each run. If a model fails:

1. Don't run the check again to get another seed. `check.mjs` has added the failing run to `models/seeds.json` and repeats it in every check until its entry names a finding or ticket.
2. Find out whether your change causes it, by running the same command with a compiler from before the change.
3. If it does, fix it. If it doesn't, record the bug as a finding, see "Bugs", and add its ID to the entry, as in `"ticket": "F12"`, or the number of the ticket that already covers it. An exclusion in a model names the same ID, as in `isLeftOut("F12")`. The check then lists it as a known bug and doesn't run it. If a later run fails because of the same bug, delete the entry that the check added for it.
4. Remove the entry when the bug is fixed and a compiler test covers it.

Both print only what failed and which baselines differ, with the path of the full log. Look at the differing baselines before you run `npx hereby baseline-accept`, which accepts everything in `baselines/local`.

Pitfalls:

- Changing the static library or `tsc/internal/compiler/staticruntime.mjs` changes the baselines of the tests that use it, and can change `tsc/incremental/static-versions-across-files.js`.
- Static tests with data files need `@noImplicitReferences: true`, or the data files are compiled.
- One test has one `@programArguments` list.
- A test with `@declaration: true` must not use the runtime, or it panics because the runtime has no `.d.ts` file. `console.log(text, …)` uses it if `text` can be any string.
- On a busy computer, tests that wait for file changes, such as `lspwatcher`, can time out. Run that package alone before looking for a cause.
- Quote patterns for the shell: `grep -r --include='*.go'`. Without the quotes, zsh stops with "no matches found" and searches nothing.

## Update the playground with every change

Every change to ts-static also updates the playground's examples, in `../ts-static-playground/packages/playground-v2`. In a batch of tickets, that happens once at its end, see "Subagents". `docs/ts-static/playground.md` describes the setup.

The playground copies the compiler and the test programs `staticIntro*`, `staticTourConfig` and some of `staticProgram*`. Its suggested changes find text in these programs, so a syntax change, such as banning `interface`, silently breaks them.

After a change to the language, its errors or these programs:

1. Update the text, suggested changes and expected errors in `src/introduction/article.ts` and `src/tour/chapters.ts`. Consider whether a new feature or error deserves a place in the introduction. The examples in `src/tour` are only whole programs.
2. In `packages/playground-v2`, run `node scripts/local-compiler.mjs`, which builds and copies the compiler and the programs, then `node scripts/test-tour.mjs`.
3. Tell the user to restart a server that is running on port 4173. Don't stop it yourself.
4. Commit in both repositories.

## Finishing a task

The user has given standing permission to commit. Do it without asking when the "Done when" list is met, the combinations with other features or the other places of a bug are covered, the full check passes, the playground is up to date and no question is open:

1. Set the ticket's status, tick its list, and run `issue-names.mjs`, see "Names of tickets". If a rule of the language has changed, run `node .scratch/ts-static/compare-examples.mjs <old tsc> <new tsc>`: it finds the examples in documents and open tickets that have another result now. Correct the text around each of them, and note the new result at the top of the ticket's "Problem". Search the documents for the old rule in words too.
2. Commit locally, on the `ts-static` branches of both repositories. Commit only your own files. Never push.
3. Delete the handover file, if there was one and everything in it is covered.
4. Suggest the next session with a button.

If something is open, ask instead of committing.

Above about 200,000 tokens of context, or once the conversation has been summarised, finish the current ticket but don't start another one. Suggest a new session. Don't split a ticket only for its size below that, because every new session has to read everything again.

## Subagents

When an orchestrating agent gives tickets to subagents, checks and builds take most of the time. So the slow steps run once per batch. Where these rules differ from "Finishing a task", they apply instead.

The orchestrator:

- Gives each subagent one ticket, or two that change the same code. A subagent that has passed 200,000 tokens of context gets no other ticket.
- Names in the prompt the files and functions to change, an earlier commit that is similar, and the sections to read, if it knows them.
- Runs at most two subagents that change the compiler at once, each in its own worktree, see "Parallel sessions".
- Updates the playground once, after the last ticket of the batch, or gives that to the last subagent. The batch is finished only then.

A subagent:

- Commits each ticket after `check.mjs quick` with the models that cover the change.
- Runs `check.mjs full` once, after its last ticket and before it reports. It fixes a failure in a new commit, because tickets can already refer to the earlier ones, and then repeats the full check.
- Leaves the playground alone, unless the prompt asks for it. It reports which examples, errors or syntax changed, so that the orchestrator knows what to update.
- Reports the result of the full check. If it couldn't run or didn't pass, it says so.

## Parallel sessions

One session at a time works on ts-static. If you find a bug on the way that isn't part of your task, record it as a finding, see "Bugs". If it is severe, you can also suggest a session with a button, whose prompt names the finding and says to start after the current one has committed. If another session is editing the main checkout, tell the user and wait, instead of working next to it.

The exception is work on a separate part of the code, such as the playground or documents, or when the user asks for it. Use the second worktree for that, `../TypeScript-2`, and `../ts-static-playground-2` for the playground. They are permanent: Go caches its results for each path, so every new worktree would add about 10 GB to the cache and build everything again. Don't create others.

A worktree is free if `git status` is clean and no branch is checked out. If it isn't free, wait or ask the user. To start, in `../TypeScript-2`:

```sh
git switch -c ts-static-<topic> ts-static
git clean -fdXq tsc/testdata/baselines/local     # results of the previous task, which baseline-accept would accept
```

If `package-lock.json` has changed since the last task, replace `node_modules` with a copy of the main checkout's: `cp -cR`, which takes no space on macOS. Run the playground's scripts with `TS_STATIC_REPO=<path of the compiler's worktree>`.

To finish, one full check is enough:

1. Commit, and rebase onto `ts-static`.
2. Run the full check, and amend the commit if something needs a fix.
3. In the main checkout, run `git merge --ff-only ts-static-<topic>`. If `ts-static` has moved in the meantime, rebase again and run only `check.mjs quick`. Repeat the full check only if the rebase had conflicts.
4. If git refuses because of another session's uncommitted changes, leave the branch and tell the user.
5. Free the worktree: `git switch --detach`, then `git branch -d ts-static-<topic>`.
