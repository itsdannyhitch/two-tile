// All daily rotations operate in UTC.
import type { IsoDate } from "./types";

export function todayUtc(): IsoDate {
  return new Date().toISOString().slice(0, 10);
}

export function epochDayIndex(date: IsoDate): number {
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Math.floor(ms / 86_400_000);
}

export function addDays(date: IsoDate, n: number): IsoDate {
  const ms = Date.parse(`${date}T00:00:00Z`) + n * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function isValidDate(date: string): date is IsoDate {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(`${date}T00:00:00Z`));
}

export function nextMidnightUtcMs(): number {
  const now = new Date();
  const next = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  return next - now.getTime();
}
