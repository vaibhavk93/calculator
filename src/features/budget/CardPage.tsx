import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../../components/Icon";
import { ScreenHeader } from "../../components/ScreenHeader";
import { Row as SettingRow, Toggle } from "../settings/controls";
import { Row, Section } from "../../components/Section";
import { useApp } from "../../components/StoreProvider";
import { dotStyle } from "../../components/tint";
import { useBackHandler } from "../../components/useBackHandler";
import { D } from "../../engine";
import {
  INSTRUMENT_KINDS,
  dayKey,
  monthKey,
  networkLabel,
} from "../../lib/budget";
import { cardPageFigures, cardKeyPoints, dueWords, leadWords } from "../../lib/cardPage";
import { entriesWord, ordinalDay } from "../../lib/format";
import { cardBillFor } from "../../lib/recurring";
import { DayView } from "./DayView";
import { CardBillPage } from "./CardBillPage";
import { InstrumentForm } from "./InstrumentForm";
import { Confirm } from "./formKit";
import { SpendSummary, shortDate, useMoney } from "./SpendSummary";

/**
 * A card or account's own page (F10-8d, F10-8e): what it owes, when the bill is due, credit used, the bill reminder switch, key points,
 * its entries, Edit details and Delete. A credit card shows the money figures; a debit card, account or wallet shows only what it spent.
 * Close a card is a later step (decision D4). Everything is worked out in lib/cardPage.ts and lib/cardBill.ts.
 */
export function CardPage({ id, onBack }: { id: string; onBack: () => void }) {
  const budget = useApp((s) => s.budget);
  const reminders = useApp((s) => s.reminders);
  const setReminder = useApp((s) => s.setCardBillReminder);
  const deleteInstrument = useApp((s) => s.deleteInstrument);
  const money = useMoney();
  const card = budget.instruments.find(
    (i) => i.id === id && i.deletedAt === null,
  );
  const [view, setView] = useState<"page" | "edit" | "entries" | "bill">("page");
  const [day, setDay] = useState<string | null>(null);
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const [asking, setAsking] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  useBackHandler(view === "page", onBack);

  const today = dayKey(new Date());
  const fig = useMemo(
    () => (card ? cardPageFigures(budget, card, today) : null),
    [budget, card, today],
  );
  const pts = useMemo(
    () => (card ? cardKeyPoints(budget, card, reminders, today) : null),
    [budget, card, reminders, today],
  );
  // The card was deleted (from Edit details, or by Undo's twin): there is nothing to show, so leave.
  const gone = !card;
  useEffect(() => {
    if (gone) onBack();
  }, [gone, onBack]);
  if (!card || !fig || !pts) return null;

  const credit = card.kind === "credit";
  const kind = INSTRUMENT_KINDS.find((k) => k.id === card.kind)?.label ?? "";
  const sub = [
    kind,
    [
      card.network && card.kind !== "bank" ? networkLabel(card.network) : "",
      card.bank,
    ]
      .filter(Boolean)
      .join(" "),
  ]
    .filter(Boolean)
    .join(" · ");
  const bill = cardBillFor(budget, card.id);
  const rem =
    bill && !bill.paused
      ? reminders.find((r) => r.cardId === bill.cardId)
      : undefined;
  const reminderOn = rem !== undefined;
  const noDueDay = card.dueDay == null;
  const pts2 = [
    pts.cycle && {
      key: "cycle",
      label: "Spent this cycle",
      hint: `Cycle closes ${shortDate(pts.cycle.closesOn)}`,
      value: money(pts.cycle.spent),
    },
    pts.lastPayment && {
      key: "last",
      label: "Last payment",
      hint: `${shortDate(pts.lastPayment.date)} · ${pts.lastPayment.note === "part" ? "part paid, rest still owed" : pts.lastPayment.note === "ahead" ? "paid ahead" : "paid in full"}`,
      value: money(pts.lastPayment.amount),
    },
    pts.recurring && {
      key: "rec",
      label: "Recurring on this card",
      hint:
        pts.recurring.more > 0
          ? `${pts.recurring.title} and ${pts.recurring.more} more`
          : `${pts.recurring.title} · ${pts.recurring.repeat}${pts.recurring.nextDue ? `, next ${shortDate(dayKey(new Date(pts.recurring.nextDue)))}` : ""}`,
      value:
        pts.recurring.amount === null || pts.recurring.more > 0
          ? undefined
          : money(new D(pts.recurring.amount)),
    },
    pts.mostSpent && {
      key: "top",
      label: "Most spent on",
      hint: `${pts.mostSpent.name} this month`,
      value: money(pts.mostSpent.amount),
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    hint: string;
    value?: string;
  }[];

  if (view === "edit")
    return (
      <InstrumentForm
        id={card.id}
        onClose={() => setView("page")}
        returnFocus={() => screenRef.current}
      />
    );
  if (view === "bill")
    return (
      <CardBillPage
        id={card.id}
        onBack={() => setView("page")}
        onEdit={() => setView("edit")}
      />
    );
  if (view === "entries") {
    return (
      <>
        <SpendSummary
          month={month}
          onMonth={setMonth}
          onBack={() => setView("page")}
          onManage={() => setView("page")}
          initialTab="entries"
          initialScope={{ instrumentId: card.id }}
          entriesOnly
          onOpenDay={setDay}
        />
        {day !== null && <DayView date={day} onBack={() => setDay(null)} />}
      </>
    );
  }

  const ownedWords =
    fig.owed === null
      ? null
      : fig.owed.lt(0)
        ? `${money(fig.credit)} credit`
        : money(fig.owed);

  return (
    <div
      className="screen"
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
      ref={screenRef}
      tabIndex={-1}
    >
      <ScreenHeader title={card.name} onBack={onBack} />
      <div className="screen__body">
        <div
          className="cardpg__tile"
          style={dotStyle(budget.instruments, card.id)}
        >
          <div className="cardpg__id">
            <span className="cardblock" aria-hidden="true" />
            <span className="cardpg__name">
              <span className="row__label">
                {sub}
                {card.last4 ? (
                  <>
                    {" "}
                    <span className="cardpg__mono">••{card.last4}</span>
                  </>
                ) : null}
              </span>
            </span>
          </div>
          {ownedWords !== null && (
            <div className="cardpg__figs">
              <span className="cardpg__fig">
                <span className="row__hint">
                  {fig.owed!.lt(0) ? "Paid ahead" : "Owed"}
                </span>
                <span
                  className={
                    fig.owed!.lt(0)
                      ? "cardpg__big cardpg__big--text"
                      : "cardpg__big"
                  }
                  data-testid="card-owed"
                >
                  {ownedWords}
                </span>
              </span>
              <span className="cardpg__fig cardpg__fig--end">
                <span className="row__hint">Bill due</span>
                {fig.due ? (
                  <>
                    <span className="cardpg__mid" data-testid="card-due">
                      {shortDate(fig.due.on)}
                    </span>
                    {fig.due.overdue ? (
                      <span className="note" data-tone="error">
                        {dueWords(fig.due.days, true)}
                      </span>
                    ) : (
                      <span className="row__hint">
                        {dueWords(fig.due.days, false)}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="cardpg__mid" data-testid="card-due">
                      Nothing due
                    </span>
                    {fig.dueNote && (
                      <span className="row__hint">{fig.dueNote}</span>
                    )}
                  </>
                )}
              </span>
            </div>
          )}
          {credit && fig.limit && (
            <>
              <div className="budget__track cardpg__bar" aria-hidden="true">
                <div
                  className="budget__fill"
                  style={{ width: `${fig.limit.pct}%` }}
                />
              </div>
              <div className="cardpg__used">
                <span className="row__hint">
                  {money(fig.limit.used)} of {money(fig.limit.limit)} used
                </span>
                <span className="row__hint">
                  {fig.limit.free.lt(0)
                    ? `${money(fig.limit.free.abs())} over the limit`
                    : `${money(fig.limit.free)} free`}
                </span>
              </div>
            </>
          )}
          {credit && card.statementDay != null && (
            <p className="cardpg__line row__hint">
              Statement on the {ordinalDay(card.statementDay)}
            </p>
          )}
        </div>

        {credit && (
          <Section label="Bill reminder">
            <SettingRow
              label="Bill reminder"
              hint={
                noDueDay
                  ? "Add a due day in Edit details first"
                  : reminderOn
                    ? leadWords(rem!.leadDays)
                    : "Off"
              }
            >
              <Toggle
                label="Bill reminder"
                checked={reminderOn}
                onChange={(on) => {
                  if (noDueDay && on) return;
                  setReminder(card.id, on);
                }}
              />
            </SettingRow>
          </Section>
        )}

        {credit && (
          <Section>
            <Row
              label="Bill and payments"
              hint={
                card.statementDay == null
                  ? "Add the statement day to see each bill"
                  : "This bill, what is owed, payments"
              }
              value={<Icon name="chevron" size={18} />}
              onClick={() =>
                card.statementDay == null ? setView("edit") : setView("bill")
              }
            />
          </Section>
        )}

        {pts2.length > 0 && (
          <Section title="Key points">
            {pts2.map((p) => (
              <Row key={p.key} label={p.label} hint={p.hint} value={p.value} />
            ))}
          </Section>
        )}

        <Section>
          <Row
            label="See entries"
            hint="This card's spending"
            value={
              <>
                {fig.entries} <Icon name="chevron" size={18} />
              </>
            }
            onClick={() => setView("entries")}
          />
          <Row
            label="Edit details"
            hint={
              credit
                ? "Name, bank, limit, bill days, reminder"
                : "Name, bank, details"
            }
            value={<Icon name="chevron" size={18} />}
            onClick={() => setView("edit")}
          />
        </Section>

        {asking ? (
          <div className="cardpg__delete">
            <Confirm
              question={`Delete ${card.name}?`}
              detail={`${entriesWord(fig.entries)} on it keep how they were paid, but lose this card.${fig.owed !== null && fig.owed.gt(0) ? ` It still owes ${money(fig.owed)}, which leaves Net worth.` : ""}`}
              doText="Delete"
              onKeep={() => setAsking(false)}
              onDo={() => {
                deleteInstrument(card.id);
                onBack();
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            className="link-btn link-btn--danger expense__delete cardpg__delete"
            onClick={() => setAsking(true)}
          >
            Delete card or account
          </button>
        )}
      </div>
    </div>
  );
}
