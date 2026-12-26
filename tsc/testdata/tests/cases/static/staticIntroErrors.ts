// The playground's introduction shows this program.

const parseAge = (text: string): bigint | Error => match(text,
    ([age]: `${bigint}`) => age,
    _ => new Error(`'${text}' is not an age`));

const birthday = (text: string): string => match(parseAge(text),
    ({ message }: Error) => `Sorry, ${message}`,
    age => `You will be ${age + 1}`);

console.log(birthday("36"));
console.log(birthday("young"));
