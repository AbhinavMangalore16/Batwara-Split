export interface DebtEntry {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

/**
 * Greedy debt simplification algorithm.
 * Time complexity: O(n log n) due to sorting.
 * Avoids floating point errors by rounding to 2 decimal places.
 */
export function simplifyDebts(netBalances: Map<string, number>): DebtEntry[] {
  const round2 = (n: number) => Math.round(n * 100) / 100;

  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  for (const [userId, balance] of netBalances) {
    const rounded = round2(balance);
    if (rounded > 0) {
      creditors.push({ userId, amount: rounded });
    } else if (rounded < 0) {
      debtors.push({ userId, amount: Math.abs(rounded) });
    }
  }

  // Sort descending by amount
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const result: DebtEntry[] = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const transfer = round2(Math.min(creditor.amount, debtor.amount));

    if (transfer > 0) {
      result.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amount: transfer,
      });
    }

    creditor.amount = round2(creditor.amount - transfer);
    debtor.amount = round2(debtor.amount - transfer);

    if (creditor.amount === 0) ci++;
    if (debtor.amount === 0) di++;
  }

  return result;
}
