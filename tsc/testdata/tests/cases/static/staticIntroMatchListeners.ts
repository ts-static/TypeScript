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
