//// [tests/cases/static/staticIntroMatchListeners.ts] ////

//// [staticIntroMatchListeners.ts]
// The playground's introduction shows this program.

type Click = { x: double; y: double };
type Key = { key: string };

type Listener = ((click: Click) => string) | ((key: Key) => string);

const listeners: Listener[] = [
    ({ x, y }: Click) => `clicked at ${x} and ${y}`,
    ({ key }: Key) => `pressed ${key}`,
];

for (const listener of listeners) {
    console.log(match(listener,
        (onClick: (click: Click) => string) => onClick({ x: 1.5, y: 2.5 }),
        (onKey: (key: Key) => string) => onKey({ key: "Enter" })));
}


//// [staticIntroMatchListeners.js]
// The playground's introduction shows this program.
const listeners = [
    __label_1(({ x, y }) => `clicked at ${x} and ${y}`, 0),
    __label_1(({ key }) => `pressed ${key}`, 1),
];
for (const listener of listeners) {
    console.log(listener.label === 0 ? ((onClick) => onClick({ x: 1.5, y: 2.5 }))(listener) : ((onKey) => onKey({ key: "Enter" }))(listener));
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
export {};
