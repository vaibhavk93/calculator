import { useMemo } from "react";
import { Row, Section } from "../../components/Section";
import { Sheet } from "../../components/Sheet";
import { useApp } from "../../components/StoreProvider";
import { dayKey } from "../../lib/budget";
import { cardPageFigures, cardTitle } from "../../lib/cardPage";
import { entriesWord } from "../../lib/format";
import { cardBillFor } from "../../lib/recurring";
import type { PayInstrument } from "../../lib/budget";
import { useMoney } from "./SpendSummary";

/**
 * Delete a card or account (F10-8f), as a short bottom sheet (Q1): what goes with it and what it still owes, then one danger button.
 * The X keeps the card. Deleting goes through the store's deleteInstrument, whose 6-second Undo brings back everything it took.
 */
export function DeleteCardSheet({
  card,
  onClose,
  onDeleted,
}: {
  card: PayInstrument;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const budget = useApp((s) => s.budget);
  const deleteInstrument = useApp((s) => s.deleteInstrument);
  const money = useMoney();
  const fig = useMemo(
    () => cardPageFigures(budget, card, dayKey(new Date())),
    [budget, card],
  );
  const credit = card.kind === "credit";
  const hasBill = credit && cardBillFor(budget, card.id) !== undefined;
  const owes = fig.owed !== null && fig.owed.gt(0) ? fig.owed : null;
  return (
    <Sheet
      title="Delete this card?"
      onClose={onClose}
      footer={
        <button
          type="button"
          className="btn btn--danger"
          onClick={() => {
            deleteInstrument(card.id);
            onDeleted();
          }}
        >
          Delete card
        </button>
      }
    >
      <p className="row__label">{cardTitle(card)}</p>
      <Section title="You will lose">
        {hasBill && (
          <Row
            label="Bill reminder"
            hint="It stops and the card leaves Card bills"
          />
        )}
        {credit && fig.limit && (
          <Row label="Credit limit" hint="The limit and the used figure go" />
        )}
        <Row
          label={entriesWord(fig.entries)}
          hint="Keep their amounts as plain entries, so Paid with totals change"
        />
      </Section>
      {owes && (
        <p className="save__sum" data-testid="delete-owes">
          It still owes {money(owes)}, which leaves Net worth.
        </p>
      )}
      <p className="row__hint">You can undo this for 6 seconds.</p>
    </Sheet>
  );
}
