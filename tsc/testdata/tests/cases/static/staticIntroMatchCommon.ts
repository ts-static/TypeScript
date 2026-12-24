// The playground's introduction shows this program.

type Card = { kind: "card"; number: string; fee: double };
type Transfer = { kind: "transfer"; iban: string; fee: double };
type Cash = { kind: "cash" };

const cost = (payment: Card | Transfer | Cash): string => match(payment,
    ({ kind, fee }: Card | Transfer) => `${kind} costs ${fee}`,
    (_: Cash) => "cash is free");

console.log(cost({ kind: "card", number: "1234", fee: 1.5 }));
console.log(cost({ kind: "transfer", iban: "AT12", fee: 0.5 }));
console.log(cost({ kind: "cash" }));
