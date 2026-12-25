// @static: true

// A property that only one side declares counts as missing on the other side, and equals `undefined` there.

type Draft = { text: string; note?: string };
type Sent = { text: string };
const isUnchanged = (draft: Draft, sent: Sent): boolean => draft === sent;
console.log("optional", isUnchanged({ text: "a" }, { text: "a" }), isUnchanged({ text: "a", note: "b" }, { text: "a" }), isUnchanged({ text: "b" }, { text: "a" }));

type Noted = { text: string; note: string | undefined };
const isWithoutNote = (noted: Noted, sent: Sent): boolean => sent === noted;
console.log("required", isWithoutNote({ text: "a", note: undefined }, { text: "a" }), isWithoutNote({ text: "a", note: "b" }, { text: "a" }));
const isSameNote = (noted: Noted, draft: Draft): boolean => noted === draft;
console.log("required and optional", isSameNote({ text: "a", note: undefined }, { text: "a" }), isSameNote({ text: "a", note: "b" }, { text: "a" }));

type Remarked = { text: string; remark?: bigint };
const isPlain = (draft: Draft, remarked: Remarked): boolean => draft === remarked;
console.log("two optional", isPlain({ text: "a" }, { text: "a" }), isPlain({ text: "a", note: "b" }, { text: "a" }), isPlain({ text: "a" }, { text: "a", remark: 1 }), isPlain({ text: "a", note: "b" }, { text: "a", remark: 1 }));

type Texts = { [key: string]: string };
const hasOnlyText = (texts: Texts, sent: Sent): boolean => texts === sent;
console.log("dictionary", hasOnlyText({ text: "a" }, { text: "a" }), hasOnlyText({ text: "a", note: "b" }, { text: "a" }), hasOnlyText({}, { text: "a" }), hasOnlyText({ note: "a" }, { text: "a" }));
const isDraft = (draft: Draft, texts: Texts): boolean => draft === texts;
console.log("dictionary and optional", isDraft({ text: "a" }, { text: "a" }), isDraft({ text: "a", note: "b" }, { text: "a", note: "b" }), isDraft({ text: "a" }, { text: "a", note: "b" }));
const isNoted = (noted: Noted, texts: Texts): boolean => noted === texts;
console.log("dictionary and undefined", isNoted({ text: "a", note: undefined }, { text: "a" }), isNoted({ text: "a", note: "b" }, { text: "a" }));
const isEmpty = (texts: Texts): boolean => texts === {};
const areEmpty = (counts: { [key: string]: double }, name: { name?: string }): boolean => counts === name;
console.log("empty", isEmpty({}), isEmpty({ a: "b" }), areEmpty({}, {}), areEmpty({ name: 1.0 }, { name: "a" }), areEmpty({}, { name: "a" }));
type Known = { text: string; note: string | undefined; [key: string]: string | undefined };
const isKnown = (known: Known, sent: Sent): boolean => known === sent;
console.log("known keys", isKnown({ text: "a", note: undefined }, { text: "a" }), isKnown({ text: "a", note: undefined, x: undefined }, { text: "a" }), isKnown({ text: "a", note: "b" }, { text: "a" }), isKnown({ text: "a", note: undefined, x: "b" }, { text: "a" }));
type Attributes = { [key: `data-${string}`]: string };
const isAttribute = (attributes: Attributes, other: { "data-id": string; id?: string }): boolean => attributes === other;
console.log("keys with a pattern", isAttribute({ "data-id": "a" }, { "data-id": "a" }), isAttribute({ "data-id": "a" }, { "data-id": "a", id: "b" }));

// The same holds inside of other values.
const inList = (drafts: Draft[], sent: Sent[]): boolean => drafts === sent;
console.log("list", inList([{ text: "a" }], [{ text: "a" }]), inList([{ text: "a", note: "b" }], [{ text: "a" }]), inList([], []), inList([{ text: "a" }], []));
const inTuple = (a: [{ k: undefined }, 2], b: [{}, 2.0]): boolean => a === b;
console.log("tuple", inTuple([{ k: undefined }, 2], [{}, 2.0]));
const inRecord = (a: { draft: Draft; count: 3 }, b: { draft: Sent; count: double }): boolean => a === b;
console.log("record", inRecord({ draft: { text: "a" }, count: 3 }, { draft: { text: "a" }, count: 3.0 }), inRecord({ draft: { text: "a", note: "b" }, count: 3 }, { draft: { text: "a" }, count: 3.0 }));
const inDictionary = (a: { [key: string]: Draft }, b: { [key: string]: Sent }): boolean => a !== b;
console.log("in dictionary", inDictionary({ x: { text: "a" } }, { x: { text: "a" } }), inDictionary({ x: { text: "a", note: "b" } }, { x: { text: "a" } }));
const inUnion = (a: Draft | undefined, b: Sent | string): boolean => a === b;
console.log("union", inUnion({ text: "a" }, { text: "a" }), inUnion({ text: "a", note: "b" }, { text: "a" }), inUnion(undefined, "a"));
type Tree = { name: string; note?: string; children: Tree[] };
type Outline = { name: string; children: Outline[] };
const isOutline = (tree: Tree, outline: Outline): boolean => tree === outline;
console.log("recursive", isOutline({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isOutline({ name: "a", children: [{ name: "b", note: "c", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }));
class Post {
    constructor(private draft: Draft, private sent: Sent) {}
    isUnchanged(): boolean { return this.draft === this.sent; }
}
console.log("class", new Post({ text: "a" }, { text: "a" }).isUnchanged(), new Post({ text: "a", note: "b" }, { text: "a" }).isUnchanged());

// The entry of the dictionary is a text and that of the record isn't, but both can be missing. So `2` still widens.
const besides = (a: string | [{ note: undefined | double }, 2], b: string | [Texts, 2.0]): boolean => a === b;
console.log("missing entry", besides([{ note: undefined }, 2], [{}, 2.0]), besides([{ note: 1.0 }, 2], [{ note: "a" }, 2.0]), besides([{ note: undefined }, 2], [{ note: "a" }, 2.0]));

// Generic code.
type Entry<T> = { value: T; note?: string };
const isSameEntry = <T extends Data>(a: Entry<T>, b: { value: T }): boolean => a === b;
console.log("generic", isSameEntry({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameEntry({ value: 1, note: "a" }, { value: 1 }), isSameEntry<bigint>({ value: 1 }, { value: 2 }));
const isAbsent = <T extends Data>(a: { text: string; value: T }, b: Sent): boolean => a === b;
console.log("generic property", isAbsent<undefined>({ text: "a", value: undefined }, { text: "a" }), isAbsent({ text: "a", value: "b" }, { text: "a" }));
const isEntry = <T extends Data>(a: { [key: string]: T }, b: { value: T; other?: T }): boolean => a === b;
console.log("generic dictionary", isEntry<bigint>({ value: 1 }, { value: 1 }), isEntry<bigint>({ value: 1, other: 2 }, { value: 1 }), isEntry<bigint>({ value: 1, other: 2 }, { value: 1, other: 2 }));
const isOne = <T extends Data>(a: { value: T | 1; note?: string }, b: { value: T }): boolean => a === b;
console.log("version", isOne<double>({ value: 1 }, { value: 1.0 }), isOne<double>({ value: 1, note: "a" }, { value: 1.0 }), isOne<string>({ value: 1 }, { value: "a" }));

// A function that only one side can have is compared with a missing property.
type Button = { label: string; onPress?: () => string };
const isInactive = (button: Button, label: { label: string }): boolean => button === label;
console.log("function", isInactive({ label: "a" }, { label: "a" }), isInactive({ label: "a", onPress: () => "b" }, { label: "a" }));
const isStored = (button: Button, stored: { label: string; [key: string]: string }): boolean => button === stored;
console.log("function and dictionary", isStored({ label: "a" }, { label: "a" }), isStored({ label: "a", onPress: () => "b" }, { label: "a", onPress: "b" }));
const inButtons = (a: string | [Button], b: string | [{ label: string }]): boolean => a === b;
console.log("functions in a union", inButtons([{ label: "a" }], [{ label: "a" }]), inButtons([{ label: "a", onPress: () => "b" }], [{ label: "a" }]));
const isIdle = <T>(a: { label: string; run?: T }, b: { label: string }): boolean => a === b;
console.log("generic function", isIdle<() => double>({ label: "a", run: () => 1.0 }, { label: "a" }), isIdle<() => double>({ label: "a" }, { label: "a" }));
