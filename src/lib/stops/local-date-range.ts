import type { UtcDateTime } from "./types";

export type UtcDateRange = {
  from: UtcDateTime;
  to: UtcDateTime;
};

export function isValidLocalDate(value: string | null): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function localDateString(date: Date): string {
  const year = date.getFullYear().toString().padStart(4, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftLocalDate(value: string, days: number): string {
  if (!isValidLocalDate(value)) {
    throw new RangeError("A valid local date is required");
  }

  const [year, month, day] = value.split("-").map(Number);
  return localDateString(new Date(year, month - 1, day + days));
}

function localMidnightAsUtc(value: string): UtcDateTime {
  if (!isValidLocalDate(value)) {
    throw new RangeError("A valid local date is required");
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toISOString();
}

export function localDateRangeToUtc(
  fromDate: string,
  toDate: string,
): UtcDateRange {
  return {
    from: localMidnightAsUtc(fromDate),
    to: localMidnightAsUtc(shiftLocalDate(toDate, 1)),
  };
}

export function localDateTimeInputValue(date: Date): string {
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
}
