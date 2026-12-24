// The playground's introduction shows this program.

type Card = { kind: "card"; number: string };
type Transfer = { kind: "transfer"; iban: string };
type Cash = { kind: "cash" };
type Payment = Card | Transfer | Cash;

const fee = (payment: Payment): string => match(payment,
    (_: Cash) => "no fee",
    online => `a fee for ${account(online)}`);

const account = (payment: Card | Transfer): string => match(payment,
    ({ number }) => `card ${number}`,
    ({ iban }) => `account ${iban}`);

console.log(fee({ kind: "cash" }));
console.log(fee({ kind: "card", number: "1234" }));
console.log(fee({ kind: "transfer", iban: "AT12" }));
