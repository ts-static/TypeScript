// JSON that is nested too deeply is valid, so it is a panic instead of an `Error`.

const double = (text: string, times: bigint): string => times === 0 ? text : double(text + text, times - 1);
const nested = (times: bigint) => double("[", times) + double("]", times);
console.log(match(JSON.parse(nested(8)), (_: Error) => "error", _ => "json"));
console.log(match(JSON.parse(nested(20)), (_: Error) => "error", _ => "json"));
