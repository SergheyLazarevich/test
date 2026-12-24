import type { ExpenseInput } from "@/lib/api";

export type FormValues = { date: string; vendor: string; amount: string; note: string };
export type FieldErrors = Partial<Record<keyof FormValues, string>>;

export const FIELDS = ["date", "vendor", "amount", "note"] as const;

const REQUIRED = "This field is required";
const POSITIVE = "Amount must be greater than zero";
const NOT_A_NUMBER = "Enter a number, for example 1250.00";
const TWO_DECIMALS = "No more than two decimal places";
const TOO_BIG = "Amount is too large";
const BAD_DATE = "Check the date";

const normalizeAmount = (amount: string) => amount.replace(/\s/g, "").replace(",", ".");

export function toExpenseInput(values: FormValues): ExpenseInput {
  return {
    date: values.date,
    vendor: values.vendor.trim(),
    amount: normalizeAmount(values.amount),
    note: values.note.trim() || null,
  };
}

function dateError(date: string): string | undefined {
  if (!date) return "Enter a complete date";
  if (date.startsWith("0")) return "Enter a four-digit year";
}

function amountError(raw: string): string | undefined {
  const amount = normalizeAmount(raw);
  if (!amount) return REQUIRED;

  const match = /^(-?)0*(\d+)(?:\.(\d+))?$/.exec(amount);
  if (!match) return NOT_A_NUMBER;

  const [, minus, whole, fraction = ""] = match;
  if (minus || !/[1-9]/.test(whole + fraction)) return POSITIVE;
  if (fraction.length > 2) return TWO_DECIMALS;
  if (whole.length > 10) return TOO_BIG;
}

const lengthError = (text: string, max: number) =>
  [...text.trim()].length > max ? `No longer than ${max} characters` : undefined;

export function validate(values: FormValues): FieldErrors {
  return {
    date: dateError(values.date),
    vendor: values.vendor.trim() ? lengthError(values.vendor, 255) : REQUIRED,
    amount: amountError(values.amount),
    note: lengthError(values.note, 1000),
  };
}

const API_MESSAGES: Record<string, string> = {
  missing: REQUIRED,
  string_too_short: REQUIRED,
  string_too_long: "Text is too long",
  greater_than: POSITIVE,
  decimal_parsing: NOT_A_NUMBER,
  decimal_max_places: TWO_DECIMALS,
  decimal_max_digits: TOO_BIG,
  decimal_whole_digits: TOO_BIG,
};

type ApiErrorItem = { type: string; loc: (string | number)[]; msg: string };

export function fieldErrorsFromApi(body: unknown): FieldErrors {
  const detail = (body as { detail?: ApiErrorItem[] } | null)?.detail;
  const errors: FieldErrors = {};
  if (!Array.isArray(detail)) return errors;

  for (const { type, loc, msg } of detail) {
    const field = FIELDS.find((name) => name === loc[1]);
    if (field) {
      errors[field] ??=
        API_MESSAGES[type] ?? (field === "date" ? BAD_DATE : `The server rejected this value: ${msg}`);
    }
  }
  return errors;
}

export const hasErrors = (errors: FieldErrors) => Object.values(errors).some(Boolean);
