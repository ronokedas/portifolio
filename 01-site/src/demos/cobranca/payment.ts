export type Payment = {
  amount: number;
  balance: number;
  paid: boolean;
  reminders: string[];
  sent: boolean;
};

export function openPayment(amount: number): Payment {
  return {
    amount,
    balance: amount,
    paid: false,
    reminders: ["15h"],
    sent: false,
  };
}

export const sampleInvoice = openPayment(48000);

// A prévia e a carteira usam exatamente as mesmas transições, sem estado global.
export function registerPayment<T extends Payment>(invoice: T): T {
  return invoice.paid
    ? invoice
    : { ...invoice, paid: true, balance: 0, reminders: [] };
}

export function undoPayment<T extends Payment>(invoice: T): T {
  return !invoice.paid
    ? invoice
    : {
        ...invoice,
        paid: false,
        balance: invoice.amount,
        reminders: invoice.sent ? [] : ["15h"],
      };
}
