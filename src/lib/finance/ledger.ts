export type JournalLineInput = {
  currencyCode: string;
  debitMinor: bigint;
  creditMinor: bigint;
};

export function assertBalancedJournal(lines: JournalLineInput[]): void {
  if (lines.length < 2) throw new Error("A journal entry requires at least two lines.");
  const totals = new Map<string, { debit: bigint; credit: bigint }>();
  for (const line of lines) {
    if (!/^[A-Z]{3}$/.test(line.currencyCode)) throw new Error("Invalid journal currency code.");
    if (line.debitMinor < 0n || line.creditMinor < 0n) throw new Error("Journal amounts cannot be negative.");
    const hasDebit = line.debitMinor > 0n;
    const hasCredit = line.creditMinor > 0n;
    if (hasDebit === hasCredit) throw new Error("Each journal line must contain either a debit or a credit.");
    const total = totals.get(line.currencyCode) ?? { debit: 0n, credit: 0n };
    total.debit += line.debitMinor;
    total.credit += line.creditMinor;
    totals.set(line.currencyCode, total);
  }
  for (const [currency, total] of totals) {
    if (total.debit !== total.credit) throw new Error("Journal entry is not balanced for " + currency + ".");
  }
}

export function customerLiabilityBalance(lines: JournalLineInput[], currencyCode: string): bigint {
  return lines
    .filter(line => line.currencyCode === currencyCode)
    .reduce((balance, line) => balance + line.creditMinor - line.debitMinor, 0n);
}

export function availableMinorUnits(postedBalance: bigint, activeReservations: bigint): bigint {
  if (postedBalance < 0n || activeReservations < 0n) throw new Error("Balances and reservations cannot be negative.");
  if (activeReservations > postedBalance) throw new Error("Reservations exceed the posted customer balance.");
  return postedBalance - activeReservations;
}
