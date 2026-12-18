import { createStore, type StoreApi } from 'zustand/vanilla'
import {
  D,
  INITIAL_INPUT,
  applyKey,
  applyKeyAt,
  evaluateExpression,
  evaluatePreview,
  appendValue,
  insertExpressionAt,
  insertNumber,
  toPlain,
  type Dec,
  type InputState,
  type Key,
} from '../engine'
import { formatDecimal, plural } from '../lib/format'
import { HEADER_COLORS, THEMES, isHeaderColor, type HeaderColor, type ThemePreference } from '../lib/theme'
import { parseNum } from '../lib/tool'
import {
  MAX_PAYMENTS,
  MAX_RECURRING,
  isPaymentCount,
  MAX_RULES,
  MAX_SUBCATEGORIES,
  cleanRuleMatch,
  categoryName,
  categoryActiveIn,
  categoryUsable,
  NO_FUTURE_PAYMENT,
  FEES_CATEGORY_NAME,
  feesCategoryId,
  owedCountsAfter,
  sanitizeOpeningOwed,
  type BudgetCategory,
  cardMove,
  cleanInstrument,
  countsAsSpend,
  expenseChanges,
  withEdits,
  type BudgetExpense,
  dayKey,
  validateAmount,
  dropInapplicable,
  instrumentFitsMode,
  instrumentLabel,
  isMonthKey,
  paymentError,
  type PresetRepeat,
  type PaymentModeId,
  type RecurringItem,
  validateCategoryMonths,
  validateExpense,
  validateLimit,
  validateNewCategoryMonths,
  type ExpenseDraft,
} from '../lib/budget'
import {
  BILL_LEAD_DAYS,
  CARD_BILL_LEAD_DAYS,
  billDayWords,
  cardBill,
  findCardBillMessage,
  findCardBillTwin,
  isCardBillLead,
  movedCardBillReminder,
  validateCardBillPayment,
} from '../lib/cardBill'
import { isNudged, isRealDay, withNudged } from '../lib/bell'
import { capHistory, isPlainNumber, isRawExpression, sanitizeSettings } from './persistence'
import { MAX_IGNORED, isIgnored, withRule, type IgnoreRule } from '../lib/smsIgnore'
import { withPayeeKind } from '../lib/payeeKey'
import { applyPlan, forgetPayee, driftTripped, logBad, noteCorrection, payeeKey, pendingItems, reclassify, recordConfirm, resuggest, suggestionConfirmed, type DrainPlan, type InboxItem } from '../lib/inbox'
import { startTab, tabOn } from '../lib/modules'
import { MAX_HOLDINGS, applyValueUpdates, cleanHoldingAmount, cleanHoldingName, validateHolding, validateHoldingAmount, validateValueDay, type Holding, type HoldingKind, type ValueUpdate } from '../lib/portfolio'
import { isHoldingKind, isLiability, withCorrectedValue, withValue, withoutValue } from '../engine/investments/portfolio'
import { dayText } from '../lib/tasks'
import type { Values } from '../lib/tool'
import { TOOLS_HOME, closeTool, handOffTool, type CardFrom, type CardReturn, type ToolsNav } from './toolTrail'
export { TOOLS_HOME, type CardFrom, type CardReturn, type ToolReturn, type ToolsNav } from './toolTrail'
import {
  MAX_CATEGORIES,
  MAX_EXPENSES,
  MAX_INSTRUMENTS,
  isPaymentMode,
  type InstrumentDraft,
  type PayInstrument,
  MAX_CARDS,
  MAX_DRAFTS,
  MAX_HISTORY,
  MAX_LOCKED,
  MAX_MEMO,
  isKept,
  MAX_PINNED,
  MAX_UNDO,
  TRASH_DAYS,
  type HistoryEntry,
  type PersistedData,
  type Reminder,
  type Repeat,
  type SavedCard,
  type TapeLine,
  type Settings,
  type Tab,
  type BudgetData,
} from './types'
import { addDaysAt, advance, advanceTaxPack, atTime, canSkip, leadFields, leadsOf, startOfDay } from '../lib/reminders'
import { autoAddDates, billForCard, cadenceFields, cardBillDue, cardBillFor, firstDue, needsPaidAmount, liveBills, reminderRhythm, rollForward, validateBill, validateDueDate, dayMonth } from '../lib/recurring'
import type { Every } from '../lib/memory'
import { isTaskDone, nextOccurrence, parseDay, shortDate, taskSummary } from '../lib/tasks'
import { lineState, listSummary, nextLineState, repeatLines, tapeTotal, withLineState } from '../lib/tape'


/** How the snackbar after an appearance change names the mode. */
const MODE_WORD: Record<ThemePreference, string> = { dark: 'dark', light: 'light', system: 'following the phone' }

export type Overlay = 'none' | 'settings' | 'history'

/**
 * Something is wrong with where the app keeps its data, and the person must be told (never silent, see components/StorageBanner):
 * `unreadable` storage threw on start, so nothing is written this session; `damaged` the saved text was not valid, the app started empty
 * and a copy was kept; `save-failed` the last write was refused (phone full). Set only by store/boot.ts. Never saved.
 */
export type StorageProblem = 'unreadable' | 'damaged' | 'save-failed' | 'newer'
export type Panel = 'none' | 'more' | 'scientific'

export interface Notice {
  id: number
  text: string
  tone: 'info' | 'error'
}

export interface Removed {
  entry: HistoryEntry
  index: number
}

export interface Snack {
  id: number
  text: string
  /** A highlighted action in the message, such as "Open folder". */
  link?: { label: string; run: () => void }
  /** When set, the snackbar offers Undo for the last removal (history rows, or a card). */
  canUndo: boolean
}

/** What the user fills in to keep something. Everything but the title can stay empty. */
export type CardDraft = Pick<SavedCard, 'title' | 'kind' | 'toolId' | 'inputs' | 'summary' | 'amount' | 'lines'> &
  Partial<Pick<SavedCard, 'note' | 'tags' | 'amountFmt'>>

export interface ReminderDraft {
  dueAt: number
  repeat: Repeat
  leadDays: number
  /** Several heads-up times in days before, biggest first (see `leadFields`). Absent: just `leadDays`. */
  leads?: number[]
  /** Repeat this many days after it is ticked off, instead of on the calendar. */
  afterDays?: number
  /** A calendar rhythm that wins over `repeat` (bills only: weekly, every 6 months, every N). */
  every?: Every
}

/** One card bill payment as the Mark paid page sends it (R1-3). */
export interface CardBillPaymentDraft {
  instrumentId: string
  amount: string
  /** YYYY-MM-DD, the day paid (D2). Not in the future. */
  date: string
  /** PAID_FROM_CASH, a bank, debit card or wallet id, or null/absent = not said. */
  paidFrom?: string | null
  note?: string
  /** The person confirmed "Add anyway" after a twin was found. */
  allowTwin?: boolean
  /**
   * More than the bill was paid and the extra is fees or interest (R4-4, "Fees or interest"): one charge on the card for `amount`,
   * dated `date` (the statement day), saved in the same step so owed lands at 0 and one Undo takes both back.
   */
  fees?: { amount: string; date: string }
  /** The bank message ids this payment settles (Review payments): marked handled in the same step, and the Undo shows them again. */
  seen?: string[]
}
/** `twinId`: the same payment looks recorded already (no notice is set; the page asks "Add anyway?"). */
export type PayCardBillResult = { ok: true; entryId: string } | { ok: false; error: string; twinId?: string }

/** Where a limit applies: every month, or one month only. */
export type LimitScope = { kind: 'always' } | { kind: 'month'; month: string }


/**
 * Where the cursor is inside `expr`, or what part of it is selected. Null means "at the end", which is
 * where typing normally goes. It names the text it belongs to, so as soon as the input changes by any
 * other route (undo, history, restore) it quietly stops applying.
 */
export interface Selection {
  expr: string
  start: number
  end: number
}

export interface AppState {
  input: InputState
  selection: Selection | null
  undoStack: InputState[]
  history: HistoryEntry[]
  cards: SavedCard[]
  reminders: Reminder[]
  memory: string | null
  settings: Settings
  budget: BudgetData
  /** Portfolio: things you own or owe. Includes ones in Trash (deletedAt set); read through the engine, which skips those. */
  portfolio: Holding[]
  /** Unsaved calculator inputs by tool id. Saved with the app, so a half-filled calculator survives a restart. */
  drafts: Record<string, Values>

  tab: Tab
  /** Where the user is inside the Tools tab. */
  nav: ToolsNav
  /** A card the Notes tab should open as soon as it shows (set after "Add to a list"). The Notes screen clears it. */
  openCard: string | null
  /** Where Back from `openCard` goes: the screen a hand-off ("Add to a list") came from. Null: back to the Notes list. */
  openCardFrom: CardFrom | null
  /** A saved calculator the Due tab should open as soon as it shows (Back from a list its "Add to a list" made). Due clears it. */
  dueCard: CardReturn | null
  /** The reminder whose "Paid" amount page Due should show (a varying bill paid from a notification or the To-do list), or null. Not stored. */
  payAsk: string | null
  /** Goes up by one each time the user taps the tab they are already on, so that tab's screens can return to their start. */
  tabTap: number
  overlay: Overlay
  panel: Panel
  /** Short-lived notice shown under the result ("Copied", or an error). */
  notice: Notice | null
  /** The expression "=" just evaluated, for the line above the result. Null when nothing was computed. */
  lastExpression: string | null
  snack: Snack | null
  /** Null when storage is fine. Not persisted. */
  storageProblem: StorageProblem | null
  /**
   * A once-at-launch line (the backup reminder), shown at the top of the app in the page flow until closed. It was a
   * snackbar, which sat on top of the "=" key (412px) and covered a fifth of the screen at 200% font. Not persisted.
   */
  launchNotice: string | null
  /** A launcher shortcut waiting for its screen to act on it (Budget opens Add expense, Notes opens a new note). Not persisted. */
  launchAction: 'add-expense' | 'new-note' | null
  /** The app lock screen covers everything (features/lock). Set at start when Settings > Lock Calc is on. Not persisted. */
  locked: boolean

  press: (key: Key) => void
  /** One on-screen key that types several (x² is "^" then "2"): one undo step, and it stops at a key that does nothing. */
  pressKeys: (keys: readonly Key[]) => void

  /**
   * Records something spent (or, with `draft.refund`, money coming back). Returns false (and says why) when the amount is not a positive number.
   * With `repeat` the entry is also the first payment of a new recurring bill: one record that owns the Due reminder and the later entries.
   * `payments` (2 to 600, with `repeat`) is how many payments the bill has IN ALL, this entry included; the bill ends after the last.
   */
  addExpense: (draft: ExpenseDraft, repeat?: PresetRepeat | Every | null, payments?: number | null) => boolean
  /** Changes an entry. Same rules as addExpense. `repeat` turns an entry that is not yet a bill into one. */
  updateExpense: (id: string, draft: ExpenseDraft, repeat?: PresetRepeat | Every | null, payments?: number | null) => boolean
  /**
   * Changes a bill's name, amount, rhythm (a named one or every N days, weeks or months) or (when running) next due date ("YYYY-MM-DD").
   * `remaining` is the payments left, the next included (null = never ends). `varies`: the amount changes each time (gap 6). `autopay`:
   * the bank pays it on the due day (gap 5). Returns false (and says why) when refused.
   */
  updateBill: (id: string, patch: { title?: string; amount?: string; repeat?: PresetRepeat | Every; date?: string; remaining?: number | null; varies?: boolean; autopay?: boolean; categoryId?: string | null; mode?: PaymentModeId | null; instrumentId?: string | null }) => boolean
  /**
   * Step 5.1: a new recurring bill made on its own (no first entry): its first payment is due on `date` ("YYYY-MM-DD", today or
   * later), then every `repeat`. `remaining` is the payments in all (null = never ends). Returns true when it was made.
   */
  addBill: (d: { title: string; amount: string; repeat: PresetRepeat | Every; date: string; remaining: number | null; categoryId: string | null; mode: PaymentModeId | null; instrumentId: string | null; varies?: boolean; autopay?: boolean }) => boolean
  /**
   * Gap 5 (review 2026-12-15): every running fixed-amount AUTOPAY bill due today or earlier gets its entry, dated the due day (once:
   * a deleted one never comes back), and its reminder moves on (counting payments left, ending the bill on its last). A bill not on
   * autopay adds nothing: it stays in "Still to come" until Mark paid. Bills whose amount varies are left to Mark paid. Quiet.
   * Returns the ids of the entries added.
   */
  addDueBills: () => string[]
  /** No reminder and no new entries until resumed. Past entries stay. */
  pauseBill: (id: string) => void
  /** Carries on from where it was paused (the next due date on or after today). */
  resumeBill: (id: string) => void
  /** Ends a bill: its reminder goes, past entries stay. The snackbar offers Undo. */
  stopBill: (id: string) => void
  /**
   * Turns the monthly reminder for a credit card's bill on or off (it needs the card's due day). Returns false (and says why) when refused.
   * `lead` (one of CARD_BILL_LEADS) is the heads-up when turning it on; default CARD_BILL_LEAD_DAYS (3 days).
   */
  setCardBillReminder: (instrumentId: string, on: boolean, lead?: number) => boolean
  /** Sets the heads-up time of a card's bill reminder (one of CARD_BILL_LEADS). False with a notice when there is no running reminder. */
  setCardBillLead: (instrumentId: string, lead: number) => boolean
  /**
   * Records one card bill payment (R1-3): one "Card bill payment" entry (not spending), the matching pending bank message
   * resolved, and the card's bill reminder moved on when the bill is covered. One state change, one Undo.
   */
  payCardBill: (d: CardBillPaymentDraft) => PayCardBillResult
  /** "Undo this payment" / "Undo last payment" on the bill page: removes the newest payment on the closed bill (and its fees charge), with Undo. */
  undoCardPayment: (instrumentId: string) => boolean
  /** A bank message about a payment that is already recorded: approve it and link that entry, adding nothing. One Undo. */
  linkInboxToEntry: (itemId: string, entryId: string) => boolean
  /** Removes an entry; the snackbar offers Undo. */
  deleteExpense: (id: string) => void
  /**
   * Board F2-12: "Added ₹1,200" with Undo, after a new entry is saved from the Add page. Undo takes the entry back off
   * (soft delete), stops the bill it started, if any, and puts the card's figures back.
   */
  announceAdded: (id: string) => void
  /** Remembers what is typed into a calculator (null forgets it). Keeps the newest MAX_DRAFTS. */
  setDraft: (toolId: string, values: Values | null) => void
  /**
   * Moves several entries to one category (null: Uncategorised) in one step, with one Undo. Card bills and transfers have no
   * category and are skipped, as are entries from months the category is not used in. Returns how many were changed.
   */
  recategorise: (ids: string[], categoryId: string | null) => number
  /** Remembers bank messages that were added or skipped, so a later scan does not offer them again. */
  markSmsSeen: (ids: string[]) => void
  /** Takes messages back off the handled list (Undo on Review payments), so a scan offers them again. */
  unmarkSmsSeen: (ids: string[]) => void
  /**
   * "Add N recognised" on Add from messages: each draft becomes its own entry and its messages are remembered as handled. No snackbar: the screen shows its own
   * 6-second Undo row and calls `undo`, which removes exactly these entries and makes their messages show up again.
   * `learn` is the payee key of a shop or service (never a person): the category chosen for it is learned, as approving from To review does,
   * and `undo` puts what was learned back.
   */
  addFromMessages: (items: { draft: ExpenseDraft; seen: string[]; learn?: string | null }[]) => { added: number; undo: () => void }
  /** Puts what the phone-side queue held into the Inbox (lib/inbox.ts planDrain). The caller must persist BEFORE it acks the queue. */
  commitDrain: (plan: DrainPlan) => void
  /**
   * Approves one Inbox item: it becomes a real entry (category and note may be changed first) and the payee's tag is learned.
   * False (and says why) when it cannot be added, so the caller can open the full sheet instead.
   */
  approveInbox: (id: string, change?: { categoryId?: string | null; note?: string }) => boolean
  /** The person added the entry for this item through the full sheet (a card bill, or a fix): it becomes approved and linked to the newest entry. */
  markInboxDone: (id: string) => void
  /** Approves every pending item whose suggestion the person confirmed enough times (and is not a person). One Undo. Returns how many. */
  approveSuggested: () => number
  /** Removes an item from the Inbox ("Not a spend" or "Reject"); the snackbar offers Undo. */
  rejectInbox: (id: string, notSpend?: boolean) => void
  /**
   * "Approve all" for one payee that has several payments waiting: each becomes its OWN entry under `categoryId` (never merged), and the payee
   * is learned ONCE (one confirmation, not one per payment). One Undo. Returns how many were added.
   */
  approveGroup: (ids: string[], categoryId: string) => number
  /** "Reject all" for one payee: every listed item leaves the Inbox. One Undo. Returns how many. */
  rejectGroup: (ids: string[]) => number
  /** Undoes an auto-added entry: removes it, makes the payee start learning again, and puts the item back to pending. */
  undoAutoAdded: (itemId: string) => void
  /** Deletes everything waiting in the Inbox (not entries already added). Returns how many. */
  clearInbox: () => number
  /** Review first or Auto-add the confident ones. Choosing Auto starts its undo/change count afresh. */
  setSmsMode: (mode: 'review' | 'auto') => void
  /** The person changes what a learned payee is tagged with. It counts once, so it is a suggestion again until confirmed twice. */
  setLearned: (key: string, categoryId: string) => boolean
  /** Forgets a learned payee; the snackbar offers Undo. */
  forgetLearned: (key: string) => void
  /**
   * "This is my own account" (`isSelf` true) or "This is someone else" (false) for a payee (`payeeKey(merchant)`). Remembered. Items waiting
   * in the Inbox for that payee are re-read: own account makes them own money (a self transfer, never auto-added); someone else turns a
   * self-transfer guess back into a spend and marks it as a person. False when the key is not a payee key. One Undo.
   * Read it back with `payeeKindFor(budget.payeeKinds, payeeKey(merchant))` ('self' | 'person' | 'merchant' | null).
   */
  markPayeeSelf: (payeeKey: string, isSelf: boolean) => boolean
  /** markPayeeSelf without its snackbar, for a page that shows its own Undo: returns what puts it back, or null when the key is not a payee key. */
  markPayeeSelfQuiet: (payeeKey: string, isSelf: boolean) => (() => void) | null
  /**
   * Ignores a card or sender from now on (lib/smsIgnore.ts) and clears what already waits in the Inbox from it. Returns how many waiting items
   * were cleared, or null (and says why) when the list is full. The snackbar offers Undo.
   */
  addIgnore: (rule: IgnoreRule) => number | null
  /**
   * addIgnore without its snackbar, for a page that shows its own Undo (Review payments): returns what puts back both the rule and the
   * waiting items it cleared, or null (and says why) when the list is full.
   */
  addIgnoreQuiet: (rule: IgnoreRule) => (() => void) | null
  /** Stops ignoring a card or sender (its key). Messages dropped while it was ignored are gone for good. */
  removeIgnore: (key: string) => void
  /** A monthly limit for one category, or null to remove it. */
  setCategoryLimit: (id: string, limit: string | null, scope?: LimitScope) => boolean
  /** One limit for everything spent in a month, or null to remove it. */
  setOverallLimit: (limit: string | null, scope?: LimitScope) => boolean
  /** Goes back to the every-month limit for one month. `target` is a category id or 'overall'. */
  clearMonthLimit: (target: string, month: string) => void
  /**
   * "Set ₹2,000" (F5-1, F5-2): sets the every-month limit of `target` ('overall' or a category id) and, when `month` has its own override
   * (including "no limit this month only"), removes that override so the new limit applies now. One state change; Undo puts back both.
   */
  applyLimitSuggestion: (target: string, amount: string, month: string) => boolean
  /** D6: the Home bill row was dismissed. Saves the shown-once flag for this card and due date. No snackbar: the in-screen toast (R2-3) offers Undo. */
  dismissBillNudge: (instrumentId: string, dueOn: string) => boolean
  /** The toast's Undo: removes that flag, so the row is back on Home if the rules still put it there. */
  restoreBillNudge: (instrumentId: string, dueOn: string) => boolean
  /** Which months a category exists in ('YYYY-MM'), or null for every month. Returns false (and says why) when refused. */
  setCategoryMonths: (id: string, months: string[] | null) => boolean
  /**
   * Adds a category, or a subcategory when `parentId` is given. Returns its id, or the id of the live one with the
   * same name (ignoring case) under the same parent. Returns null for a blank name, the cap, or a parent that is
   * missing or is itself a subcategory.
   */
  addCategory: (name: string, parentId?: string | null, months?: string[] | null) => string | null
  renameCategory: (id: string, name: string) => void
  /** Deleting a top-level category deletes its subcategories too. Entries stay, shown as Uncategorised. */
  deleteCategory: (id: string) => void
  /**
   * Makes a merchant rule (newest wins). The same text (ignoring case) already there: its category is replaced and it becomes the
   * newest, so there is never a second one. False, with a notice in plain words, when the text or the category is not usable or at the cap.
   */
  addRule: (match: string, categoryId: string) => boolean
  /** Removes a rule; the snackbar offers Undo, which puts it back in the same place. */
  deleteRule: (id: string) => void
  /** Adds a holding with its first value (a day, today at most). Returns false (and says why) when something is not right. */
  addHolding: (d: { name: string; kind: HoldingKind; amount: string; date: string }) => boolean
  /** A new dated value for a holding. A value on a day that already has one REPLACES it, with Undo. History is never edited any other way. */
  updateHoldingValue: (id: string, d: { amount: string; date: string }) => boolean
  /**
   * "Update N values": every listed holding gets a value on `date` in one save, all or nothing. Unchanged amounts are saved too, so
   * they are re-dated. Returns false (and says why) when any one is not right; then nothing changes. When it replaced a day's value,
   * the snackbar offers Undo, which puts back every holding it wrote.
   */
  updateHoldingValues: (updates: readonly ValueUpdate[], date: string) => boolean
  /** Corrects the amount of one past value (the one on `date`). Undoable. */
  correctHoldingValue: (id: string, date: string, amount: string) => boolean
  /** Removes one past value (the one on `date`). Refuses the only value: a holding keeps one. Undoable. */
  removeHoldingValue: (id: string, date: string) => boolean
  renameHolding: (id: string, name: string) => boolean
  /** Moves a holding to another kind on the same side (own to own, owe to owe), so net worth never flips sign. */
  setHoldingKind: (id: string, kind: HoldingKind) => boolean
  /** Moves a holding to Trash (it comes back with Undo, and is emptied after TRASH_DAYS). */
  deleteHolding: (id: string) => void
  /** Adds a card, account or wallet. Returns its id, or the existing one with the same name and kind. Null (with a notice) when not valid. */
  addInstrument: (draft: InstrumentDraft) => string | null
  /** Changes some fields. Entries whose mode no longer accepts it lose it. False (with a notice) when not valid. */
  updateInstrument: (id: string, patch: Partial<InstrumentDraft>) => boolean
  /** Soft delete. Entries paid with it keep their mode and lose the instrument. */
  deleteInstrument: (id: string) => void
  /** Moves the cursor or selects part of what is typed. At the very end it goes back to null. */
  setSelection: (start: number, end: number) => void
  /** Tapping the line above a finished answer: brings that expression back for editing, with the cursor there. */
  editLast: (start: number, end: number) => void
  undoInput: () => void
  memoryAdd: (sign: 1 | -1) => void
  memoryRecall: () => void
  memoryClear: () => void
  insertPlain: (plain: string) => void
  /** Puts a pasted calculation into the input. `raw` is already in the engine's form, e.g. "23*36+5". Replaces a finished result, otherwise appends. */
  insertExpression: (raw: string) => void

  reuseExpression: (id: string) => void
  reuseResult: (id: string) => void
  /** Sets or clears the name on a history row. An empty string clears it. */
  renameHistory: (id: string, memo: string) => void
  /** Locks or unlocks a row. Locked rows survive Clear all and the history cap. At the limit, says so and does nothing. */
  setHistoryLocked: (id: string, locked: boolean) => void
  /** Re-evaluates a new expression for a row. Returns a plain-words error (and changes nothing), or null when saved. */
  editHistoryExpression: (id: string, expression: string) => string | null
  deleteHistory: (id: string) => void
  clearHistory: () => void
  undoRemoval: () => void

  /** Keeps a calculation. Returns the new card's id. Over the card limit, returns null and says why. */
  saveCard: (draft: CardDraft, reminder?: ReminderDraft | null) => string | null
  /** Changes a card; a reminder draft replaces its reminder (null removes it, undefined leaves it). */
  updateCard: (id: string, patch: Partial<Omit<SavedCard, 'id'>>, reminder?: ReminderDraft | null) => void
  /**
   * Takes a number to a list: `count` equal lines of `value`. With `target.cardId` it adds to that list,
   * otherwise it starts a new one called `target.title`. A new list from a split gets checkboxes on.
   * Returns the list's id, or null when the target is gone or the card limit is reached.
   */
  addToList: (target: { cardId: string } | { title: string }, value: string, count?: number, label?: string, checklist?: boolean) => string | null
  /** Ticks or unticks one line of a list. */
  toggleLine: (cardId: string, lineId: string) => void
  /** Takes one line out of a list. Offers Undo, which puts it back where it was. */
  removeLine: (cardId: string, lineId: string) => void
  togglePin: (id: string) => void
  deleteCard: (id: string) => void
  restoreCard: (id: string) => void
  emptyTrash: () => void
  /** Removes what has been in Trash TRASH_DAYS or more (see purgeTrash). Changes nothing, and so saves nothing, when nothing is that old. */
  purgeTrash: () => void
  /**
   * `amount` (plain decimal) is what was paid this time. A bill whose amount varies needs it (gap 6: an estimate is never saved):
   * without a good amount nothing changes and it returns false, so the caller opens the amount page. True when marked paid.
   */
  markPaid: (reminderId: string, amount?: string) => boolean
  /** Opens (or, with null, closes) the amount page for a varying bill on Due. */
  askPaidAmount: (reminderId: string | null) => void
  snooze: (reminderId: string, days: number) => void
  /** Skips the coming occurrence of a repeating reminder or bill once: no payment is recorded, the repeat carries on, Undo puts it back. False when it cannot be skipped. */
  skipOccurrence: (reminderId: string) => boolean
  removeReminder: (reminderId: string) => void
  /**
   * To-do. Ticks a task done, or back to open. A repeating task moves to its next date instead of finishing.
   * Returns false when there is no such task. Ticking done offers Undo in the snackbar.
   */
  setTaskDone: (id: string, done: boolean) => boolean
  /** Moves every finished task to Trash (undoable). Returns how many. */
  clearDoneTasks: () => number
  /**
   * Adds the four advance-tax reminders (15 Jun, 15 Sep, 15 Dec, 15 Mar). One already there with the same
   * title is left alone, so adding twice never doubles them. Returns how many were added.
   */
  addAdvanceTaxPack: () => number

  updateSettings: (patch: Partial<Settings>) => void
  /**
   * Settings > Appearance: a colour theme or Dark / Light / Follow phone. Applies at once and offers Undo, which puts back
   * both choices as they were. Choosing here also means the one-time note about the old accent is no longer needed.
   */
  setAppearance: (patch: Partial<Pick<Settings, 'colorTheme' | 'theme'>>) => void
  /** Settings > Appearance > Header colour (F9-8). Applies at once; the snackbar offers Undo. Same value: nothing happens. */
  setHeaderColor: (choice: HeaderColor) => void
  setTab: (tab: Tab) => void
  /** A launcher shortcut (lib/shortcuts.ts). One whose area is hidden in Settings opens Calculate and says why. */
  runShortcut: (s: 'add-expense' | 'new-note' | 'due') => void
  /** Moves inside Tools. Opening or closing a calculator this way starts a fresh "Use in" chain. */
  setNav: (patch: Partial<Omit<ToolsNav, 'from'>>) => void
  /** "Use in another tool": opens `target`; Back on it returns to the calculator open now, `scroll` px down. */
  handOffTool: (target: string, scroll: number) => void
  /** Back on the open calculator: to the one a "Use in" came from, else to the list (`toolTrail.ts`). */
  closeTool: () => void
  /** Goes to the Notes tab with this card open. `from` is where its Back returns (a hand-off); without it, the Notes list. */
  showCard: (id: string | null, from?: CardFrom) => void
  /** Goes to the Due tab with this saved calculator open as it was typed; null clears it. */
  showDueCard: (r: CardReturn | null) => void
  /** Ticks a list on or off as a checklist. */
  setChecklist: (cardId: string, on: boolean) => void
  setOverlay: (overlay: Overlay) => void
  setPanel: (panel: Panel) => void
  showNotice: (text: string, tone?: Notice['tone']) => void
  clearNotice: (id: number) => void
  dismissSnack: (id: number) => void
  /** A short message with one tappable link, for outcomes the user may want to follow up ("Backup saved. Open folder"). */
  showLinkSnack: (text: string, link: { label: string; run: () => void }) => void
  /** A plain short message at the bottom of any screen (the calculator's own notice line is only on Calculate). */
  toast: (text: string) => void
  restore: (data: PersistedData) => void
  snapshot: () => PersistedData
}

export interface StoreDeps {
  now: () => number
  newId: () => string
}

export const defaultDeps: StoreDeps = {
  now: () => Date.now(),
  newId: () =>
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
}

const sameInput = (a: InputState, b: InputState) => a.expr === b.expr && a.fresh === b.fresh

export type AppStore = StoreApi<AppState>

const DAY = 86_400_000

type Trashable = Pick<PersistedData, 'cards' | 'reminders' | 'budget' | 'portfolio'>

/**
 * Empties Trash: notes, budget entries and holdings deleted TRASH_DAYS or more ago are gone for good, and a purged card's
 * reminders go with it. Returns null when nothing is old enough, so callers can tell "nothing changed" without comparing.
 * Runs at start and whenever the app comes back to the front (a phone can keep it open for days).
 */
export function purgeTrash(d: Trashable, now: number): Trashable | null {
  const fresh = (x: { deletedAt: number | null }) => x.deletedAt === null || now - x.deletedAt < TRASH_DAYS * DAY
  const cards = d.cards.filter(fresh)
  const ids = new Set(cards.map((c) => c.id))
  const reminders = d.reminders.filter((r) => ids.has(r.cardId))
  const expenses = d.budget.expenses.filter(fresh)
  const portfolio = d.portfolio?.filter(fresh)
  const same = cards.length === d.cards.length && reminders.length === d.reminders.length && expenses.length === d.budget.expenses.length && portfolio?.length === d.portfolio?.length
  if (same) return null
  return { cards, reminders, budget: expenses.length === d.budget.expenses.length ? d.budget : { ...d.budget, expenses }, ...(portfolio ? { portfolio } : {}) }
}

export function createAppStore(initial: PersistedData, deps: StoreDeps = defaultDeps): AppStore {
  let counter = 0
  const nextId = () => ++counter
  // Trash is emptied after TRASH_DAYS; a card's reminders go with it. bootStore saves the result (see purgeTrash).
  const start: PersistedData = { ...initial, ...(purgeTrash(initial, deps.now()) ?? {}) }
  /**
   * The ONE thing the snackbar's Undo can reverse (a delete, a task tick, a bill payment). Every removal replaces it, and it
   * is only valid while its own snackbar is showing, so Undo can never bring back an older, different item (B-05).
   */
  let taskUndo: { snackId: number; run: () => void } | null = null

  return createStore<AppState>()((set, get) => {
    /** Said when a pasted or reused value is added with a "+" so it does not run into the number on screen. */
    const JOINED = (): AppState['notice'] => ({ id: nextId(), text: 'Added with a + in between', tone: 'info' })
    /** Records the current input so it can be undone, if the next state actually differs. */
    const withUndo = (next: InputState): Pick<AppState, 'input' | 'undoStack'> => {
      const { input, undoStack } = get()
      if (sameInput(input, next)) return { input, undoStack }
      return { input: next, undoStack: [...undoStack, input].slice(-MAX_UNDO) }
    }

    /** One reminder per card: setting replaces, null removes. */
    const setReminder = (card: SavedCard, draft: ReminderDraft | null) => {
      const others = get().reminders.filter((r) => r.cardId !== card.id)
      if (draft === null) return set({ reminders: others })
      const existing = get().reminders.find((r) => r.cardId === card.id)
      const next: Reminder = {
        id: existing?.id ?? deps.newId(),
        cardId: card.id,
        dueAt: draft.dueAt,
        repeat: draft.repeat,
        anchorDay: new Date(draft.dueAt).getDate(),
        leadDays: draft.leadDays,
        ...(draft.leads && draft.leads.length > 1 ? { leads: draft.leads } : {}),
        ...(draft.afterDays ? { afterDays: draft.afterDays } : {}),
        // A form that knows nothing of `every` (the task form) keeps it while the repeat is unchanged; a bill's re-arm always says.
        ...(draft.every ? { every: draft.every } : !('every' in draft) && !draft.afterDays && existing?.every && existing.repeat === draft.repeat ? { every: existing.every } : {}),
        done: false,
        history: existing?.history ?? [],
      }
      set({ reminders: [...others, next] })
    }

    const fail = (text: string) => {
      set({ notice: { id: nextId(), text, tone: 'error' } })
      return false
    }

    /** The final guard before an entry is saved: the same checks the sheet shows (validateExpense). Returns the clean entry, or the first problem in words. */
    const checkedExpense = (d: ExpenseDraft, keepCategoryId: string | null = null) => {
      const { budget } = get()
      const settlement = d.settlement === 'cardBill' || d.settlement === 'transfer' ? d.settlement : undefined
      // A bill payment or own-account transfer is not spending: no category, no payment mode, and only a card bill keeps a card.
      // Money that came in is the third kind of not-spending: it has no category, mode or card either. A settlement or a refund wins over it.
      const income = !settlement && d.refund !== true && d.income === true
      const mode = settlement || income ? null : isPaymentMode(d.mode) ? d.mode : null
      const instrumentId = settlement === 'transfer' || income ? null : (d.instrumentId ?? null)
      // A category that no longer exists falls back to Uncategorised here; the sheet already told the person.
      const categoryId = !settlement && !income && d.categoryId !== null && categoryUsable(budget, d.categoryId) ? d.categoryId : null
      const bad = validateExpense({ amount: d.amount, date: d.date, categoryId, mode, instrumentId, settlement, income }, budget, new Date(), keepCategoryId)
      // A card bill payment is never dated ahead (A8, the rule validateExpense shows on the sheet), judged here on the store's clock:
      // the one payCardBill and the bill maths use, so every route agrees on what "today" is.
      const dateProblem = bad.date === NO_FUTURE_PAYMENT ? undefined : bad.date
      const ahead = settlement === 'cardBill' && !dateProblem && d.date > dayKey(new Date(deps.now())) ? NO_FUTURE_PAYMENT : undefined
      const first = bad.amount ?? dateProblem ?? ahead ?? bad.category ?? bad.paidWith
      if (first) return first
      // A refund is spending turned round, so it only exists for ordinary spending.
      const refund = !settlement && d.refund === true
      return { amount: toPlain(parseNum(d.amount)!), categoryId, mode, instrumentId, date: d.date, note: d.note.trim().slice(0, 200), settlement, refund, income }
    }

    /** Undo for a past-value change: puts `old` back only while the holding is live and still holds exactly what that change wrote. */
    const restoreValues = (id: string, wrote: Holding['values'], old: Holding['values']) => {
      const cur = get().portfolio
      if (!cur.some((x) => x.id === id && x.deletedAt === null && x.values === wrote)) return
      set({ portfolio: cur.map((x) => (x.id === id ? { ...x, values: old } : x)) })
    }

    /** A snackbar whose Undo runs `run`. Only valid while that snackbar is showing. */
    const undoable = (text: string, run: () => void) => {
      const snackId = nextId()
      taskUndo = { snackId, run }
      set({ snack: { id: snackId, text, canUndo: true } })
    }
    /** `patch` and a snackbar whose Undo runs `run`, in ONE state change (one save). */
    const setUndoable = (patch: Partial<AppState>, text: string, run: () => void) => {
      const snackId = nextId()
      taskUndo = { snackId, run }
      set({ ...patch, snack: { id: snackId, text, canUndo: true } })
    }

    /** Ignores a card or sender and clears what waits from it. Returns how many were cleared and what puts both back, or null when the list is full. */
    const applyIgnore = (rule: IgnoreRule): { cleared: number; restore: () => void } | null => {
      const { settings, budget } = get()
      const list = withRule(settings.smsIgnored, rule)
      if (!list) return (fail(`You can ignore up to ${MAX_IGNORED} cards and senders. Stop ignoring one first.`), null)
      const hit = (i: InboxItem) => i.status === 'pending' && isIgnored([rule], i)
      const gone = (budget.inbox ?? []).filter(hit)
      const cleared = new Set(gone.map((i) => i.id))
      set({ settings: { ...settings, smsIgnored: list }, budget: { ...budget, inbox: (budget.inbox ?? []).filter((i) => !cleared.has(i.id)) } })
      let undone = false
      const restore = () => {
        if (undone) return
        undone = true
        const s = get()
        const back = gone.filter((g) => !(s.budget.inbox ?? []).some((i) => i.id === g.id))
        set({ settings: { ...s.settings, smsIgnored: s.settings.smsIgnored.filter((r) => r.key !== rule.key) }, budget: { ...s.budget, inbox: [...back, ...(s.budget.inbox ?? [])].slice(0, 300) } })
      }
      return { cleared: cleared.size, restore }
    }
    /** Learns a payee as your own account (or someone else) and re-reads the Inbox. Returns what puts both back, or null for a bad key. */
    const applyPayeeKind = (key: string, isSelf: boolean): (() => void) | null => {
      const before = get().budget
      if (payeeKey(key) !== key) return null
      set({ budget: reclassify({ ...before, payeeKinds: withPayeeKind(before.payeeKinds, key, isSelf ? 'self' : 'person', deps.now()) }) })
      return () => {
        const { payeeKinds: _k, inbox: _i, ...rest } = get().budget
        set({ budget: { ...rest, ...(before.payeeKinds ? { payeeKinds: before.payeeKinds } : {}), ...(before.inbox ? { inbox: before.inbox } : {}) } })
      }
    }

    /** Auto-add switches itself off when 2 or more of the last 10 entries it added were undone or changed (docs/SMS-INBOX-PLAN.md). Says why. */
    const tripIfDrifting = (): string => {
      const { budget, settings } = get()
      if (settings.smsMode !== 'auto' || !driftTripped(budget.autoLog)) return ''
      set({ settings: { ...settings, smsMode: 'review', smsAutoPausedAt: deps.now() } })
      return 'Auto-add is off now: 2 of the last 10 payments it added were undone or changed. New payments will wait for your review.'
    }

    const patchBill = (id: string, change: (i: RecurringItem) => RecurringItem) => {
      const { budget } = get()
      set({ budget: { ...budget, recurring: (budget.recurring ?? []).map((i) => (i.id === id ? change(i) : i)) } })
    }

    /**
     * Puts a bill's task card and reminder in place for `dueAt`, restoring or making the card as needed.
     * `anchorDay` is the day of the month it keeps aiming for (a bill on the 31st stays on the 31st). Returns the card's id, or null.
     * The heads-up time is `lead` when given, else the one the person had (on the reminder it replaces, or kept while paused; 1 day for a
     * bill paused by an older build), else the default: 3 days for a new card bill (B1), 1 day for a recurring bill (gap 9).
     * Re-arming never resets a person's choice.
     */
    const armBill = (item: RecurringItem, dueAt: number, anchorDay: number, lead?: number): string | null => {
      const old = item.cardId ? get().reminders.find((r) => r.cardId === item.cardId) : undefined
      const leads =
        lead !== undefined ? { leadDays: lead }
        : old ? leadFields(leadsOf(old))
        : item.pausedLeads && item.pausedLeads.length > 0 ? leadFields(item.pausedLeads)
        // Paused by an older build, which kept no lead: every older build armed bills at 1 day, so it comes back at 1 (B1).
        : item.paused ? { leadDays: BILL_LEAD_DAYS }
        : { leadDays: item.kind === 'cardBill' ? CARD_BILL_LEAD_DAYS : BILL_LEAD_DAYS }
      const rhythm = reminderRhythm(item)
      const rem: ReminderDraft = { dueAt, every: undefined, ...rhythm, ...leads }
      const summary = taskSummary(dueAt, rhythm.repeat, null, rhythm.every)
      const existing = item.cardId ? get().cards.find((c) => c.id === item.cardId) : undefined
      let cardId: string | null
      if (existing) {
        get().restoreCard(existing.id)
        get().updateCard(existing.id, { title: item.title, amount: item.amount, summary }, rem)
        cardId = existing.id
      } else {
        cardId = get().saveCard({ title: item.title, kind: 'task', toolId: null, inputs: null, summary, amount: item.amount, lines: [], note: '', tags: [] }, rem)
      }
      if (cardId) set({ reminders: get().reminders.map((r) => (r.cardId === cardId ? { ...r, anchorDay } : r)) })
      return cardId
    }

    /**
     * Ends a bill: it is marked stopped, and its helper card (nothing else is on it) and reminder go. Past entries stay.
     * Says nothing itself: returns the function that puts all of it back, so each caller wraps it in the ONE Undo it offers
     * (stopping a bill, or paying its last instalment, which must also take the payment back).
     */
    const endBill = (item: RecurringItem): (() => void) => {
      const { cards, reminders } = get()
      const card = cards.find((c) => c.id === item.cardId)
      const rem = reminders.find((r) => r.cardId === item.cardId)
      patchBill(item.id, (i) => ({ ...i, deletedAt: deps.now() }))
      set({ cards: cards.filter((c) => c.id !== item.cardId), reminders: reminders.filter((r) => r.cardId !== item.cardId) })
      return () => {
        patchBill(item.id, (i) => ({ ...i, deletedAt: null }))
        set({ cards: card ? [card, ...get().cards.filter((c) => c.id !== card.id)] : get().cards, reminders: rem ? [...get().reminders.filter((r) => r.cardId !== item.cardId), rem] : get().reminders })
      }
    }

    /** Makes the record together with its Due card and reminder. Returns the record's id, or null (and says why). */
    const makeBill = (d: Omit<RecurringItem, 'id' | 'cardId' | 'deletedAt'> & { dueAt: number; anchorDay: number; lead?: number }): string | null => {
      if (liveBills(get().budget).length >= MAX_RECURRING) return (fail(`You can keep up to ${MAX_RECURRING} bills.`), null)
      const { dueAt, anchorDay, lead, ...fields } = d
      const id = deps.newId()
      const item: RecurringItem = { id, ...fields, ...(fields.kind === 'bill' ? { addedThrough: fields.addedThrough ?? dayKey(new Date(deps.now())) } : {}), cardId: null, deletedAt: null }
      const cardId = armBill(item, dueAt, anchorDay, lead)
      if (cardId === null) return null
      const { budget } = get()
      set({ budget: { ...budget, recurring: [{ ...item, cardId }, ...(budget.recurring ?? [])] } })
      return id
    }

    /**
     * A bill's Due reminder was paid: adds the entry for that period (once). A bill not on autopay is dated the day it is paid
     * (gap 5, review 2026-12-15); an autopay bill the due day, or today if it is not due yet. Returns the new entry's id, or null
     * when nothing was added (not a bill, paused, a varying bill with no amount given, or already recorded).
     */
    const settleBill = (r: Reminder, paid?: string): string | null => {
      const { budget } = get()
      const item = billForCard(budget, r.cardId)
      if (!item || item.kind !== 'bill' || item.paused || !item.amount || budget.expenses.length >= MAX_EXPENSES) return null
      if (r.done) return null
      const due = dayKey(new Date(r.dueAt))
      const today = dayKey(new Date(deps.now()))
      if (item.autopay) return addBillEntry(item, due > today ? today : due, paid)
      // Not on autopay: an entry the old automatic run added on this period's due day counts as its payment (entries already
      // added stay), so nothing is added and the reminder still moves on. Unless this reminder already recorded a payment that
      // day: then that entry is one Mark paid just added for an earlier overdue period.
      const paidThatDay = r.history.some((h) => dayKey(new Date(h.paidAt)) === due)
      if (due <= today && !paidThatDay && budget.expenses.some((e) => e.deletedAt === null && e.recurringId === item.id && e.date === due)) return null
      // Dated the day paid. Several overdue periods paid on one day each get their entry: the reminder moving on after each tap
      // is the double-tap guard, not the one-entry-per-day rule.
      return addBillEntry(item, today, paid, true)
    }

    /** Gap 6: a bill whose amount varies is paid only with an amount: an estimate is never saved as an entry. */
    const needsAmount = (r: Reminder, paid?: string): boolean => needsPaidAmount(get(), r.id) && (paid === undefined || !!validateAmount(paid))

    /**
     * One entry for a bill on `date` ("YYYY-MM-DD"), unless it already has one that day (`allowSameDay` lifts that, for Mark paid
     * on a bill not on autopay, which several overdue periods can share). The amount is `paid` when it is a good
     * amount, else the bill's amount; a bill whose amount varies needs `paid` (gap 6: an estimate is never saved). Returns the
     * entry's id, or null.
     */
    const addBillEntry = (item: RecurringItem, date: string, paid?: string, allowSameDay = false): string | null => {
      const { budget } = get()
      if (budget.expenses.length >= MAX_EXPENSES) return null
      if (!allowSameDay && budget.expenses.some((e) => e.deletedAt === null && e.recurringId === item.id && e.date === date)) return null
      const given = paid !== undefined && !validateAmount(paid) ? toPlain(parseNum(paid)!) : null
      const amount = given ?? (item.varies ? null : item.amount)
      if (!amount) return null
      const id = deps.newId()
      const fits = paymentError(budget, item.mode, item.instrumentId) === null
      const entry = { id, date, amount, categoryId: item.categoryId !== null && categoryUsable(budget, item.categoryId) ? item.categoryId : null, mode: item.mode, instrumentId: fits ? item.instrumentId : null, note: item.title, deletedAt: null, recurringId: item.id }
      set({ budget: { ...budget, expenses: [entry, ...budget.expenses] } })
      // A bill paid by credit card is a charge on it, and can change that card's bill.
      syncCardsMoved(budget, [entry])
      return id
    }

    /** Puts removed history rows back at their old positions (ascending, so the indexes line up again). */
    const restoreHistory = (removed: { entry: HistoryEntry; index: number }[]) => {
      const restored = [...get().history]
      for (const { entry, index } of [...removed].sort((a, b) => a.index - b.index)) restored.splice(Math.min(index, restored.length), 0, entry)
      set({ history: capHistory(restored, MAX_HISTORY) })
    }

    /** The entry without `paidFrom` when it names `accountId`. */
    const dropPaidFrom = (x: BudgetExpense, accountId: string): BudgetExpense => {
      if (x.paidFrom !== accountId) return x
      const { paidFrom: _p, ...rest } = x
      return rest
    }

    /** Takes back an entry the app just added (an Undo), and re-checks the card bill it moved. */
    const dropExpense = (id: string) => {
      const before = get().budget
      set({ budget: { ...before, expenses: before.expenses.filter((e) => e.id !== id) } })
      syncCardsMoved(before, [before.expenses.find((e) => e.id === id)])
    }

    /** After a card is edited: keeps its bill reminder's name and day in step, or ends it when the due day is gone. */
    const syncCardBill = (instrumentId: string) => {
      const { budget, settings, reminders } = get()
      const item = cardBillFor(budget, instrumentId)
      if (!item) return
      const card = budget.instruments.find((i) => i.id === instrumentId && i.deletedAt === null)
      if (!card || card.dueDay == null) return get().stopBill(item.id)
      const title = `${instrumentLabel(card)} bill`
      patchBill(item.id, (i) => ({ ...i, title }))
      if (item.cardId) get().updateCard(item.cardId, { title })
      const rem = reminders.find((r) => r.cardId === item.cardId)
      // Only a changed due day moves the date: editing something else on the card must not undo a snooze.
      if (!item.paused && (!rem || rem.anchorDay !== card.dueDay)) armBill({ ...item, title }, cardBillDue(card.dueDay, deps.now(), settings.reminderTime), card.dueDay)
    }

    /** "₹5,000" or "₹5,000.50", grouped the way the person chose. */
    const rupees = (v: Dec) => `₹${formatDecimal(v, { system: get().settings.numberSystem, decimals: v.isInteger() ? 0 : 2 })}`

    /**
     * Where a card's bill reminder goes after one change to the card's entries (design section 4.5), worked out on `budget` (after the
     * change) against `before` (just before it), without saving. Null when nothing moves: no running reminder, no due day, a snooze
     * inside the current period, or already in place. `amount` is the payment the change recorded or edited: only then does a forward
     * move add a history line. The helper card's summary follows the new date; the reminder keeps its clock time and lead.
     */
    const cardBillReminderPatch = (before: BudgetData, budget: BudgetData, instrumentId: string, amount: string | null) => {
      const { reminders, cards } = get()
      const item = cardBillFor(budget, instrumentId)
      if (!item || item.paused || !item.cardId) return null
      const oldRem = reminders.find((r) => r.cardId === item.cardId && !r.done)
      if (!oldRem) return null
      const now = deps.now()
      const today = dayKey(new Date(now))
      const b = cardBill(budget, instrumentId, today)
      if (!b) return null
      const remDay = dayKey(new Date(oldRem.dueAt))
      const day = movedCardBillReminder(cardBill(before, instrumentId, today), b, remDay, today)
      if (day === null) return null
      const clock = new Date(oldRem.dueAt)
      const dueAt = new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), clock.getHours(), clock.getMinutes()).getTime()
      const newRem: Reminder = { ...oldRem, dueAt, ...(day > remDay && amount !== null ? { history: [...oldRem.history, { paidAt: now, amount }].slice(-200) } : {}) }
      const oldCard = cards.find((c) => c.id === item.cardId)
      const newCard = oldCard ? { ...oldCard, summary: taskSummary(dueAt, 'monthly'), updatedAt: now } : undefined
      return {
        oldRem, newRem, oldCard, newCard,
        reminders: reminders.map((r) => (r === oldRem ? newRem : r)),
        cards: newCard ? cards.map((c) => (c === oldCard ? newCard : c)) : cards,
      }
    }

    /** Applies section 4.5 for one card after its entries changed from `before` to the current budget. */
    const syncCardBillReminder = (instrumentId: string, before: BudgetData, amount: string | null = null) => {
      const p = cardBillReminderPatch(before, get().budget, instrumentId, amount)
      if (p) set({ reminders: p.reminders, cards: p.cards })
    }

    /**
     * After entries were added, edited, removed or put back (app-level: every route, one rule): each card whose balance one of
     * `entries` moves (a charge, a refund or a bill payment, as the entry was before or after the change) has its bill reminder
     * re-checked against `before`. A charge or refund changes the closed bill as much as a payment does. `payment` names the bill
     * payment the change recorded, the only kind of change that writes a history line.
     */
    const syncCardsMoved = (before: BudgetData, entries: readonly (BudgetExpense | null | undefined)[], payment?: { instrumentId: string | null; amount: string }) => {
      const ids = new Set<string>()
      for (const e of entries) if (e?.instrumentId && cardMove(e, e.instrumentId) !== null) ids.add(e.instrumentId)
      for (const id of ids) syncCardBillReminder(id, before, payment && payment.instrumentId === id ? payment.amount : null)
    }

    /** "Number of payments" typed on an entry that starts a bill: this entry is the first, so the bill has one fewer left. undefined = none given; false = not 2 to 600 (a bill of 1 payment is just an entry). */
    const leftAfterFirst = (payments: number | null | undefined): number | undefined | false => (payments == null ? undefined : isPaymentCount(payments) && payments >= 2 ? payments - 1 : false)
    const BAD_PAYMENTS = `Number of payments must be a whole number from 2 to ${MAX_PAYMENTS}`

    /** Starts a recurring bill from an entry that was just checked: this entry is its first payment. Returns the record's id, or null (and says why). */
    const startBill = (e: { amount: string; categoryId: string | null; mode: PaymentModeId | null; instrumentId: string | null; date: string; note: string }, cadence: PresetRepeat | Every, remaining?: number): string | null => {
      const { budget, settings } = get()
      const rhythm = cadenceFields(cadence)
      const { dueAt, anchorDay } = firstDue(e.date, rhythm, deps.now(), settings.reminderTime)
      const title = (e.note || (e.categoryId ? categoryName(budget, e.categoryId) : 'Recurring bill')).slice(0, 120)
      return makeBill({ kind: 'bill', title, amount: e.amount, ...rhythm, categoryId: e.categoryId, mode: e.mode, instrumentId: e.instrumentId, ...(remaining !== undefined ? { remaining } : {}), dueAt, anchorDay })
    }

    /** A limit as a clean string, null for "none", or undefined (and a notice) when it is not acceptable. */
    const cleanLimit = (limit: string | null): string | null | undefined => {
      if (limit === null || limit.trim() === '') return null
      const bad = validateLimit(limit)
      if (bad) return void fail(bad)
      return toPlain(parseNum(limit)!)
    }

    /** Applies a limit to the every-month field or to one month's override. Returns the new pair, or null when refused. */
    const placeLimit = (
      limit: string | null,
      scope: LimitScope,
      standing: string | null,
      byMonth: Record<string, string | null> | undefined,
    ): { limit: string | null; byMonth: Record<string, string | null> | undefined } | null => {
      const v = cleanLimit(limit)
      if (v === undefined) return null
      if (scope.kind === 'always') return { limit: v, byMonth }
      if (!isMonthKey(scope.month)) return (fail('Pick a real month'), null)
      return { limit: standing, byMonth: { ...byMonth, [scope.month]: v } }
    }

    const currentValue = () => {
      const { input, settings } = get()
      const r = evaluatePreview(input.expr, { angle: settings.angle })
      return r.ok ? r.value : null
    }

    return {
      input: initial.input,
      selection: null,
      undoStack: [],
      history: initial.history,
      cards: start.cards,
      reminders: start.reminders,
      memory: initial.memory,
      settings: initial.settings,
      drafts: initial.drafts ?? {},
      // Entries deleted TRASH_DAYS ago are gone for good, so deleting can free room under the 20,000 cap (B-27). Holdings likewise.
      budget: start.budget,
      portfolio: start.portfolio ?? [],

      // A chosen startup calculator opens the Tools tab with that calculator already showing.
      tab: initial.settings.startupTool ? 'tools' : startTab(initial.settings),
      nav: initial.settings.startupTool ? { ...TOOLS_HOME, tool: initial.settings.startupTool } : TOOLS_HOME,
      tabTap: 0,
      openCard: null,
      openCardFrom: null,
      dueCard: null,
      payAsk: null,
      overlay: 'none',
      panel: 'none',
      notice: null,
      lastExpression: null,
      snack: null,
      storageProblem: null,
      launchNotice: null,
      locked: initial.settings.appLock,
      launchAction: null,

      press: (key) => {
        const { input, settings, history, selection } = get()
        const sel = selection && !input.fresh && selection.expr === input.expr ? selection : null
        const res = sel ? applyKeyAt(input, key, { angle: settings.angle }, sel.start, sel.end) : applyKey(input, key, { angle: settings.angle })

        const patch: Partial<AppState> = withUndo(res.state)
        // Typing mid-expression keeps the cursor there; reaching the end hands it back to "the end".
        const caret: number | null = sel && 'caret' in res && typeof res.caret === 'number' ? res.caret : null
        patch.selection = caret !== null && caret < res.state.expr.length ? { expr: res.state.expr, start: caret, end: caret } : null
        patch.notice = res.error ? { id: nextId(), text: res.error, tone: 'error' } : null
        // An ignored key (state unchanged) must not wipe the "expression =" line.
        if (res.commit) patch.lastExpression = res.commit.expression
        else if (!sameInput(input, res.state)) patch.lastExpression = null

        if (res.commit && settings.keepHistory) {
          const entry: HistoryEntry = {
            id: deps.newId(),
            expression: res.commit.expression,
            result: res.commit.result,
            at: deps.now(),
          }
          patch.history = capHistory([entry, ...history], MAX_HISTORY)
        }
        set(patch)
      },

      pressKeys: (keys) => {
        const { input, undoStack } = get()
        for (const key of keys) {
          const before = get().input
          get().press(key)
          // x² on an empty line: "^" does nothing, so "2" must not be typed on its own.
          if (sameInput(before, get().input)) break
        }
        if (!sameInput(input, get().input)) set({ undoStack: [...undoStack, input].slice(-MAX_UNDO) })
      },

      setSelection: (start, end) => {
        const { input } = get()
        const len = input.expr.length
        const a = Math.max(0, Math.min(start, end, len))
        const b = Math.min(Math.max(start, end), len)
        const next = input.fresh || (a === len && b === len) ? null : { expr: input.expr, start: a, end: b }
        const cur = get().selection
        if (cur === next || (cur && next && cur.expr === next.expr && cur.start === next.start && cur.end === next.end)) return
        set({ selection: next })
      },

      editLast: (start, end) => {
        const { input, lastExpression } = get()
        if (!input.fresh || !lastExpression) return
        const len = lastExpression.length
        const a = Math.max(0, Math.min(start, end, len))
        const b = Math.min(Math.max(start, end), len)
        set({
          ...withUndo({ expr: lastExpression, fresh: false }),
          lastExpression: null,
          selection: a === len && b === len ? null : { expr: lastExpression, start: a, end: b },
        })
      },

      undoInput: () => {
        const { undoStack } = get()
        const prev = undoStack[undoStack.length - 1]
        if (!prev) return
        set({ input: prev, undoStack: undoStack.slice(0, -1), notice: null, selection: null })
      },

      memoryAdd: (sign) => {
        const v = currentValue()
        if (!v) return set({ notice: { id: nextId(), text: 'Nothing to add to memory', tone: 'info' } })
        const base = new D(get().memory ?? 0)
        set({ memory: toPlain(sign === 1 ? base.plus(v) : base.minus(v)), notice: { id: nextId(), text: 'Memory updated', tone: 'info' } })
      },

      memoryRecall: () => {
        const { memory, input } = get()
        if (memory === null) return set({ notice: { id: nextId(), text: 'Memory is empty', tone: 'info' } })
        set(withUndo(insertNumber(input, memory)))
      },

      memoryClear: () => set({ memory: null, notice: { id: nextId(), text: 'Memory cleared', tone: 'info' } }),

      insertPlain: (plain) => set(withUndo(insertNumber(get().input, plain))),

      insertExpression: (raw) => {
        const { input, selection } = get()
        const sel = selection && !input.fresh && selection.expr === input.expr ? selection : null
        // Pasted into the middle of an expression, it goes where the cursor is.
        if (sel) {
          const expr = (input.expr.slice(0, sel.start) + raw + input.expr.slice(sel.end)).slice(0, 500)
          const caret = Math.min(sel.start + raw.length, expr.length)
          return set({ ...withUndo({ expr, fresh: false }), notice: null, selection: caret < expr.length ? { expr, start: caret, end: caret } : null })
        }
        const base = input.fresh ? '' : input.expr
        const next = appendValue(base, raw)
        set({ ...withUndo({ expr: next.expr.slice(0, 500), fresh: false }), notice: next.joined ? JOINED() : null })
      },

      reuseExpression: (id) => {
        const entry = get().history.find((h) => h.id === id)
        if (!entry) return
        // Adds to what is being typed instead of replacing it: picking "9*9" while
        // "1+2+3+" is on screen gives "1+2+3+(9*9)". Only an empty or just-finished
        // input is replaced outright.
        const { input } = get()
        const joined = !input.fresh && input.expr !== '' && appendValue(input.expr, '(').joined
        set({ ...withUndo(insertExpressionAt(input, entry.expression)), overlay: 'none', panel: 'none', notice: joined ? JOINED() : null })
      },

      reuseResult: (id) => {
        const entry = get().history.find((h) => h.id === id)
        if (!entry) return
        set({ ...withUndo(insertNumber(get().input, entry.result)), overlay: 'none' })
      },

      renameHistory: (id, memo) => {
        const trimmed = memo.trim().slice(0, MAX_MEMO)
        set({
          history: get().history.map((h) => (h.id === id ? { ...h, memo: trimmed || undefined } : h)),
        })
      },

      setHistoryLocked: (id, locked) => {
        const { history } = get()
        if (locked && history.filter((h) => h.locked).length >= MAX_LOCKED) {
          return set({ notice: { id: nextId(), text: 'Unlock one to lock another.', tone: 'info' } })
        }
        set({ history: history.map((h) => (h.id === id ? (locked ? { ...h, locked: true } : { ...h, locked: undefined }) : h)) })
      },

      editHistoryExpression: (id, expression) => {
        const expr = expression.trim()
        if (expr === '') return 'Type an expression'
        if (!isRawExpression(expr)) return 'Check the expression'
        const r = evaluateExpression(expr, { angle: get().settings.angle })
        if (!r.ok) return r.message
        const result = toPlain(r.value)
        if (!isPlainNumber(result)) return 'Check the expression'
        set({ history: get().history.map((h) => (h.id === id ? { ...h, expression: expr, result } : h)) })
        return null
      },

      deleteHistory: (id) => {
        const { history } = get()
        const index = history.findIndex((h) => h.id === id)
        const entry = history[index]
        if (index === -1 || !entry) return
        if (entry.locked) return set({ notice: { id: nextId(), text: 'Unlock it first to delete it.', tone: 'info' } })
        set({ history: history.filter((h) => h.id !== id) })
        undoable('Removed from history', () => restoreHistory([{ entry, index }]))
      },

      clearHistory: () => {
        const { history } = get()
        // Named and locked rows are kept: clearing is for the clutter, not for what you bothered to keep.
        const toRemove = history.map((entry, index) => ({ entry, index })).filter((r) => !isKept(r.entry))
        if (toRemove.length === 0) return
        set({ history: history.filter(isKept) })
        undoable(`Cleared ${plural(toRemove.length, 'calculation', 'calculations')}`, () => restoreHistory(toRemove))
      },

      addExpense: (draft, repeat = null, payments = null) => {
        const e = checkedExpense(draft)
        if (typeof e === 'string') return fail(e)
        if (get().budget.expenses.length >= MAX_EXPENSES) return fail(`You can keep up to ${MAX_EXPENSES} entries.`)
        const { settlement, refund, income, ...rest } = e
        const makesBill = repeat && !settlement && !refund && !income
        const left = makesBill ? leftAfterFirst(payments) : undefined
        if (left === false) return fail(BAD_PAYMENTS)
        const recurringId = makesBill ? startBill(e, repeat, left) : undefined
        if (recurringId === null) return false
        const { budget } = get()
        const entry: BudgetExpense = { id: deps.newId(), ...rest, deletedAt: null, ...(settlement ? { settlement } : {}), ...(refund ? { refund: true } : {}), ...(income ? { income: true as const } : {}), ...(recurringId ? { recurringId } : {}) }
        set({ budget: { ...budget, expenses: [entry, ...budget.expenses] }, notice: null })
        // Any route (the "Card bill" kind, a bank message through the sheet, a charge typed late): the card's bill reminder follows.
        syncCardsMoved(budget, [entry], settlement === 'cardBill' ? { instrumentId: rest.instrumentId, amount: rest.amount } : undefined)
        return true
      },

      updateExpense: (id, draft, repeat = null, payments = null) => {
        const old = get().budget.expenses.find((x) => x.id === id)
        const e = checkedExpense(draft, old?.categoryId ?? null)
        if (typeof e === 'string') return fail(e)
        const { settlement, refund, income, ...rest } = e
        const makesBill = repeat && old && !old.recurringId && !settlement && !refund && !income
        const left = makesBill ? leftAfterFirst(payments) : undefined
        if (left === false) return fail(BAD_PAYMENTS)
        const recurringId = makesBill ? startBill(e, repeat, left) : undefined
        if (recurringId === null) return false
        const { budget } = get()
        const at = deps.now()
        set({ budget: { ...budget, expenses: budget.expenses.map((x) => {
          if (x.id !== id) return x
          const { settlement: _s, refund: _r, income: _i, edits: _e, paidFrom, ...keep } = x
          // A trail of what changed (amount, date, category). It is only a note: it can never stop the save.
          const edits = withEdits(x.edits, expenseChanges(x, rest, at))
          // Paid from belongs to a card bill payment only: kept while the entry still is one (the sheet has no Paid from), dropped otherwise.
          return { ...keep, ...rest, ...(settlement ? { settlement } : {}), ...(refund ? { refund: true } : {}), ...(income ? { income: true as const } : {}), ...(recurringId ? { recurringId } : {}), ...(edits ? { edits } : {}), ...(settlement === 'cardBill' && paidFrom ? { paidFrom } : {}) }
        }) } })
        // A charge, refund or bill payment changed (or moved to another card): every card it touched, before or after, follows the new figures.
        syncCardsMoved(budget, [old, get().budget.expenses.find((x) => x.id === id)], settlement === 'cardBill' ? { instrumentId: rest.instrumentId, amount: rest.amount } : undefined)
        // Changing what the app added by itself (not just adding a note) counts against Auto mode.
        if (old?.auto && (!new D(old.amount).eq(new D(rest.amount)) || old.date !== rest.date || old.categoryId !== rest.categoryId || old.mode !== rest.mode || old.instrumentId !== rest.instrumentId || settlement || refund || income)) {
          set({ budget: noteCorrection(get().budget, id) })
          const why = tripIfDrifting()
          if (why) get().toast(why)
        }
        return true
      },

      updateBill: (id, patch) => {
        const { budget, settings } = get()
        const item = liveBills(budget).find((i) => i.id === id)
        if (!item || item.kind !== 'bill') return false
        const title = (patch.title ?? item.title).trim()
        const amountText = patch.amount ?? item.amount ?? ''
        const bad = validateBill({ title, amount: amountText, date: patch.date ?? null })
        const first = bad.title ?? bad.amount ?? bad.date
        if (first) return fail(first)
        const amount = toPlain(parseNum(amountText)!)
        const { every: _e, varies: _v, autopay: _a, ...plain } = item
        const rhythm = patch.repeat !== undefined ? cadenceFields(patch.repeat) : { repeat: item.repeat, ...(item.every ? { every: item.every } : {}) }
        const varies = patch.varies ?? !!item.varies
        const autopay = patch.autopay ?? !!item.autopay
        const rem = get().reminders.find((r) => r.cardId === item.cardId)
        const dueAt = patch.date !== undefined ? atTime(parseDay(patch.date)!, settings.reminderTime) : (rem?.dueAt ?? item.pausedDue)
        if (patch.remaining != null && !isPaymentCount(patch.remaining)) return fail(`Number of payments must be a whole number from 1 to ${MAX_PAYMENTS}`)
        // Only an explicit remaining (a number, or null for "never ends") changes it. Any other edit keeps it as it is.
        const { remaining: kept, ...bare } = plain
        const remaining = patch.remaining === undefined ? kept : (patch.remaining ?? undefined)
        // Turning varies or autopay on or off starts the automatic entries again from today: the days before are never back-filled.
        const restart = varies !== !!item.varies || autopay !== !!item.autopay ? { addedThrough: dayKey(new Date(startOfDay(deps.now()) - 43_200_000)) } : {}
        const where = {
          ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
          ...(patch.mode !== undefined ? { mode: patch.mode } : {}),
          ...(patch.instrumentId !== undefined ? { instrumentId: patch.instrumentId } : {}),
        }
        const payBad = paymentError(budget, where.mode ?? item.mode, where.instrumentId ?? item.instrumentId)
        if (payBad && (patch.mode !== undefined || patch.instrumentId !== undefined)) return fail(payBad)
        const next: RecurringItem = { ...bare, ...where, ...restart, title, amount, ...rhythm, ...(varies ? { varies: true as const } : {}), ...(autopay ? { autopay: true as const } : {}), ...(remaining !== undefined ? { remaining } : {}), ...(item.paused && dueAt !== undefined ? { pausedDue: dueAt } : {}) }
        patchBill(id, () => next)
        if (!item.paused && dueAt !== undefined) armBill(next, dueAt, patch.date !== undefined ? new Date(dueAt).getDate() : (rem?.anchorDay ?? new Date(dueAt).getDate()))
        else if (item.cardId) get().updateCard(item.cardId, { title, amount, summary: 'Paused' })
        return true
      },

      addBill: (d) => {
        const { budget, settings } = get()
        const title = d.title.trim()
        const today = new Date(deps.now())
        const bad = validateBill({ title, amount: d.amount, date: d.date }, today)
        const first = bad.title ?? bad.amount ?? bad.date ?? validateDueDate(d.date, today)
        if (first) return fail(first)
        if (d.remaining !== null && !isPaymentCount(d.remaining)) return fail(`Number of payments must be a whole number from 1 to ${MAX_PAYMENTS}`)
        const payBad = paymentError(budget, d.mode, d.instrumentId)
        if (payBad) return fail(payBad)
        const rhythm = cadenceFields(d.repeat)
        const dueAt = atTime(parseDay(d.date)!, settings.reminderTime)
        // No first entry exists yet, so today itself is still to be looked at: an autopay bill due today adds today's entry.
        const addedThrough = dayKey(new Date(startOfDay(deps.now()) - 43_200_000))
        const id = makeBill({ kind: 'bill', title, addedThrough, amount: toPlain(parseNum(d.amount)!), ...rhythm, categoryId: d.categoryId, mode: d.mode, instrumentId: d.instrumentId, ...(d.remaining !== null ? { remaining: d.remaining } : {}), ...(d.varies ? { varies: true as const } : {}), ...(d.autopay ? { autopay: true as const } : {}), dueAt, anchorDay: new Date(dueAt).getDate() })
        if (id === null) return false
        const made = liveBills(get().budget).find((i) => i.id === id)
        // Undo takes the bill and its reminder away again (the same ending as Stop, without its own message).
        if (made) undoable(`Added ${title} · next entry ${dayMonth(dueAt)}`, () => { endBill(made) })
        return true
      },

      pauseBill: (id) => {
        const item = liveBills(get().budget).find((i) => i.id === id)
        if (!item || item.paused) return
        const rem = get().reminders.find((r) => r.cardId === item.cardId)
        set({ reminders: get().reminders.filter((r) => r.cardId !== item.cardId) })
        // The heads-up time the person chose is kept while paused, so Resume brings it back (the reminder itself goes).
        patchBill(id, (i) => ({ ...i, paused: true, ...(rem ? { pausedDue: rem.dueAt, pausedLeads: leadsOf(rem) } : {}) }))
        if (item.cardId) get().updateCard(item.cardId, { summary: 'Paused' })
        get().toast(`Paused "${item.title}". Resume it in Recurring`)
      },

      resumeBill: (id) => {
        const { budget, settings } = get()
        const item = liveBills(budget).find((i) => i.id === id)
        if (!item) return
        const now = deps.now()
        const card = item.kind === 'cardBill' ? budget.instruments.find((i) => i.id === item.instrumentId && i.deletedAt === null) : undefined
        if (item.kind === 'cardBill' && (!card || card.dueDay == null)) return void fail("Add this card's due day first")
        const base = item.pausedDue ?? now
        const anchor = card?.dueDay ?? new Date(base).getDate()
        const dueAt = card?.dueDay != null ? cardBillDue(card.dueDay, now, settings.reminderTime) : rollForward(base, item, anchor, now)
        const cardId = armBill(item, dueAt, anchor)
        if (cardId === null) return
        // Nothing is added for the time it was paused: the automatic entries start again from today.
        const yesterday = dayKey(new Date(startOfDay(now) - 43_200_000))
        patchBill(id, ({ paused: _p, pausedDue: _d, pausedLeads: _l, ...i }) => ({ ...i, cardId, ...(i.kind === 'bill' ? { addedThrough: yesterday } : {}) }))
      },

      addDueBills: () => {
        const now = deps.now()
        const ids: string[] = []
        for (const item of liveBills(get().budget)) {
          const rem = item.cardId ? get().reminders.find((r) => r.cardId === item.cardId) : undefined
          const plan = rem ? autoAddDates(item, rem, get().budget.expenses, now) : null
          if (!rem || !plan) continue
          for (const t of plan.add) {
            const id = addBillEntry(item, dayKey(new Date(t)), undefined)
            if (id) ids.push(id)
          }
          // Only a real change is written, so opening the app saves nothing when nothing is due.
          if (item.addedThrough !== plan.through) patchBill(item.id, (i) => ({ ...i, addedThrough: plan.through }))
          if (plan.steps === 0) continue
          // Autopay: the reminder moves on past every day it paid, and the payments left count down; the last one ends the bill.
          if (plan.ends) {
            endBill(item)
            continue
          }
          if (item.remaining !== undefined) patchBill(item.id, (i) => ({ ...i, remaining: item.remaining! - plan.steps }))
          set({ reminders: get().reminders.map((x) => (x.id === rem.id && plan.next !== null ? { ...x, dueAt: plan.next } : x)) })
        }
        return ids
      },

      stopBill: (id) => {
        const item = liveBills(get().budget).find((i) => i.id === id)
        if (!item) return
        // Its helper card goes with it (nothing else is on it), and comes back with Undo.
        undoable(`Stopped "${item.title}"`, endBill(item))
      },

      setCardBillReminder: (instrumentId, on, chosen) => {
        const { budget, settings } = get()
        const existing = cardBillFor(budget, instrumentId)
        if (!on) {
          if (existing) get().stopBill(existing.id)
          return true
        }
        const lead = chosen ?? CARD_BILL_LEAD_DAYS
        if (!isCardBillLead(lead)) return fail('Pick one of the reminder choices')
        if (existing && existing.paused) {
          // Paused from Recurring: turning it on here resumes it (its lead comes back), then takes the lead just picked.
          get().resumeBill(existing.id)
          const back = cardBillFor(get().budget, instrumentId)
          if (!back || back.paused) return false
          return chosen === undefined ? true : get().setCardBillLead(instrumentId, lead)
        }
        if (existing) return chosen === undefined ? true : get().setCardBillLead(instrumentId, lead)
        const card = budget.instruments.find((i) => i.id === instrumentId && i.deletedAt === null && i.kind === 'credit')
        if (!card) return fail('Pick a credit card first')
        if (card.dueDay == null) return fail("Add this card's due day first")
        const id = makeBill({ kind: 'cardBill', title: `${instrumentLabel(card)} bill`, amount: null, repeat: 'monthly', categoryId: null, mode: null, instrumentId, dueAt: cardBillDue(card.dueDay, deps.now(), settings.reminderTime), anchorDay: card.dueDay, lead })
        if (id) get().toast(`Reminder on for day ${card.dueDay} of every month`)
        return id !== null
      },

      setCardBillLead: (instrumentId, lead) => {
        if (!isCardBillLead(lead)) return fail('Pick one of the reminder choices')
        const item = cardBillFor(get().budget, instrumentId)
        const rem = item && !item.paused && item.cardId ? get().reminders.find((r) => r.cardId === item.cardId) : undefined
        if (!rem) return fail('Turn the bill reminder on first')
        // One lead per card bill (F6-5). No snackbar: tapping the old choice puts it back.
        const { leads: _l, ...rest } = rem
        set({ reminders: get().reminders.map((r) => (r === rem ? { ...rest, leadDays: lead } : r)) })
        return true
      },

      payCardBill: (d) => {
        const { budget } = get()
        const now = deps.now()
        const today = new Date(now)
        const paidFrom = d.paidFrom ?? null
        const refuse = (error: string): PayCardBillResult => (fail(error), { ok: false, error })
        // 1. Card live and a credit card, amount, date (not ahead), Paid from.
        const bad = validateCardBillPayment({ instrumentId: d.instrumentId, amount: d.amount, date: d.date, paidFrom }, budget, today, rupees)
        const first = bad.card ?? bad.amount ?? bad.date ?? bad.paidFrom
        if (first) return refuse(first)
        // 2. Room for one more entry.
        if (budget.expenses.length >= MAX_EXPENSES) return refuse(`You can keep up to ${MAX_EXPENSES} entries.`)
        // 3. The same final guard and amount cleaning as every other entry.
        const e = checkedExpense({ amount: d.amount, date: d.date, categoryId: null, mode: null, instrumentId: d.instrumentId, note: d.note ?? '', settlement: 'cardBill' })
        if (typeof e === 'string') return refuse(e)
        const instrumentId = e.instrumentId!
        // 4. Already recorded (a double tap, a bank message added through the sheet, the "Card bill" kind): ask, never add twice.
        if (!d.allowTwin) {
          const twin = findCardBillTwin(budget, { instrumentId, amount: e.amount, date: e.date })
          if (twin) return { ok: false, twinId: twin.id, error: `Already recorded: ${rupees(new D(twin.amount))} on ${billDayWords(twin.date)}` }
        }
        const entry: BudgetExpense = { id: deps.newId(), date: e.date, amount: e.amount, categoryId: null, mode: null, instrumentId, note: e.note, deletedAt: null, settlement: 'cardBill', ...(paidFrom ? { paidFrom } : {}) }
        let fee: BudgetExpense | null = null
        // Fees dated on or before the day "Owed on this card now" was typed are inside that amount, so a dated charge would be ignored
        // by the maths: the amount is raised instead (gap 4, Phase 4 review). Undo puts it back.
        let card = budget.instruments.find((i) => i.id === instrumentId)!
        let newCategory: BudgetCategory | null = null
        if (d.fees) {
          const f = checkedExpense({ amount: d.fees.amount, date: d.fees.date, categoryId: null, mode: 'credit', instrumentId, note: 'Fees or interest' })
          if (typeof f === 'string') return refuse(f)
          const countsAfter = owedCountsAfter(card)
          if (countsAfter !== null && f.date <= countsAfter) {
            const raised = new D(card.openingOwed!).plus(f.amount).toFixed()
            if (sanitizeOpeningOwed(card.kind, raised) === undefined) return refuse('That amount is too large')
            card = { ...card, openingOwed: raised }
          } else {
            if (budget.expenses.length + 1 >= MAX_EXPENSES) return refuse(`You can keep up to ${MAX_EXPENSES} entries.`)
            // Kept under the fees category, so it counts in what the card cost and not as Uncategorised (gap 4).
            let categoryId = feesCategoryId(budget)
            if (categoryId === null && budget.categories.filter((c) => c.deletedAt === null).length < MAX_CATEGORIES) {
              newCategory = { id: deps.newId(), name: FEES_CATEGORY_NAME, limit: null, parentId: null, deletedAt: null }
              categoryId = newCategory.id
            }
            fee = { id: deps.newId(), date: f.date, amount: f.amount, categoryId, mode: 'credit', instrumentId, note: f.note, deletedAt: null }
          }
        }
        const oldCard = budget.instruments.find((i) => i.id === instrumentId)!
        const seenIds = (d.seen ?? []).filter((id) => !(budget.smsSeen ?? []).includes(id))
        const instruments = card === oldCard ? budget.instruments : budget.instruments.map((i) => (i === oldCard ? card : i))
        // The bank message about this same payment is resolved by it, so approving it later cannot add a second entry.
        const msg = findCardBillMessage(budget, { instrumentId, amount: e.amount, date: e.date, paidFrom })
        const linked = msg ? { ...msg, status: 'approved' as const, entryId: entry.id, resolvedAt: now } : null
        const next: BudgetData = {
          ...budget,
          expenses: fee ? [entry, fee, ...budget.expenses] : [entry, ...budget.expenses],
          instruments,
          ...(newCategory ? { categories: [...budget.categories, newCategory] } : {}),
          ...(msg && linked ? { inbox: (budget.inbox ?? []).map((i) => (i === msg ? linked : i)) } : {}),
          ...(seenIds.length > 0 ? { smsSeen: [...new Set([...seenIds, ...(budget.smsSeen ?? [])])].slice(0, 5000) } : {}),
        }
        const moved = cardBillReminderPatch(budget, next, instrumentId, e.amount)
        const after = cardBill(next, instrumentId, dayKey(today))
        const text =
          after?.state === 'paid' ? (after.extra.gt(0) ? `Bill paid. ${rupees(after.extra)} taken off the next bill` : after.nextDueOn ? `Bill paid. Next due ${billDayWords(after.nextDueOn)}` : 'Bill paid')
          : after?.state === 'partPaid' ? `Part paid. ${rupees(after.stillOwed)} still owed`
          : 'Payment added'
        const snackId = nextId()
        taskUndo = {
          snackId,
          run: () => {
            const b = get().budget
            const inbox = msg && b.inbox ? b.inbox.map((i) => (i.id === msg.id && i.entryId === entry.id ? msg : i)) : b.inbox
            const { reminders, cards } = get()
            // The reminder and its card go back exactly as they were, unless something changed them since (a snooze): then the rule decides.
            const untouched = moved && reminders.includes(moved.newRem) && (!moved.newCard || cards.includes(moved.newCard))
            // The raised amount goes back unless the card was changed since; a fees category made for this goes when nothing uses it.
            const instrumentsBack = card !== oldCard ? b.instruments.map((i) => (i === card ? oldCard : i)) : b.instruments
            const expensesBack = b.expenses.filter((x) => x.id !== entry.id && x.id !== fee?.id)
            const dropCategory = newCategory !== null && !expensesBack.some((x) => x.categoryId === newCategory!.id)
            set({
              budget: {
                ...b, expenses: expensesBack, instruments: instrumentsBack,
                ...(dropCategory ? { categories: b.categories.filter((c) => c.id !== newCategory!.id) } : {}),
                ...(inbox ? { inbox } : {}),
                // The bank message this payment settled shows up again, so it can be recorded from the message.
                ...(seenIds.length > 0 ? { smsSeen: (b.smsSeen ?? []).filter((id) => !seenIds.includes(id)) } : {}),
              },
              ...(moved && untouched ? { reminders: reminders.map((r) => (r === moved.newRem ? moved.oldRem : r)), cards: moved.oldCard ? cards.map((c) => (c === moved.newCard ? moved.oldCard! : c)) : cards } : {}),
            })
            if (!untouched) syncCardBillReminder(instrumentId, b)
          },
        }
        // One state change: one save, one Undo.
        set({ budget: next, ...(moved ? { reminders: moved.reminders, cards: moved.cards } : {}), notice: null, snack: { id: snackId, text, canUndo: true } })
        return { ok: true, entryId: entry.id }
      },

      undoCardPayment: (instrumentId) => {
        const { budget } = get()
        const bill = cardBill(budget, instrumentId, dayKey(new Date(deps.now())))
        const newest = bill?.payments[0]
        const at = newest ? budget.expenses.findIndex((x) => x.id === newest.id && x.deletedAt === null) : -1
        if (at < 0) return false
        const payment = budget.expenses[at]!
        // Its fees charge from the same Mark paid is saved right after it (payCardBill).
        const next = budget.expenses[at + 1]
        const fee = next && next.deletedAt === null && next.instrumentId === instrumentId && countsAsSpend(next) && next.mode === 'credit' && next.note === 'Fees or interest' ? next : null
        const gone = new Set([payment.id, ...(fee ? [fee.id] : [])])
        const when = deps.now()
        set({ budget: { ...budget, expenses: budget.expenses.map((x) => (gone.has(x.id) ? { ...x, deletedAt: when } : x)) } })
        syncCardsMoved(budget, [payment, fee])
        undoable('Payment removed', () => {
          const b = get().budget
          set({ budget: { ...b, expenses: b.expenses.map((x) => (gone.has(x.id) ? { ...x, deletedAt: null } : x)) } })
          syncCardsMoved(b, [payment, fee], { instrumentId, amount: payment.amount })
        })
        return true
      },

      linkInboxToEntry: (itemId, entryId) => {
        const b = get().budget
        const item = (b.inbox ?? []).find((i) => i.id === itemId && i.status === 'pending')
        if (!item || !b.expenses.some((e) => e.id === entryId && e.deletedAt === null)) return false
        const linked = { ...item, status: 'approved' as const, entryId, resolvedAt: deps.now() }
        set({ budget: { ...b, inbox: (b.inbox ?? []).map((i) => (i === item ? linked : i)) } })
        undoable('Marked as already recorded', () => {
          const cur = get().budget
          set({ budget: { ...cur, inbox: (cur.inbox ?? []).map((i) => (i.id === itemId && i.entryId === entryId ? item : i)) } })
        })
        return true
      },

      markSmsSeen: (ids) => {
        const { budget } = get()
        const next = [...new Set([...ids, ...(budget.smsSeen ?? [])])].slice(0, 5000)
        set({ budget: { ...budget, smsSeen: next } })
      },

      unmarkSmsSeen: (ids) => {
        const { budget } = get()
        const drop = new Set(ids)
        set({ budget: { ...budget, smsSeen: (budget.smsSeen ?? []).filter((id) => !drop.has(id)) } })
      },

      addFromMessages: (items) => {
        const made = new Set<string>()
        const seen = new Set<string>()
        const learnedBefore = get().budget.learned
        let learned = learnedBefore
        const at = deps.now()
        for (const { draft, seen: ids, learn } of items) {
          if (!get().addExpense(draft)) continue
          const entry = get().budget.expenses[0]!
          made.add(entry.id)
          for (const id of ids) seen.add(id)
          // The category chosen for a shop or service is learned, as approving from To review does (people are never learned).
          const key = learn ? payeeKey(learn) : null
          if (key && entry.categoryId && countsAsSpend(entry) && !entry.refund) learned = recordConfirm(learned, key, entry.categoryId, at)
        }
        if (seen.size > 0) get().markSmsSeen([...seen])
        const taught = learned !== learnedBefore
        if (taught) set({ budget: resuggest({ ...get().budget, learned }) })
        const undo = () => {
          const b = get().budget
          const next = { ...b, expenses: b.expenses.filter((e) => !made.has(e.id)), smsSeen: (b.smsSeen ?? []).filter((id) => !seen.has(id)) }
          set({ budget: taught ? resuggest({ ...next, learned: learnedBefore }) : next })
          syncCardsMoved(b, b.expenses.filter((e) => made.has(e.id)))
        }
        return { added: made.size, undo }
      },

      commitDrain: (plan) => {
        set({ budget: resuggest(applyPlan(get().budget, plan, deps.now())) })
        const why = tripIfDrifting()
        if (why) get().toast(why)
      },

      approveInbox: (id, change) => {
        const { budget } = get()
        const item = (budget.inbox ?? []).find((i) => i.id === id && i.status === 'pending')
        // Money that came IN (an FD paying out) can never become an expense.
        if (!item || item.kind !== 'spend' || item.direction === 'in') return false
        const wanted = change && 'categoryId' in change ? (change.categoryId ?? null) : item.categoryId
        const categoryId = wanted !== null && categoryUsable(budget, wanted) ? wanted : null
        const name = item.merchant || (item.bank ? `${item.bank} payment` : 'Bank payment')
        const extra = change?.note?.trim()
        const instrumentId = paymentError(budget, item.mode, item.instrumentId) === null ? item.instrumentId : null
        if (!get().addExpense({ amount: item.amount, categoryId, mode: item.mode, instrumentId, date: item.date, note: (extra ? `${name}: ${extra}` : name).slice(0, 200) })) return false
        get().markInboxDone(id)
        return true
      },

      markInboxDone: (id) => {
        const b = get().budget
        const item = (b.inbox ?? []).find((i) => i.id === id && i.status === 'pending')
        const entry = b.expenses[0]
        if (!item || !entry) return
        const at = deps.now()
        const key = payeeKey(item.merchant)
        // Learning is plain counting: the same tag as last time is one more in a row, a different tag starts again at one.
        const learn = item.kind === 'spend' && key && entry.categoryId && countsAsSpend(entry)
        set({ budget: resuggest({ ...b, inbox: (b.inbox ?? []).map((i) => (i.id === id ? { ...i, status: 'approved' as const, categoryId: entry.categoryId, entryId: entry.id, resolvedAt: at } : i)), ...(learn ? { learned: recordConfirm(b.learned, key, entry.categoryId!, at) } : {}) }) })
      },

      approveSuggested: () => {
        const before = get().budget
        const made = new Set<string>()
        for (const first of pendingItems(before)) {
          const item = (get().budget.inbox ?? []).find((i) => i.id === first.id)
          if (!item || !suggestionConfirmed(get().budget, item)) continue
          if (get().approveInbox(item.id)) made.add(get().budget.expenses[0]!.id)
        }
        if (made.size === 0) return 0
        undoable(`${made.size} ${made.size === 1 ? 'payment' : 'payments'} added`, () => {
          const b = get().budget
          set({ budget: resuggest({ ...b, expenses: b.expenses.filter((e) => !made.has(e.id)), learned: before.learned, inbox: (b.inbox ?? []).map((i): InboxItem => { if (!i.entryId || !made.has(i.entryId)) return i; const { entryId: _e, resolvedAt: _r, ...rest } = i; return { ...rest, status: 'pending' } }) }) })
          syncCardsMoved(b, b.expenses.filter((e) => made.has(e.id)))
        })
        return made.size
      },

      approveGroup: (ids, categoryId) => {
        const before = get().budget
        if (!categoryUsable(before, categoryId)) return 0
        const made = new Set<string>()
        const keys = new Set<string>()
        for (const id of ids) {
          const item = (get().budget.inbox ?? []).find((i) => i.id === id && i.status === 'pending' && i.kind === 'spend' && i.nature !== 'ownMoney')
          if (!item || !get().approveInbox(id, { categoryId })) continue
          made.add(get().budget.expenses[0]!.id)
          const key = payeeKey(item.merchant)
          if (key) keys.add(key)
        }
        if (made.size === 0) return 0
        // approveInbox counted one confirmation per payment; a club is ONE decision, so the learning is put back and counted once per payee.
        const at = deps.now()
        let learned = before.learned
        for (const key of keys) learned = recordConfirm(learned, key, categoryId, at)
        set({ budget: resuggest({ ...get().budget, learned }) })
        undoable(`${made.size} ${made.size === 1 ? 'payment' : 'payments'} added`, () => {
          const b = get().budget
          set({ budget: resuggest({ ...b, expenses: b.expenses.filter((e) => !made.has(e.id)), learned: before.learned, inbox: (b.inbox ?? []).map((i): InboxItem => { if (!i.entryId || !made.has(i.entryId)) return i; const { entryId: _e, resolvedAt: _r, ...rest } = i; return { ...rest, status: 'pending' } }) }) })
          syncCardsMoved(b, b.expenses.filter((e) => made.has(e.id)))
        })
        return made.size
      },

      rejectGroup: (ids) => {
        const { budget } = get()
        const mine = new Set((budget.inbox ?? []).filter((i) => ids.includes(i.id) && i.status === 'pending').map((i) => i.id))
        if (mine.size === 0) return 0
        const at = deps.now()
        set({ budget: { ...budget, inbox: (budget.inbox ?? []).map((i) => (mine.has(i.id) ? { ...i, status: 'rejected' as const, resolvedAt: at } : i)) } })
        undoable(`${mine.size} removed from review`, () => {
          const b = get().budget
          set({ budget: { ...b, inbox: (b.inbox ?? []).map((i): InboxItem => { if (!mine.has(i.id)) return i; const { resolvedAt: _r, ...rest } = i; return { ...rest, status: 'pending' } }) } })
        })
        return mine.size
      },

      rejectInbox: (id, notSpend = false) => {
        const { budget } = get()
        const item = (budget.inbox ?? []).find((i) => i.id === id && i.status === 'pending')
        if (!item) return
        set({ budget: { ...budget, inbox: (budget.inbox ?? []).map((i) => (i.id === id ? { ...i, status: 'rejected' as const, resolvedAt: deps.now(), ...(notSpend ? { notSpend: true as const } : {}) } : i)) } })
        undoable(notSpend ? 'Marked as not a spend' : 'Removed from review', () => {
          const b = get().budget
          set({ budget: { ...b, inbox: (b.inbox ?? []).map((i): InboxItem => { if (i.id !== id) return i; const { resolvedAt: _r, notSpend: _n, ...rest } = i; return { ...rest, status: 'pending' } }) } })
        })
      },

      undoAutoAdded: (itemId) => {
        const { budget } = get()
        const item = (budget.inbox ?? []).find((i) => i.id === itemId && i.auto === true && i.status === 'approved')
        if (!item) return
        const key = payeeKey(item.merchant)
        set({
          budget: resuggest({
            ...budget,
            expenses: budget.expenses.filter((e) => e.id !== item.entryId),
            autoLog: logBad(budget.autoLog, itemId),
            ...(key ? { learned: forgetPayee(budget.learned, key) } : {}),
            inbox: (budget.inbox ?? []).map((i): InboxItem => { if (i.id !== itemId) return i; const { auto: _a, entryId: _e, resolvedAt: _r, ...rest } = i; return { ...rest, status: 'pending' } }),
          }),
        })
        syncCardsMoved(budget, [budget.expenses.find((e) => e.id === item.entryId)])
        const why = tripIfDrifting()
        get().toast(`Undone. It is back in the list to review.${why ? ` ${why}` : ''}`)
      },

      clearInbox: () => {
        const { budget } = get()
        const n = pendingItems(budget).length
        if (n > 0) set({ budget: { ...budget, inbox: (budget.inbox ?? []).filter((i) => i.status !== 'pending') } })
        return n
      },

      setSmsMode: (mode) => {
        const { settings, budget } = get()
        // Choosing Auto again is a fresh start: the old undo/change count must not trip it at once.
        set({ settings: { ...settings, smsMode: mode, smsAutoPausedAt: mode === 'auto' ? null : settings.smsAutoPausedAt }, ...(mode === 'auto' && budget.autoLog ? { budget: { ...budget, autoLog: [] } } : {}) })
      },

      setLearned: (key, categoryId) => {
        const { budget } = get()
        if (!categoryUsable(budget, categoryId)) return fail('Pick a category from the list')
        const cur = (budget.learned ?? []).find((l) => l.key === key)
        if (!cur) return false
        set({ budget: resuggest({ ...budget, learned: [{ key, categoryId, count: 1, lastAt: deps.now() }, ...(budget.learned ?? []).filter((l) => l.key !== key)] }) })
        return true
      },

      addIgnore: (rule) => {
        const done = applyIgnore(rule)
        if (!done) return null
        undoable(`Ignoring ${rule.label}`, done.restore)
        return done.cleared
      },

      addIgnoreQuiet: (rule) => applyIgnore(rule)?.restore ?? null,

      removeIgnore: (key) => {
        const { settings } = get()
        set({ settings: { ...settings, smsIgnored: settings.smsIgnored.filter((r) => r.key !== key) } })
      },

      forgetLearned: (key) => {
        const { budget } = get()
        const gone = (budget.learned ?? []).find((l) => l.key === key)
        if (!gone) return
        const at = (budget.learned ?? []).indexOf(gone)
        set({ budget: resuggest({ ...budget, learned: forgetPayee(budget.learned, key) }) })
        undoable('Forgot what it learned', () => {
          const b = get().budget
          const cur = (b.learned ?? []).filter((l) => l.key !== key)
          set({ budget: resuggest({ ...b, learned: [...cur.slice(0, at), gone, ...cur.slice(at)] }) })
        })
      },

      markPayeeSelf: (key, isSelf) => {
        const restore = applyPayeeKind(key, isSelf)
        if (!restore) return false
        undoable(isSelf ? 'Marked as your own account' : 'Marked as someone else', restore)
        return true
      },

      markPayeeSelfQuiet: (key, isSelf) => applyPayeeKind(key, isSelf),

      deleteExpense: (id) => {
        const { budget } = get()
        const target = budget.expenses.find((x) => x.id === id && x.deletedAt === null)
        if (!target) return
        set({ budget: { ...budget, expenses: budget.expenses.map((x) => (x.id === id ? { ...x, deletedAt: deps.now() } : x)) } })
        let why = ''
        if (target.auto) { set({ budget: noteCorrection(get().budget, id) }); why = tripIfDrifting() }
        // Removing a payment ("Undo this payment" after the snackbar) can make the bill unpaid again: the reminder comes back while its
        // due date is ahead. Removing a charge or refund changes the bill too.
        const payment = target.settlement === 'cardBill'
        syncCardsMoved(budget, [target])
        undoable(payment ? 'Payment removed' : why ? `Removed from your budget. ${why}` : 'Removed from your budget', () => {
          const b = get().budget
          set({ budget: { ...b, expenses: b.expenses.map((x) => (x.id === id ? { ...x, deletedAt: null } : x)) } })
          syncCardsMoved(b, [target], payment ? { instrumentId: target.instrumentId, amount: target.amount } : undefined)
        })
      },

      announceAdded: (id) => {
        const added = get().budget.expenses.find((x) => x.id === id && x.deletedAt === null)
        if (!added) return
        undoable(`Added ${rupees(new D(added.amount))}`, () => {
          const b = get().budget
          const cur = b.expenses.find((x) => x.id === id && x.deletedAt === null)
          if (!cur) return
          set({ budget: { ...b, expenses: b.expenses.map((x) => (x.id === id ? { ...x, deletedAt: deps.now() } : x)) } })
          const bill = cur.recurringId ? liveBills(get().budget).find((i) => i.id === cur.recurringId) : undefined
          if (bill) endBill(bill)
          syncCardsMoved(b, [cur])
        })
      },

      setDraft: (toolId, values) => {
        const { [toolId]: _old, ...rest } = get().drafts
        // Re-added last, so the oldest ones are the ones dropped at the limit.
        const next = values === null ? rest : { ...rest, [toolId]: values }
        set({ drafts: Object.fromEntries(Object.entries(next).slice(-MAX_DRAFTS)) })
      },

      recategorise: (ids, categoryId) => {
        const { budget } = get()
        if (categoryId !== null && !categoryUsable(budget, categoryId)) return (fail('Pick a category from the list'), 0)
        const want = new Set(ids)
        const at = deps.now()
        const before = new Map<string, BudgetExpense>()
        let wrongMonth = 0
        const expenses = budget.expenses.map((x) => {
          if (!want.has(x.id) || x.deletedAt !== null || !countsAsSpend(x) || x.categoryId === categoryId) return x
          if (categoryId !== null && !categoryActiveIn(budget, categoryId, x.date.slice(0, 7))) return (wrongMonth++, x)
          before.set(x.id, x)
          const edits = withEdits(x.edits, expenseChanges(x, { ...x, categoryId }, at))
          return { ...x, categoryId, ...(edits ? { edits } : {}) }
        })
        if (before.size === 0) {
          if (wrongMonth > 0 && categoryId !== null) fail(`${categoryName(budget, categoryId)} is not used in ${wrongMonth === 1 ? 'that entry\'s month' : 'those entries\' months'}`)
          return 0
        }
        set({ budget: { ...budget, expenses }, notice: null })
        const changedAuto = [...before.values()].filter((x) => x.auto).map((x) => x.id)
        for (const eid of changedAuto) set({ budget: noteCorrection(get().budget, eid) })
        const why = changedAuto.length > 0 ? tripIfDrifting() : ''
        const name = categoryId === null ? 'Uncategorised' : categoryName(budget, categoryId)
        undoable(`${before.size} ${before.size === 1 ? 'entry' : 'entries'} moved to ${name}${wrongMonth > 0 ? `. ${wrongMonth} skipped: not used in their month` : ''}${why ? `. ${why}` : ''}`, () => {
          const b = get().budget
          set({ budget: { ...b, expenses: b.expenses.map((x) => before.get(x.id) ?? x) } })
        })
        return before.size
      },

      setCategoryLimit: (id, limit, scope = { kind: 'always' }) => {
        const { budget } = get()
        const cur = budget.categories.find((c) => c.id === id)
        if (!cur) return false
        const r = placeLimit(limit, scope, cur.limit, cur.limitByMonth)
        if (!r) return false
        set({ budget: { ...budget, categories: budget.categories.map((c) => (c.id === id ? { ...c, limit: r.limit, ...(r.byMonth ? { limitByMonth: r.byMonth } : {}) } : c)) }, notice: null })
        return true
      },

      setOverallLimit: (limit, scope = { kind: 'always' }) => {
        const { budget } = get()
        const r = placeLimit(limit, scope, budget.overall, budget.overallByMonth)
        if (!r) return false
        set({ budget: { ...budget, overall: r.limit, ...(r.byMonth ? { overallByMonth: r.byMonth } : {}) }, notice: null })
        return true
      },

      clearMonthLimit: (target, month) => {
        const { budget } = get()
        const without = (m: Record<string, string | null> | undefined) => {
          if (!m || !Object.hasOwn(m, month)) return m
          const { [month]: _gone, ...left } = m
          return Object.keys(left).length > 0 ? left : undefined
        }
        if (target === 'overall') {
          const { overallByMonth: _o, ...rest } = budget
          const next = without(budget.overallByMonth)
          return set({ budget: { ...rest, ...(next ? { overallByMonth: next } : {}) } })
        }
        set({
          budget: {
            ...budget,
            categories: budget.categories.map((c) => {
              if (c.id !== target) return c
              const { limitByMonth: _l, ...rest } = c
              const next = without(c.limitByMonth)
              return { ...rest, ...(next ? { limitByMonth: next } : {}) }
            }),
          },
        })
      },

      applyLimitSuggestion: (target, amount, month) => {
        const { budget } = get()
        const overall = target === 'overall'
        const cur = overall ? undefined : budget.categories.find((c) => c.id === target)
        if (!overall && (!cur || cur.deletedAt !== null || !categoryUsable(budget, target))) return fail('This category was removed')
        const v = cleanLimit(amount)
        if (v === undefined) return false
        if (v === null) return fail('Enter a limit above zero')
        if (!isMonthKey(month)) return fail('Pick a real month')
        const without = (m: Record<string, string | null> | undefined) => {
          if (!m || !Object.hasOwn(m, month)) return m
          const { [month]: _gone, ...left } = m
          return Object.keys(left).length > 0 ? left : undefined
        }
        if (overall) {
          const { overallByMonth: oldMap, overall: oldLimit, ...rest } = budget
          const newMap = without(oldMap)
          setUndoable({ budget: { ...rest, overall: v, ...(newMap ? { overallByMonth: newMap } : {}) }, notice: null }, `Monthly limit set: ${rupees(new D(v))}`, () => {
            const b = get().budget
            // Only while the overall limit still holds exactly what this action wrote.
            if (b.overall !== v || b.overallByMonth !== newMap) return
            const { overallByMonth: _o, ...r } = b
            set({ budget: { ...r, overall: oldLimit, ...(oldMap ? { overallByMonth: oldMap } : {}) } })
          })
          return true
        }
        const old = cur!
        const { limitByMonth: _l, ...rest } = old
        const newMap = without(old.limitByMonth)
        const written = { ...rest, limit: v, ...(newMap ? { limitByMonth: newMap } : {}) }
        setUndoable({ budget: { ...budget, categories: budget.categories.map((c) => (c === old ? written : c)) }, notice: null }, `Limit set: ${categoryName(budget, target)} ${rupees(new D(v))}`, () => {
          const b = get().budget
          // Only while the category is still exactly what this action wrote (a later limit change wins).
          if (!b.categories.includes(written)) return
          set({ budget: { ...b, categories: b.categories.map((c) => (c === written ? old : c)) } })
        })
        return true
      },

      dismissBillNudge: (instrumentId, dueOn) => {
        const { budget } = get()
        const card = budget.instruments.find((i) => i.id === instrumentId && i.deletedAt === null)
        if (!card || card.kind !== 'credit' || !isRealDay(dueOn)) return false
        if (isNudged(budget, instrumentId, dueOn)) return true
        set({ budget: { ...budget, billNudged: withNudged(budget.billNudged, { instrumentId, dueOn }, dayKey(new Date(deps.now()))) } })
        return true
      },

      restoreBillNudge: (instrumentId, dueOn) => {
        const { budget } = get()
        if (!isNudged(budget, instrumentId, dueOn)) return false
        const left = (budget.billNudged ?? []).filter((x) => !(x.instrumentId === instrumentId && x.dueOn === dueOn))
        const { billNudged: _b, ...rest } = budget
        set({ budget: { ...rest, ...(left.length > 0 ? { billNudged: left } : {}) } })
        return true
      },

      setCategoryMonths: (id, months) => {
        const { budget } = get()
        const cur = budget.categories.find((c) => c.id === id && c.deletedAt === null)
        if (!cur) return false
        const bad = validateCategoryMonths(budget, id, months)
        if (bad) return fail(bad)
        const clean = months === null ? null : [...new Set(months)].sort()
        set({
          budget: { ...budget, categories: budget.categories.map((c) => { if (c.id !== id) return c; const { months: _m, ...rest } = c; return clean ? { ...rest, months: clean } : rest }) },
          notice: null,
        })
        return true
      },

      addCategory: (name, parentId = null, months = null) => {
        const clean = name.trim().slice(0, 40)
        const { budget } = get()
        if (!clean) return null
        if (parentId !== null && !budget.categories.some((c) => c.id === parentId && c.deletedAt === null && c.parentId === null)) return null
        if (budget.categories.filter((c) => c.deletedAt === null).length >= MAX_CATEGORIES) {
          fail(`You can have up to ${MAX_CATEGORIES} categories.`)
          return null
        }
        const live = budget.categories.find((c) => c.deletedAt === null && c.parentId === parentId && c.name.toLowerCase() === clean.toLowerCase())
        if (live) return live.id
        if (parentId !== null && budget.categories.filter((c) => c.deletedAt === null && c.parentId === parentId).length >= MAX_SUBCATEGORIES) {
          fail(`A category can have up to ${MAX_SUBCATEGORIES} subcategories.`)
          return null
        }
        const badMonths = validateNewCategoryMonths(budget, parentId, months)
        if (badMonths) {
          fail(badMonths)
          return null
        }
        const id = deps.newId()
        const own = months ? [...new Set(months)].sort() : null
        set({ budget: { ...budget, categories: [...budget.categories, { id, name: clean, limit: null, parentId, deletedAt: null, ...(own ? { months: own } : {}) }] } })
        return id
      },

      renameCategory: (id, name) => {
        const clean = name.trim().slice(0, 40)
        if (!clean) return
        const { budget } = get()
        set({ budget: { ...budget, categories: budget.categories.map((c) => (c.id === id ? { ...c, name: clean } : c)) } })
      },

      deleteCategory: (id) => {
        const { budget } = get()
        const at = deps.now()
        set({ budget: { ...budget, categories: budget.categories.map((c) => ((c.id === id || c.parentId === id) && c.deletedAt === null ? { ...c, deletedAt: at } : c)) } })
      },

      addRule: (match, categoryId) => {
        const m = cleanRuleMatch(match)
        if (!m.ok) return fail(m.error)
        const { budget } = get()
        if (!categoryUsable(budget, categoryId)) return fail('Pick a category from the list')
        const rules = budget.rules ?? []
        const same = rules.find((r) => r.match.toLowerCase() === m.value.toLowerCase())
        if (!same && rules.length >= MAX_RULES) return fail(`You can have up to ${MAX_RULES} rules. Delete one first.`)
        const next = { id: same?.id ?? deps.newId(), match: same?.match ?? m.value, categoryId }
        set({ budget: { ...budget, rules: [next, ...rules.filter((r) => r !== same)] } })
        return true
      },

      deleteRule: (id) => {
        const { budget } = get()
        const rules = budget.rules ?? []
        const at = rules.findIndex((r) => r.id === id)
        if (at < 0) return
        const gone = rules[at]!
        set({ budget: { ...budget, rules: rules.filter((r) => r.id !== id) } })
        undoable('Rule deleted', () => {
          const b = get().budget
          const cur = (b.rules ?? []).filter((r) => r.id !== id)
          set({ budget: { ...b, rules: [...cur.slice(0, at), gone, ...cur.slice(at)] } })
        })
      },

      addHolding: (d) => {
        const today = dayText(deps.now())
        const bad = validateHolding(d, today)
        const first = bad.name ?? bad.kind ?? bad.amount ?? bad.date
        if (first) return fail(first)
        const { portfolio } = get()
        if (portfolio.filter((h) => h.deletedAt === null).length >= MAX_HOLDINGS) return fail(`You can keep up to ${MAX_HOLDINGS} holdings.`)
        const holding: Holding = { id: deps.newId(), name: cleanHoldingName(d.name), kind: d.kind, deletedAt: null, values: [{ date: d.date, amount: cleanHoldingAmount(d.amount) }] }
        set({ portfolio: [...portfolio, holding], notice: null })
        return true
      },

      updateHoldingValue: (id, d) => {
        const { portfolio } = get()
        const h = portfolio.find((x) => x.id === id && x.deletedAt === null)
        if (!h) return false
        const first = validateHoldingAmount(d.amount) ?? validateValueDay(d.date, dayText(deps.now()))
        if (first) return fail(first)
        const values = withValue(h.values, { date: d.date, amount: cleanHoldingAmount(d.amount) })
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, values } : x)), notice: null })
        // Replacing a day's value throws the old one away: that is a delete, so it can be undone.
        if (h.values.some((v) => v.date === d.date)) undoable('Value replaced', () => restoreValues(id, values, h.values))
        return true
      },

      updateHoldingValues: (updates, date) => {
        const before = get().portfolio
        const r = applyValueUpdates(before, updates, date, dayText(deps.now()))
        if (!r.ok) return fail(r.error)
        set({ portfolio: r.portfolio, notice: null })
        const wrote = updates.map((u) => ({ id: u.id, values: r.portfolio.find((x) => x.id === u.id)!.values, old: before.find((x) => x.id === u.id)!.values }))
        const replaced = wrote.filter((w) => w.old.some((v) => v.date === date)).length
        if (replaced > 0) {
          const n = updates.length
          undoable(`Saved ${n} ${n === 1 ? 'value' : 'values'}, ${replaced} replaced`, () => { for (const w of wrote) restoreValues(w.id, w.values, w.old) })
        }
        return true
      },

      correctHoldingValue: (id, date, amount) => {
        const { portfolio } = get()
        const h = portfolio.find((x) => x.id === id && x.deletedAt === null)
        if (!h) return false
        const bad = validateHoldingAmount(amount)
        if (bad) return fail(bad)
        const values = withCorrectedValue(h.values, date, cleanHoldingAmount(amount))
        if (!values) return fail('That value is no longer here')
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, values } : x)), notice: null })
        undoable('Value corrected', () => restoreValues(id, values, h.values))
        return true
      },

      removeHoldingValue: (id, date) => {
        const { portfolio } = get()
        const h = portfolio.find((x) => x.id === id && x.deletedAt === null)
        if (!h) return false
        if (!h.values.some((v) => v.date === date)) return fail('That value is no longer here')
        const values = withoutValue(h.values, date)
        if (!values) return fail('A holding needs one value. Remove the holding instead')
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, values } : x)), notice: null })
        undoable('Value removed', () => restoreValues(id, values, h.values))
        return true
      },

      setHoldingKind: (id, kind) => {
        const { portfolio } = get()
        const h = portfolio.find((x) => x.id === id && x.deletedAt === null)
        if (!h || !isHoldingKind(kind) || isLiability(kind) !== isLiability(h.kind)) return fail('Pick another kind on the same side')
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, kind } : x)), notice: null })
        return true
      },

      renameHolding: (id, name) => {
        const clean = cleanHoldingName(name)
        if (!clean) return fail('Give it a name')
        const { portfolio } = get()
        if (!portfolio.some((x) => x.id === id && x.deletedAt === null)) return false
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, name: clean } : x)) })
        return true
      },

      deleteHolding: (id) => {
        const { portfolio } = get()
        const h = portfolio.find((x) => x.id === id && x.deletedAt === null)
        if (!h) return
        set({ portfolio: portfolio.map((x) => (x.id === id ? { ...x, deletedAt: deps.now() } : x)) })
        undoable(`Removed "${h.name}"`, () => {
          const cur = get().portfolio
          // Undo cannot push past the cap: a new holding added meanwhile may have taken the room.
          if (cur.filter((x) => x.deletedAt === null).length >= MAX_HOLDINGS) return fail(`You can keep up to ${MAX_HOLDINGS} holdings.`)
          set({ portfolio: cur.map((x) => (x.id === id ? { ...x, deletedAt: null } : x)) })
        })
      },

      addInstrument: (draft) => {
        const r = cleanInstrument(draft)
        if (!r.ok) {
          fail(r.error)
          return null
        }
        const { budget } = get()
        const live = budget.instruments.filter((i) => i.deletedAt === null)
        const same = live.find((i) => i.kind === r.value.kind && i.name.toLowerCase() === r.value.name.toLowerCase())
        if (same) return same.id
        if (live.length >= MAX_INSTRUMENTS) {
          fail(`You can have up to ${MAX_INSTRUMENTS} cards, accounts and wallets.`)
          return null
        }
        const id = deps.newId()
        // Gap 1: the day the "Owed on this card now" amount was typed, so entries up to it are not counted again.
        const dated = r.value.openingOwed !== undefined ? { openingOwedOn: dayKey(new Date(deps.now())) } : {}
        set({ budget: { ...budget, instruments: [...budget.instruments, { id, ...r.value, ...dated, deletedAt: null }] }, notice: null })
        return id
      },

      updateInstrument: (id, patch) => {
        const { budget } = get()
        const cur = budget.instruments.find((i) => i.id === id && i.deletedAt === null)
        if (!cur) return false
        const merged = { ...cur, ...patch }
        const r = cleanInstrument(patch.kind && patch.kind !== cur.kind ? dropInapplicable(merged) : merged)
        if (!r.ok) return fail(r.error)
        if (budget.instruments.some((i) => i.id !== id && i.deletedAt === null && i.kind === r.value.kind && i.name.toLowerCase() === r.value.name.toLowerCase())) {
          return fail('You already have one with that name')
        }
        // Gap 1: a new or changed amount owed is dated today; an unchanged one keeps its day (none on older data: every entry counts).
        const owedOn = r.value.openingOwed === undefined ? undefined : r.value.openingOwed === cur.openingOwed ? cur.openingOwedOn : dayKey(new Date(deps.now()))
        const next: PayInstrument = { ...cur, ...r.value, openingOwedOn: owedOn }
        if (owedOn === undefined) delete next.openingOwedOn
        set({
          budget: {
            ...budget,
            instruments: budget.instruments.map((i) => (i.id === id ? next : i)),
            // A kind or network change can make an old pairing invalid (a Visa credit card used for UPI): the entry keeps its mode, loses the instrument.
            // A settlement (card bill, transfer) has no mode at all by design, so `mode === null` must
            // never detach one -- that check is only for an ordinary spend whose mode no longer fits.
            expenses: budget.expenses.map((x) => {
              const y = x.instrumentId === id && countsAsSpend(x) && (x.mode === null || !instrumentFitsMode(x.mode, next)) ? { ...x, instrumentId: null } : x
              // An account that became a credit card cannot be what a card bill was paid from.
              return next.kind === 'credit' && y.paidFrom === id ? dropPaidFrom(y, id) : y
            }),
          },
          notice: null,
        })
        syncCardBill(id)
        // A new statement day re-cuts the bill, and detached entries leave it: the card's bill reminder follows (same rule as an entry
        // change). A due day change alone still re-arms at the next due day, as before (design section 4.6).
        const detached = get().budget.expenses.some((x, i) => x.instrumentId !== budget.expenses[i]?.instrumentId)
        if (cur.statementDay !== next.statementDay || detached) syncCardBillReminder(id, budget)
        return true
      },

      deleteInstrument: (id) => {
        const cur = get().budget.instruments.find((i) => i.id === id && i.deletedAt === null)
        if (!cur) return
        // Its bill reminder ends with it; ONE Undo brings back both (there is only one undo slot).
        const bill = cardBillFor(get().budget, id)
        const restoreBill = bill ? endBill(bill) : null
        const { budget } = get() // read after endBill, which changed it
        const at = deps.now()
        // Gap 14 (review 2026-12-15): a deleted card leaves Net worth. Nothing is frozen (no `closedOwed`), and the delete is undoable.
        const detached = new Set(budget.expenses.filter((x) => x.instrumentId === id).map((x) => x.id))
        const unnamed = new Set(budget.expenses.filter((x) => x.paidFrom === id).map((x) => x.id))
        const { billNudged: nudged, ...budgetRest } = budget
        const nudgedGone = (nudged ?? []).filter((x) => x.instrumentId === id)
        const nudgedLeft = nudged?.filter((x) => x.instrumentId !== id)
        set({
          budget: {
            ...budgetRest,
            instruments: budget.instruments.map((i) => (i.id === id && i.deletedAt === null ? { ...i, deletedAt: at } : i)),
            // Entries detach from the card; a card bill paid from this account no longer names it (Paid from is a label only).
            expenses: budget.expenses.map((x) => (x.instrumentId === id || x.paidFrom === id ? dropPaidFrom(x.instrumentId === id ? { ...x, instrumentId: null } : x, id) : x)),
            // The Home bill row's shown-once flags (R1-9) go with the card: no stale ids are kept.
            ...(nudgedLeft && nudgedLeft.length > 0 ? { billNudged: nudgedLeft } : {}),
          },
        })
        undoable(`Deleted ${cur.name}`, () => {
          const b = get().budget
          // Only what the delete changed comes back: an entry edited since keeps the edit unless it still lost this card.
          const flags = [...(b.billNudged ?? []), ...nudgedGone.filter((g) => !(b.billNudged ?? []).some((x) => x.instrumentId === g.instrumentId && x.dueOn === g.dueOn))]
          set({
            budget: {
              ...b,
              instruments: b.instruments.map((i) => (i.id === id && i.deletedAt === at ? { ...i, deletedAt: null } : i)),
              expenses: b.expenses.map((x) => {
                const y = detached.has(x.id) && x.instrumentId === null ? { ...x, instrumentId: id } : x
                return unnamed.has(y.id) && y.paidFrom === undefined ? { ...y, paidFrom: id } : y
              }),
              ...(flags.length > 0 ? { billNudged: flags } : {}),
            },
          })
          restoreBill?.()
        })
      },

      undoRemoval: () => {
        if (taskUndo && taskUndo.snackId === get().snack?.id) {
          const t = taskUndo
          taskUndo = null
          set({ snack: null })
          return t.run()
        }
      },

      saveCard: (draft, reminder) => {
        const { cards } = get()
        if (cards.filter((c) => c.deletedAt === null).length >= MAX_CARDS) {
          const text = draft.kind === 'task' || draft.kind === 'text' ? `You can keep up to ${MAX_CARDS} notes and tasks. Delete some first.` : `You can keep up to ${MAX_CARDS} saved items. Delete some first.`
          // `notice` is only drawn on Calculate, so also say it in the snackbar every screen has.
          set({ notice: { id: nextId(), text, tone: 'error' }, snack: { id: nextId(), text, canUndo: false } })
          return null
        }
        const now = deps.now()
        const card: SavedCard = {
          note: '',
          tags: [],
          ...draft,
          id: deps.newId(),
          pinned: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        }
        set({ cards: [card, ...cards] })
        if (reminder) setReminder(card, reminder)
        return card.id
      },

      updateCard: (id, patch, reminder) => {
        const card = get().cards.find((c) => c.id === id)
        if (!card) return
        const next = { ...card, ...patch, updatedAt: deps.now() }
        set({ cards: get().cards.map((c) => (c.id === id ? next : c)) })
        if (reminder !== undefined) setReminder(next, reminder)
      },

      addToList: (target, value, count = 1, label = '', checklist = false) => {
        const { cards, settings } = get()
        const opts = { system: settings.numberSystem, decimals: settings.decimals }
        const lines = repeatLines(value, count, label, deps.newId)
        if ('cardId' in target) {
          const card = cards.find((c) => c.id === target.cardId && c.deletedAt === null && c.kind === 'tape')
          if (!card) return null
          const all = [...card.lines, ...lines]
          const list = !!card.checklist
          set({ cards: cards.map((c) => (c.id === card.id ? { ...c, lines: all, amount: toPlain(tapeTotal(all)), summary: listSummary(all, list, opts), updatedAt: deps.now() } : c)) })
          return card.id
        }
        const id = get().saveCard({
          title: target.title.trim() || 'List',
          kind: 'tape',
          toolId: null,
          inputs: null,
          summary: listSummary(lines, checklist, opts),
          amount: toPlain(tapeTotal(lines)),
          lines,
          ...(checklist ? { checklist: true } : {}),
        })
        return id
      },

      toggleLine: (cardId, lineId) => {
        const { cards, settings } = get()
        const card = cards.find((c) => c.id === cardId && c.deletedAt === null)
        if (!card) return
        const lines = card.lines.map((l) => (l.id === lineId ? withLineState(l, nextLineState(lineState(l))) : l))
        const opts = { system: settings.numberSystem, decimals: settings.decimals }
        set({ cards: cards.map((c) => (c.id === cardId ? { ...c, lines, summary: listSummary(lines, !!c.checklist, opts), updatedAt: deps.now() } : c)) })
      },

      removeLine: (cardId, lineId) => {
        const card = get().cards.find((c) => c.id === cardId && c.deletedAt === null)
        const index = card ? card.lines.findIndex((l) => l.id === lineId) : -1
        if (!card || index < 0) return
        const line = card.lines[index]!
        const { settings } = get()
        const opts = { system: settings.numberSystem, decimals: settings.decimals }
        const setLines = (lines: TapeLine[]) =>
          set({ cards: get().cards.map((c) => (c.id === cardId ? { ...c, lines, amount: toPlain(tapeTotal(lines)), summary: listSummary(lines, !!c.checklist, opts), updatedAt: deps.now() } : c)) })
        setLines(card.lines.filter((l) => l.id !== lineId))
        undoable(`Removed "${line.label || 'line'}" from the list`, () => {
          const cur = get().cards.find((c) => c.id === cardId)
          if (!cur || cur.lines.some((l) => l.id === lineId)) return
          setLines([...cur.lines.slice(0, index), line, ...cur.lines.slice(index)])
        })
      },

      togglePin: (id) => {
        const { cards } = get()
        const card = cards.find((c) => c.id === id)
        if (!card) return
        if (!card.pinned && cards.filter((c) => c.pinned && c.deletedAt === null).length >= MAX_PINNED) {
          const text = `You can pin up to ${MAX_PINNED}. Unpin one first.`
          // `notice` is what the Calculate screen's own note line reads; `snack` is the one message
          // box mounted everywhere else (the Notes list has no note line of its own to show `notice`).
          return set({ notice: { id: nextId(), text, tone: 'info' }, snack: { id: nextId(), text, canUndo: false } })
        }
        set({ cards: cards.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)) })
      },

      deleteCard: (id) => {
        const card = get().cards.find((c) => c.id === id && c.deletedAt === null)
        if (!card) return
        set({ cards: get().cards.map((c) => (c.id === id ? { ...c, deletedAt: deps.now(), pinned: false } : c)) })
        undoable(`Moved "${card.title}" to Trash`, () => get().restoreCard(id))
      },

      restoreCard: (id) => {
        const { cards } = get()
        if (!cards.some((c) => c.id === id && c.deletedAt !== null)) return
        // Restoring is saving again: past the cap the extra card would be dropped, unseen, the next time the app opens (QA N-140).
        if (cards.filter((c) => c.deletedAt === null).length >= MAX_CARDS) {
          const text = `You can keep up to ${MAX_CARDS} notes and tasks. Delete some first.`
          return set({ notice: { id: nextId(), text, tone: 'error' }, snack: { id: nextId(), text, canUndo: false } })
        }
        set({ cards: cards.map((c) => (c.id === id ? { ...c, deletedAt: null } : c)) })
      },

      emptyTrash: () => {
        const cards = get().cards.filter((c) => c.deletedAt === null)
        const ids = new Set(cards.map((c) => c.id))
        set({ cards, reminders: get().reminders.filter((r) => ids.has(r.cardId)) })
      },

      purgeTrash: () => {
        const s = get()
        const out = purgeTrash(s, deps.now())
        if (out) set(out)
      },

      markPaid: (reminderId, paidAmount) => {
        const r = get().reminders.find((x) => x.id === reminderId)
        if (!r) return false
        if (needsAmount(r, paidAmount)) return fail('Enter the amount you paid')
        const card = get().cards.find((c) => c.id === r.cardId)
        // A plain task caught up late jumps to its next FUTURE date, as ticking it in To-do does (QA N-125). A bill pays each period in turn.
        const next = card?.kind === 'task' && !billForCard(get().budget, r.cardId) ? nextOccurrence(r, deps.now()) : advance(r, deps.now())
        // A bill that repeats also puts this period's payment in the budget (once), and Undo takes both back.
        const added = settleBill(r, paidAmount)
        // A bill with a set number of payments counts this one.
        const bill = billForCard(get().budget, r.cardId)
        // The history keeps the amount actually stored: the amount given, else the entry's. No estimate is recorded any more (gap 6).
        const given = paidAmount !== undefined && !validateAmount(paidAmount)
        const stored = added ? get().budget.expenses.find((e) => e.id === added)?.amount : undefined
        const amount = stored ?? (given ? toPlain(parseNum(paidAmount)!) : (card?.amount ?? null))
        const paid = { ...r, history: [...r.history, { paidAt: deps.now(), amount }].slice(-200) }
        const left = bill?.kind === 'bill' && !bill.paused ? bill.remaining : undefined
        if (bill && left !== undefined && left <= 1) {
          // The last payment: the entry is recorded, then the bill ends. ONE Undo takes back both (there is only one undo slot).
          const restoreBill = endBill(bill)
          undoable('Last payment recorded. This bill has ended.', () => {
            if (added) dropExpense(added)
            restoreBill()
          })
          return true
        }
        if (bill && left !== undefined) patchBill(bill.id, (i) => ({ ...i, remaining: left - 1 }))
        set({ reminders: get().reminders.map((x) => (x.id === reminderId ? (next === null ? { ...paid, done: true } : { ...paid, dueAt: next }) : x)) })
        // A wrong tap on Mark paid takes a reminder out of Due, so it always offers Undo (QA N-133).
        undoable(added ? 'Paid. Added to your budget' : card ? `${card.kind === 'task' ? 'Done' : 'Marked paid'}: "${card.title}"` : 'Marked paid', () => {
          if (added) dropExpense(added)
          if (bill && left !== undefined) patchBill(bill.id, (i) => ({ ...i, remaining: left }))
          set({ reminders: get().reminders.map((x) => (x.id === reminderId ? r : x)) })
        })
        return true
      },

      askPaidAmount: (reminderId) =>
        set(reminderId === null ? { payAsk: null } : tabOn(get().settings, 'due') ? { payAsk: reminderId, tab: 'due', overlay: 'none' } : { payAsk: null }),

      // Calendar days, so a daylight-saving change cannot move the time of day (QA N-112).
      snooze: (reminderId, days) =>
        set({ reminders: get().reminders.map((r) => (r.id === reminderId ? { ...r, dueAt: addDaysAt(Math.max(r.dueAt, deps.now()), days, Math.max(r.dueAt, deps.now())) } : r)) }),

      skipOccurrence: (reminderId) => {
        const r = get().reminders.find((x) => x.id === reminderId)
        if (!r || !canSkip(r)) return false
        // The same "next date still ahead" rule a ticked repeating task uses. No history entry, no budget entry, and a bill keeps its payments left.
        const next = nextOccurrence(r, deps.now())
        if (next === null) return false
        // No entry is touched: since gap 5 (review 2026-12-15) a bill not on autopay adds nothing on its own, so any entry of the
        // bill is a payment the person recorded (an old automatic one stays and can be deleted).
        set({ reminders: get().reminders.map((x) => (x.id === reminderId ? { ...x, dueAt: next } : x)) })
        const title = get().cards.find((c) => c.id === r.cardId)?.title
        undoable(`Skipped${title ? ` "${title}"` : ''} this time. Next: ${shortDate(next)}`, () => {
          set({ reminders: get().reminders.map((x) => (x.id === reminderId ? r : x)) })
        })
        return true
      },

      removeReminder: (reminderId) => {
        const r = get().reminders.find((x) => x.id === reminderId)
        // Removing a bill's reminder ends the bill (a bill without its reminder would be half alive); Undo brings it back.
        const bill = r ? billForCard(get().budget, r.cardId) : undefined
        if (bill) return get().stopBill(bill.id)
        set({ reminders: get().reminders.filter((x) => x.id !== reminderId) })
      },

      setTaskDone: (id, done) => {
        const { cards, reminders } = get()
        const card = cards.find((c) => c.id === id && c.kind === 'task' && c.deletedAt === null)
        if (!card) return false
        const rem = reminders.find((r) => r.cardId === id)
        const now = deps.now()
        const setCard = (next: SavedCard) => set({ cards: get().cards.map((c) => (c.id === id ? next : c)) })
        const setRem = (next: Reminder | undefined) => set({ reminders: [...get().reminders.filter((r) => r.cardId !== id), ...(next ? [next] : [])] })
        if (!done) {
          const { done: _d, doneAt: _t, ...rest } = card
          setCard({ ...rest, updatedAt: now })
          if (rem?.done) setRem({ ...rem, done: false })
          return true
        }
        // A bill whose amount varies is paid only with an amount (gap 6): Due opens its amount page instead.
        if (rem && !rem.done && needsAmount(rem)) {
          get().askPaidAmount(rem.id)
          return false
        }
        // A bill with a set number of payments is paid the way Due pays it, so the count and the last-payment end work from here too.
        if (rem && !rem.done && billForCard(get().budget, id)?.remaining !== undefined) {
          get().markPaid(rem.id)
          return true
        }
        const next = rem && !rem.done ? nextOccurrence(rem, now) : null
        let text: string
        let addedEntry: string | null = null
        if (rem && next !== null) {
          // A repeating task is never "done": it moves on, and the tick is logged.
          setRem({ ...rem, dueAt: next, history: [...rem.history, { paidAt: now, amount: null }].slice(-200) })
          addedEntry = settleBill(rem)
          text = `Done. Next on ${shortDate(next)}${addedEntry ? '. Added to your budget' : ''}`
        } else {
          setCard({ ...card, done: true, doneAt: now, updatedAt: now })
          if (rem) setRem({ ...rem, done: true })
          text = `Done: "${card.title}"`
        }
        const snackId = nextId()
        taskUndo = {
          snackId,
          run: () => {
            set({ cards: get().cards.map((c) => (c.id === id ? card : c)) })
            setRem(rem)
            if (addedEntry) dropExpense(addedEntry)
          },
        }
        set({ snack: { id: snackId, text, canUndo: true } })
        return true
      },

      clearDoneTasks: () => {
        const { cards, reminders } = get()
        const at = deps.now()
        const doneIds = new Set(cards.filter((c) => c.kind === 'task' && c.deletedAt === null && isTaskDone(c, reminders.find((r) => r.cardId === c.id))).map((c) => c.id))
        if (doneIds.size === 0) return 0
        const before = new Map(cards.filter((c) => doneIds.has(c.id)).map((c) => [c.id, c]))
        const snackId = nextId()
        taskUndo = { snackId, run: () => set({ cards: get().cards.map((c) => before.get(c.id) ?? c) }) }
        set({
          cards: cards.map((c) => (doneIds.has(c.id) ? { ...c, deletedAt: at, pinned: false } : c)),
          snack: { id: snackId, text: `Moved ${doneIds.size} done ${doneIds.size === 1 ? 'task' : 'tasks'} to Trash`, canUndo: true },
        })
        return doneIds.size
      },

      addAdvanceTaxPack: () => {
        const now = deps.now()
        const have = new Set(get().cards.filter((c) => c.deletedAt === null).map((c) => c.title))
        let added = 0
        for (const p of advanceTaxPack(now, get().settings.reminderTime)) {
          if (have.has(p.title)) continue
          // Yearly, so ticking one off moves it to the same date next year.
          const id = get().saveCard({ title: p.title, kind: 'task', toolId: null, inputs: null, summary: taskSummary(p.dueAt, 'yearly'), amount: null, lines: [], note: p.note, tags: ['Tax'] }, { dueAt: p.dueAt, repeat: 'yearly', leadDays: 7 })
          if (!id) break
          added++
        }
        const text = added === 4 ? 'Added 4 advance tax reminders' : added === 0 ? 'Advance tax reminders are already there' : `Added ${added} advance tax reminders. The rest were already there`
        set({ snack: { id: nextId(), text, canUndo: false } })
        return added
      },

      // If the tab you are on was just switched off (Settings > Show in the app), go to Calculate. Nothing is deleted.
      updateSettings: (patch) => {
        const settings = sanitizeSettings({ ...get().settings, ...patch })
        set(tabOn(settings, get().tab) ? { settings } : { settings, tab: 'calculate', openCard: null, openCardFrom: null, dueCard: null, payAsk: null })
      },
      setAppearance: (patch) => {
        const { colorTheme, theme } = get().settings
        const next = { colorTheme: patch.colorTheme ?? colorTheme, theme: patch.theme ?? theme }
        if (next.colorTheme === colorTheme && next.theme === theme) return
        get().updateSettings({ ...next, themeNote: null })
        undoable(`Theme: ${THEMES[next.colorTheme].label}, ${MODE_WORD[next.theme]}`, () => get().updateSettings({ colorTheme, theme }))
      },
      setHeaderColor: (choice) => {
        const prev = get().settings.headerColor
        if (!isHeaderColor(choice) || choice === prev) return
        get().updateSettings({ headerColor: choice })
        undoable(`Header colour: ${choice === 'theme' ? 'theme default' : HEADER_COLORS[choice].label}`, () => get().updateSettings({ headerColor: prev }))
      },

      setTab: (tab) => {
        const { tab: current, tabTap, settings } = get()
        if (!tabOn(settings, tab)) tab = 'calculate'
        // Tapping the tab you are already on means "take me back to its start".
        if (tab === current) return set({ overlay: 'none', tabTap: tabTap + 1, nav: tab === 'tools' ? TOOLS_HOME : get().nav })
        set({ tab, overlay: 'none' })
      },
      runShortcut: (s) => {
        const tab: Tab = s === 'add-expense' ? 'budget' : s === 'new-note' ? 'saved' : 'due'
        if (!tabOn(get().settings, tab)) {
          set({ tab: 'calculate', overlay: 'none', launchAction: null })
          return get().toast(`${tab === 'budget' ? 'Budget' : 'Notes and reminders'} is turned off in Settings > Show in the app`)
        }
        set({ tab, overlay: 'none', launchAction: s === 'due' ? null : s })
      },
      // A calculator opened or closed from a list is not part of any "Use in" chain, and starts at the top.
      setNav: (patch) => set({ nav: { ...get().nav, ...patch, ...('tool' in patch ? { from: [], scroll: 0 } : {}) } }),
      handOffTool: (target, scroll) => set({ nav: handOffTool(get().nav, target, scroll) }),
      closeTool: () => set({ nav: closeTool(get().nav) }),
      showCard: (id, from) =>
        set(
          id === null
            ? { openCard: null, openCardFrom: null }
            : tabOn(get().settings, 'saved')
              ? { openCard: id, openCardFrom: from ?? null, tab: 'saved', overlay: 'none' }
              : { openCard: null, openCardFrom: null, tab: 'calculate', overlay: 'none' },
        ),
      showDueCard: (r) =>
        set(r === null ? { dueCard: null } : tabOn(get().settings, 'due') ? { dueCard: r, tab: 'due', overlay: 'none' } : { dueCard: null, tab: 'calculate', overlay: 'none' }),
      setChecklist: (cardId, on) => {
        const { cards, settings } = get()
        const card = cards.find((c) => c.id === cardId && c.deletedAt === null && c.kind === 'tape')
        if (!card) return
        const opts = { system: settings.numberSystem, decimals: settings.decimals }
        set({ cards: cards.map((c) => (c.id === cardId ? { ...c, ...(on ? { checklist: true } : { checklist: undefined }), summary: listSummary(c.lines, on, opts), updatedAt: deps.now() } : c)) })
      },
      setOverlay: (overlay) => set({ overlay }),
      setPanel: (panel) => set({ panel: get().panel === panel ? 'none' : panel }),

      showNotice: (text, tone = 'info') => set({ notice: { id: nextId(), text, tone } }),
      clearNotice: (id) => {
        if (get().notice?.id === id) set({ notice: null })
      },
      toast: (text) => set({ snack: { id: nextId(), text, canUndo: false } }),

      showLinkSnack: (text, link) => set({ snack: { id: nextId(), text, canUndo: false, link } }),

      dismissSnack: (id) => {
        if (get().snack?.id === id) set({ snack: null })
      },

      restore: (data) =>
        set({
          ...(tabOn(data.settings, get().tab) ? {} : { tab: 'calculate' as const, openCard: null, openCardFrom: null, dueCard: null, payAsk: null }),
          input: data.input,
          selection: null,
          undoStack: [],
          history: data.history,
          cards: data.cards,
          reminders: data.reminders,
          memory: data.memory,
          settings: data.settings,
          budget: data.budget,
          portfolio: data.portfolio ?? [],
          drafts: data.drafts ?? {},
          snack: null,
          notice: null,
          lastExpression: null,
        }),

      snapshot: () => {
        const { input, history, cards, reminders, memory, settings, budget, portfolio, drafts } = get()
        return { schemaVersion: initial.schemaVersion, input, history, cards, reminders, memory, settings, budget, ...(portfolio.length > 0 ? { portfolio } : {}), ...(Object.keys(drafts).length > 0 ? { drafts } : {}) }
      },
    }
  })
}

export { INITIAL_INPUT }
