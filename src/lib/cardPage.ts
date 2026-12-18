import { D, type Dec } from "../engine";
import {
  monthKey,
  summarise,
  type BudgetData,
  type PayInstrument,
} from "./budget";
import { cardBill, cardBillPayments, daysBetween, type CardBill } from "./cardBill";
import type { Reminder } from "./memory";
import { liveBills, repeatWord } from "./recurring";

/**
 * What the card page (R4-3, F10-8d / F10-8e) shows, worked out from the entries. Pure: it reuses cardBill (the one place the bill
 * maths lives) and summarise, and adds no maths of its own beyond picking and counting. `today` is "YYYY-MM-DD".
 */
export interface CardPageFigures {
  /** All-time owed on a credit card (negative = paid ahead). Null for anything that is not a credit card. */
  owed: Dec | null;
  /** max(0, -owed): the "₹X credit" figure. */
  credit: Dec;
  /** The bill still to pay and when. Null when nothing is due (or no due day is set). */
  due: { on: string; days: number; overdue: boolean } | null;
  /** Words under "Nothing due" ("Paid in full"), or null. */
  dueNote: string | null;
  /** Credit used of the limit. Null when the card has no usable limit. */
  limit: { limit: Dec; used: Dec; free: Dec; pct: number } | null;
  /** Live entries on this card this calendar month, settlements included: exactly the list "See entries" opens. */
  entries: number;
}

export interface CardKeyPoints {
  /** A card with a statement day: net charges in the open cycle and the day it closes. */
  cycle: { spent: Dec; closesOn: string } | null;
  /** The newest bill payment, with how it stands now. */
  lastPayment: {
    date: string;
    amount: Dec;
    note: "part" | "full" | "ahead";
  } | null;
  /** Running recurring bills charged to this card. `more` counts the ones after the first. */
  recurring: {
    title: string;
    repeat: string;
    amount: string | null;
    nextDue: number | null;
    more: number;
  } | null;
  /** The category with the most spent on this card this month. */
  mostSpent: { name: string; amount: Dec } | null;
}

export function cardPageFigures(
  budget: BudgetData,
  card: PayInstrument,
  today: string,
): CardPageFigures {
  const entries = summarise(budget, monthKey(new Date(`${today}T12:00:00`)), {
    instrumentId: card.id,
  }).entries.length;
  const b = card.kind === "credit" ? cardBill(budget, card.id, today) : null;
  if (!b)
    return {
      owed: null,
      credit: new D(0),
      due: null,
      dueNote: null,
      limit: null,
      entries,
    };
  // The closed statement's due date while something is still owed on it; else, when the card owes anything, the due date of the
  // statement that will bill it (the charges so far). Nothing owed: nothing due.
  const dueOn =
    b.state === "upcoming" || b.state === "partPaid"
      ? b.dueOn
      : b.owed.gt(0)
        ? b.nextDueOn
        : null;
  const due =
    dueOn === null
      ? null
      : {
          on: dueOn,
          days: Math.abs(daysBetween(today, dueOn)),
          overdue: dueOn < today && b.pastDue,
        };
  const cap = card.creditLimit ? new D(card.creditLimit) : null;
  const used = b.owed.gt(0) ? b.owed : new D(0);
  const limit =
    cap && cap.gt(0)
      ? {
          limit: cap,
          used,
          free: cap.minus(used),
          pct: Math.min(100, used.div(cap).times(100).toNumber()),
        }
      : null;
  return {
    owed: b.owed,
    credit: b.credit,
    due,
    dueNote: due === null && b.state === "paid" ? "Paid in full" : null,
    limit,
    entries,
  };
}

export function cardKeyPoints(
  budget: BudgetData,
  card: PayInstrument,
  reminders: readonly Pick<Reminder, "cardId" | "dueAt">[],
  today: string,
): CardKeyPoints {
  const b = card.kind === "credit" ? cardBill(budget, card.id, today) : null;
  const cycle =
    b && b.nextCloseOn !== null
      ? { spent: b.soFar, closesOn: b.nextCloseOn }
      : null;
  const last = b ? cardBillPayments(budget, card.id)[0] : undefined;
  const lastPayment =
    b && last ? { date: last.date, amount: last.amount, note: paymentNote(b, last.date) } : null;
  const bills = liveBills(budget).filter(
    (i) => i.kind === "bill" && !i.paused && i.instrumentId === card.id,
  );
  const first = bills[0];
  const recurring = first
    ? {
        title: first.title,
        repeat: repeatWord(first),
        amount: first.amount,
        nextDue:
          reminders.find((r) => r.cardId === first.cardId)?.dueAt ?? null,
        more: bills.length - 1,
      }
    : null;
  const top = summarise(budget, monthKey(new Date(`${today}T12:00:00`)), {
    instrumentId: card.id,
  })
    .lines.filter((l) => l.spent.gt(0))
    .sort((x, y) => y.spent.comparedTo(x.spent))[0];
  return {
    cycle,
    lastPayment,
    recurring,
    mostSpent: top ? { name: top.name, amount: top.spent } : null,
  };
}

/**
 * How the newest payment stands, judged from the bill it paid, never from the card's all-time owed (new charges after a full
 * payment do not make it "part"). A payment on the closed bill: part paid, paid ahead (beyond the bill, or a credit) or in full.
 * An older payment paid an earlier bill: in full, or ahead while the card holds a credit. No statement day: from what is owed.
 */
function paymentNote(b: CardBill, date: string): "part" | "full" | "ahead" {
  if (b.closedOn === null) return b.owed.gt(0) ? "part" : b.owed.lt(0) ? "ahead" : "full";
  if (b.state === "credit") return "ahead";
  if (date <= b.closedOn) return "full";
  if (b.state === "partPaid" || b.state === "upcoming") return "part";
  if (b.state === "paid") return b.extra.gt(0) ? "ahead" : "full";
  return "ahead"; // noBill: paid when nothing was billed
}

/** "Name · bank · last 4" (Q56): the bank only when the name does not already say it, the last four only when there are four. */
export function cardTitle(card: Pick<PayInstrument, "name" | "bank" | "last4">): string {
  const name = card.name.trim();
  const bank = card.bank.trim();
  const hasBank = bank === "" || name.toLowerCase().includes(bank.toLowerCase());
  return [name, hasBank ? "" : bank, card.last4].filter(Boolean).join(" · ");
}

/** "in 5 days", "today", "tomorrow", "2 days overdue": how far a due date is (F10-8d, F6-5). */
export const dueWords = (days: number, overdue: boolean): string =>
  overdue
    ? days === 1 ? "1 day overdue" : `${days} days overdue`
    : days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;

/** The reminder lead, in words ("3 days before the due day"). */
export const leadWords = (n: number): string =>
  n === 0 ? "On the due day" : n === 1 ? "1 day before the due day" : `${n} days before the due day`;
