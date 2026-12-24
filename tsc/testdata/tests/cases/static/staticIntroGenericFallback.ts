// The playground's introduction shows this program.

const or = <T>(value: T | Error, fallback: T): T => match(value,
    (_: Error) => fallback,
    rest => rest);

const divide = (a: double, b: double): double | Error =>
    b === 0.0 ? new Error("Division by zero") : a / b;

console.log(or(divide(3.0, 2.0), 0.0));
console.log(or(divide(3.0, 0.0), 0.0));
