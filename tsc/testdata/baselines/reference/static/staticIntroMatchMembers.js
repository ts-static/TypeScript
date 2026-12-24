//// [tests/cases/static/staticIntroMatchMembers.ts] ////

//// [staticIntroMatchMembers.ts]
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


//// [staticIntroMatchMembers.js]
// The playground's introduction shows this program.
const fee = (payment) => payment.kind === "cash" ? ((_) => "no fee")(payment) : (online => `a fee for ${account(online)}`)(payment);
const account = (payment) => payment.kind === "card" ? (({ number }) => `card ${number}`)(payment) : (({ iban }) => `account ${iban}`)(payment);
console.log(fee({ kind: "cash" }));
console.log(fee({ kind: "card", number: "1234" }));
console.log(fee({ kind: "transfer", iban: "AT12" }));
export {};
