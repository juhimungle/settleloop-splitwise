export interface ExpenseItem {
  id: string;
  title: string;
  amountInr: number;
  paidBy: string;
  splitAmong: string[];
  settledOutside?: boolean;
}

export interface ExternalCredit {
  from: string;
  to: string;
  amountInr: number;
  note?: string;
}

export interface MemberLedger {
  member: string;
  totalPaidInr: number;
  totalShareInr: number;
  outsidePaidInr: number;
  outsideReceivedInr: number;
  netBalanceInr: number; // positive = owed money, negative = owes money
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amountInr: number;
}

export interface SettlementSummary {
  totalSpendInr: number;
  settledExpenseCount: number;
  totalExpenseCount: number;
  completionPct: number;
  ledgers: MemberLedger[];
  transfers: SettlementTransfer[];
  auditLines: string[];
}

const toPaise = (inr: number) => Math.round(inr * 100);
const toInr = (paise: number) => Number((paise / 100).toFixed(2));

/**
 * Deterministic integer-paise settlement calculator.
 * Money arithmetic NEVER happens inside the LLM.
 */
export function computeSettlementPlan(
  expenses: ExpenseItem[],
  externalCredits: ExternalCredit[] = []
): SettlementSummary {
  const membersSet = new Set<string>();
  for (const e of expenses) {
    if (e.paidBy) membersSet.add(e.paidBy);
    for (const m of e.splitAmong) {
      if (m) membersSet.add(m);
    }
  }
  for (const c of externalCredits) {
    if (c.from) membersSet.add(c.from);
    if (c.to) membersSet.add(c.to);
  }

  const members = Array.from(membersSet);
  const paid = new Map<string, number>();
  const share = new Map<string, number>();
  const outPaid = new Map<string, number>();
  const outRecv = new Map<string, number>();

  for (const m of members) {
    paid.set(m, 0);
    share.set(m, 0);
    outPaid.set(m, 0);
    outRecv.set(m, 0);
  }

  let totalSpendPaise = 0;
  let settledExpenseCount = 0;
  const auditLines: string[] = [];

  for (const exp of expenses) {
    const amtP = Math.max(0, toPaise(exp.amountInr));
    totalSpendPaise += amtP;
    if (exp.settledOutside) {
      settledExpenseCount += 1;
      auditLines.push(
        `${exp.title}: ₹${toInr(amtP)} already marked settled outside (excluded from open transfers).`
      );
      continue;
    }

    paid.set(exp.paidBy, (paid.get(exp.paidBy) || 0) + amtP);

    const participants = exp.splitAmong.length > 0 ? exp.splitAmong : [exp.paidBy];
    const baseShare = Math.floor(amtP / participants.length);
    let remainder = amtP - baseShare * participants.length;

    for (const p of participants) {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      share.set(p, (share.get(p) || 0) + baseShare + extra);
    }

    auditLines.push(
      `${exp.title}: ₹${toInr(amtP)} paid by ${exp.paidBy}, split across ${participants.join(
        ", "
      )} (~₹${toInr(baseShare)}/person).`
    );
  }

  for (const credit of externalCredits) {
    const amtP = Math.max(0, toPaise(credit.amountInr));
    if (amtP === 0 || credit.from === credit.to) continue;
    outPaid.set(credit.from, (outPaid.get(credit.from) || 0) + amtP);
    outRecv.set(credit.to, (outRecv.get(credit.to) || 0) + amtP);
    auditLines.push(
      `Outside payment recorded: ${credit.from} already paid ${credit.to} ₹${toInr(
        amtP
      )}${credit.note ? ` (${credit.note})` : ""}.`
    );
  }

  const netMap = new Map<string, number>();
  const ledgers: MemberLedger[] = members.map((m) => {
    const p = paid.get(m) || 0;
    const s = share.get(m) || 0;
    const op = outPaid.get(m) || 0;
    const or = outRecv.get(m) || 0;
    const net = p - s + op - or;
    netMap.set(m, net);
    return {
      member: m,
      totalPaidInr: toInr(p),
      totalShareInr: toInr(s),
      outsidePaidInr: toInr(op),
      outsideReceivedInr: toInr(or),
      netBalanceInr: toInr(net),
    };
  });

  // Greedy minimum-transfer settlement in paise
  const debtors = members
    .map((m) => ({ member: m, amt: -(netMap.get(m) || 0) }))
    .filter((d) => d.amt > 0)
    .sort((a, b) => b.amt - a.amt);

  const creditors = members
    .map((m) => ({ member: m, amt: netMap.get(m) || 0 }))
    .filter((c) => c.amt > 0)
    .sort((a, b) => b.amt - a.amt);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const settleP = Math.min(d.amt, c.amt);
    if (settleP > 0) {
      transfers.push({
        from: d.member,
        to: c.member,
        amountInr: toInr(settleP),
      });
    }
    d.amt -= settleP;
    c.amt -= settleP;
    if (d.amt === 0) i += 1;
    if (c.amt === 0) j += 1;
  }

  const totalExpenseCount = expenses.length;
  const openCount = expenses.filter((e) => !e.settledOutside).length;
  const effectiveSettled =
    transfers.length === 0 && totalExpenseCount > 0
      ? totalExpenseCount
      : settledExpenseCount;
  const completionPct =
    totalExpenseCount > 0
      ? Math.round((effectiveSettled / totalExpenseCount) * 100)
      : openCount === 0
      ? 100
      : 0;

  return {
    totalSpendInr: toInr(totalSpendPaise),
    settledExpenseCount: effectiveSettled,
    totalExpenseCount,
    completionPct,
    ledgers,
    transfers,
    auditLines,
  };
}
