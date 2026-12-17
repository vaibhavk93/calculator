import { useEffect, useMemo, useState } from "react";
import { FormField } from "../../components/FormField";
import { FormPage } from "../../components/FormPage";
import { PickerSelect, type PickOption } from "../../components/PickerSelect";
import { Row, Section } from "../../components/Section";
import { Sheet } from "../../components/Sheet";
import { useApp } from "../../components/StoreProvider";
import { D, type Dec } from "../../engine";
import {
  PAID_FROM_CASH,
  dayKey,
  instrumentLabel,
  type BudgetData,
  type PayInstrument,
} from "../../lib/budget";
import {
  billDayWords,
  cardBill,
  cardBillPayments,
  daysBetween,
  validateCardBillPayment,
  type CardBill,
  type CardBillPayment,
} from "../../lib/cardBill";
import { cardTitle, dueWords } from "../../lib/cardPage";
import { cardBillFor } from "../../lib/recurring";
import { ChipChoice } from "./addKit";
import { MoneyInput } from "./formKit";
import { shortDate, useMoney } from "./SpendSummary";

const LEADS = [
  { days: 0, label: "On the day" },
  { days: 1, label: "1 day" },
  { days: 3, label: "3 days" },
  { days: 5, label: "5 days" },
] as const;
const NOT_SAID = "none";
const STATE_WORDS: Record<CardBill["state"], string> = {
  noCycle: "",
  noBill: "No bill",
  upcoming: "Upcoming",
  partPaid: "Part paid",
  paid: "Paid in full",
  credit: "Credit",
};

const dayBefore = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
};
const amountOf = (v: string): Dec | null => {
  if (!/^\d*\.?\d+$/.test(v)) return null;
  try {
    return new D(v);
  } catch {
    return null;
  }
};
const clock = (ms: number) => {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const fromWords = (budget: BudgetData, p: CardBillPayment) => {
  if (p.paidFrom === null) return "";
  if (p.paidFrom === PAID_FROM_CASH) return "from Cash";
  const i = budget.instruments.find((x) => x.id === p.paidFrom);
  return i ? `from ${instrumentLabel(i)}` : "";
};

/**
 * One credit card's bill (F6-5, F6-7, F6-7b, F6-7c): the bill, what is still owed, its state, the due date, the reminder and the
 * payments on it. "Mark paid" opens a bottom sheet (Q1). The bill maths is lib/cardBill.ts; payments go through payCardBill.
 */
export function CardBillPage({
  id,
  onBack,
  onEdit,
}: {
  id: string;
  onBack: () => void;
  onEdit: () => void;
}) {
  const budget = useApp((s) => s.budget);
  const reminders = useApp((s) => s.reminders);
  const setReminder = useApp((s) => s.setCardBillReminder);
  const setLead = useApp((s) => s.setCardBillLead);
  const money = useMoney();
  const [paying, setPaying] = useState(false);
  const card = budget.instruments.find(
    (i) => i.id === id && i.deletedAt === null,
  );
  const today = dayKey(new Date());
  const bill = useMemo(
    () => (card ? cardBill(budget, card.id, today) : null),
    [budget, card, today],
  );
  const gone = !card || !bill;
  useEffect(() => {
    if (gone) onBack();
  }, [gone, onBack]);
  if (!card || !bill) return null;

  const item = cardBillFor(budget, card.id);
  const rem =
    item && !item.paused
      ? reminders.find((r) => r.cardId === item.cardId && !r.done)
      : undefined;
  const noDueDay = card.dueDay == null;
  const owing = bill.state === "upcoming" || bill.state === "partPaid";
  const due =
    bill.dueOn && owing
      ? {
          days: Math.abs(daysBetween(today, bill.dueOn)),
          overdue: bill.pastDue,
        }
      : null;
  const history = cardBillPayments(budget, card.id).filter(
    (p) => bill.closedOn !== null && p.date <= bill.closedOn,
  );
  const shown = bill.bill.gt(0) ? bill.bill : bill.credit.gt(0) ? bill.credit : bill.bill;

  return (
    <>
      <FormPage
        title={cardTitle(card)}
        onClose={onBack}
        footer={
          owing ? (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setPaying(true)}
            >
              {bill.state === "partPaid"
                ? `Pay the rest · ${money(bill.stillOwed)}`
                : "Mark paid"}
            </button>
          ) : undefined
        }
      >
        <div className="cardpg__tile" data-testid="bill-tile">
          <div className="cardpg__figs">
            <span className="cardpg__fig">
              <span className="row__hint">
                {STATE_WORDS[bill.state]}
                {bill.closedOn ? ` · ${shortDate(bill.closedOn)}` : ""}
              </span>
              <span className="cardpg__big" data-testid="bill-amount">
                {bill.state === "credit"
                  ? `${money(bill.credit)} credit`
                  : money(shown)}
              </span>
              {bill.state === "partPaid" && (
                <span className="row__hint">
                  {money(bill.paidSince)} paid of {money(bill.bill)}
                </span>
              )}
            </span>
            {(owing || bill.state === "paid") && (
              <span className="cardpg__fig cardpg__fig--end">
                <span className="row__hint">Still owed</span>
                <span className="cardpg__mid" data-testid="bill-owed">
                  {money(bill.stillOwed)}
                </span>
                {due ? (
                  due.overdue ? (
                    <span className="note" data-tone="error">
                      Due {billDayWords(bill.dueOn!)} · {dueWords(due.days, true)}
                    </span>
                  ) : (
                    <span className="row__hint">
                      Due {billDayWords(bill.dueOn!)} · {dueWords(due.days, false)}
                    </span>
                  )
                ) : bill.nextDueOn ? (
                  <span className="row__hint">
                    Next due {billDayWords(bill.nextDueOn)}
                  </span>
                ) : null}
              </span>
            )}
          </div>
          {bill.state === "paid" && bill.extra.gt(0) && (
            <p className="cardpg__line row__hint">
              {money(bill.extra)} paid ahead, taken off the next bill
            </p>
          )}
        </div>

        <Section label="Reminder">
          {noDueDay ? (
            <Row
              label="Add a due day first"
              hint="Reminders need the card's due day"
              onClick={onEdit}
            />
          ) : (
            <div className="ffield billpg__rem">
              <span className="ffield__label" id="bill-lead-label">
                Remind me before the due date
              </span>
              <div
                className="chips"
                role="group"
                aria-labelledby="bill-lead-label"
              >
                {LEADS.map((l) => (
                  <button
                    key={l.days}
                    type="button"
                    className="chip"
                    aria-pressed={rem?.leadDays === l.days}
                    onClick={() => {
                      if (rem?.leadDays === l.days) setReminder(card.id, false);
                      else if (rem) setLead(card.id, l.days);
                      else setReminder(card.id, true, l.days);
                    }}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <p className="ffield__hint">
                {rem
                  ? `Next reminder: ${shortDate(dayKey(new Date(rem.dueAt)))}, ${clock(rem.dueAt)}`
                  : "Off"}
              </p>
            </div>
          )}
        </Section>

        {bill.payments.length > 0 && (
          <Section title="Payments on this bill" count={bill.payments.length}>
            {bill.payments.map((p) => (
              <Row
                key={p.id}
                label={shortDate(p.date)}
                hint={fromWords(budget, p) || undefined}
                value={money(p.amount)}
              />
            ))}
          </Section>
        )}
        {history.length > 0 && (
          <Section title="Paid bills" count={history.length}>
            {history.slice(0, 6).map((p) => (
              <Row
                key={p.id}
                label={shortDate(p.date)}
                hint={fromWords(budget, p) || undefined}
                value={money(p.amount)}
              />
            ))}
          </Section>
        )}
      </FormPage>
      {paying && (
        <MarkPaidSheet card={card} bill={bill} onClose={() => setPaying(false)} />
      )}
    </>
  );
}

/** Mark paid (F6-6, F6-6b, F6-6c) as a bottom sheet: amount, day, Paid from; more than the bill asks what the extra is. */
function MarkPaidSheet({
  card,
  bill,
  onClose,
}: {
  card: PayInstrument;
  bill: CardBill;
  onClose: () => void;
}) {
  const budget = useApp((s) => s.budget);
  const pay = useApp((s) => s.payCardBill);
  const money = useMoney();
  const [amount, setAmount] = useState(
    bill.stillOwed.gt(0) ? bill.stillOwed.toString() : "",
  );
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [dateOpen, setDateOpen] = useState(false);
  const [from, setFrom] = useState(NOT_SAID);
  const [extra, setExtra] = useState<"fees" | "ahead" | null>(null);
  const [errors, setErrors] = useState<{ amount?: string; date?: string; extra?: string; from?: string }>({});
  const [twin, setTwin] = useState<string | null>(null);

  const typed = amountOf(amount);
  const excess = typed && typed.gt(bill.stillOwed) ? typed.minus(bill.stillOwed) : null;
  const left = typed && typed.lt(bill.stillOwed) ? bill.stillOwed.minus(typed) : null;
  const options: PickOption[] = [
    { value: NOT_SAID, label: "Not said" },
    { value: PAID_FROM_CASH, label: "Cash" },
    ...budget.instruments
      .filter((i) => i.deletedAt === null && ["bank", "debit", "wallet"].includes(i.kind))
      .map((i) => ({ value: i.id, label: instrumentLabel(i) })),
  ];
  const clear = () => {
    setTwin(null);
    setErrors({});
  };
  const day = (n: number) => dayBefore(n);

  const submit = (allowTwin = false) => {
    const paidFrom = from === NOT_SAID ? null : from;
    const bad = validateCardBillPayment(
      { instrumentId: card.id, amount, date, paidFrom },
      budget,
      new Date(),
    );
    const next = { amount: bad.amount ?? bad.card, date: bad.date, from: bad.paidFrom } as typeof errors;
    if (excess && extra === null) next.extra = `Say what the extra ${money(excess)} is`;
    if (next.amount || next.date || next.from || next.extra) return setErrors(next);
    const res = pay({
      instrumentId: card.id,
      amount,
      date,
      paidFrom,
      allowTwin,
      ...(excess && extra === "fees"
        ? { fees: { amount: excess.toString(), date: bill.closedOn ?? date } }
        : {}),
    });
    if (res.ok) return onClose();
    if (res.twinId) setTwin(res.error);
    else setErrors({ amount: res.error });
  };

  return (
    <Sheet
      title="Mark bill as paid"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary" onClick={() => submit(twin !== null)}>
          {twin !== null ? "Add anyway" : typed && typed.gt(0) ? `Mark ${money(typed)} as paid` : "Mark as paid"}
        </button>
      }
    >
      <FormField
        label="Amount paid"
        htmlFor="mp-amount"
        required
        error={errors.amount}
        hint={left ? `${money(left)} still owed after this` : undefined}
      >
        <MoneyInput
          id="mp-amount"
          value={amount}
          onChange={(v) => {
            setAmount(v);
            clear();
          }}
          describedBy="mp-amount-msg"
          invalid={!!errors.amount}
        />
      </FormField>

      {excess && (
        <div className="ffield">
          <span className="ffield__label" id="mp-extra-label">
            The extra {money(excess)} is
          </span>
          <ChipChoice<"fees" | "ahead">
            id="mp-extra"
            labelledBy="mp-extra-label"
            value={extra}
            onChange={(v) => {
              setExtra(v);
              clear();
            }}
            options={[
              { value: "fees", label: "Fees or interest" },
              { value: "ahead", label: "Paid ahead" },
            ]}
          />
          {errors.extra ? (
            <p className="ffield__error" role="alert">{errors.extra}</p>
          ) : extra ? (
            <p className="ffield__hint">
              {extra === "fees"
                ? "Added as a charge on the card, so nothing is left owed."
                : "Kept as credit and taken off the next bill."}
            </p>
          ) : null}
        </div>
      )}

      <div className="ffield">
        <span className="ffield__label" id="mp-day-label">Paid on</span>
        <ChipChoice<"today" | "yesterday" | "date">
          id="mp-day"
          labelledBy="mp-day-label"
          value={dateOpen ? "date" : date === day(0) ? "today" : date === day(1) ? "yesterday" : "date"}
          onChange={(v) => {
            clear();
            if (v === "date") setDateOpen(true);
            else {
              setDateOpen(false);
              setDate(day(v === "today" ? 0 : 1));
            }
          }}
          options={[
            { value: "today", label: "Today" },
            { value: "yesterday", label: "Yesterday" },
            { value: "date", label: "A date…" },
          ]}
        />
        {dateOpen && (
          <input
            id="mp-date"
            className="field field--mono field--date"
            type="date"
            aria-label="Paid on date"
            max={day(0)}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clear();
            }}
          />
        )}
        {errors.date && <p className="ffield__error" role="alert">{errors.date}</p>}
      </div>

      <div className="ffield">
        <span className="ffield__label" id="mp-from-label">Paid from</span>
        <PickerSelect
          id="mp-from"
          label="Paid from"
          value={from}
          options={options}
          onChange={(v) => {
            setFrom(v);
            clear();
          }}
        />
        {errors.from && <p className="ffield__error" role="alert">{errors.from}</p>}
      </div>

      {twin && (
        <p className="ffield__error" role="alert">
          {twin}. Add it again?
        </p>
      )}
    </Sheet>
  );
}
