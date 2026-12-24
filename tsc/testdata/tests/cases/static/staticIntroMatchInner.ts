// The playground's introduction shows this program.

type Size = `${double}${"px" | "%"}`;

const pixels = ([value, unit]: Size, whole: double) => match(unit,
    (_: "px") => value,
    (_: "%") => value * whole / 100.0);

const area = ([width, height]: `${Size} x ${Size}`) => pixels(width, 800.0) * pixels(height, 600.0);

console.log(area("20px x 30px"));
console.log(area("50% x 10.5px"));
