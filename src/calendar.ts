import { ensure, instant } from "./shared";
const MINUTE = 60_000,
  DAY = 86_400_000,
  OFFSET = 330 * MINUTE;
export const CALENDAR =
  "Mon–Fri, 09:00–18:00 Asia/Kolkata; no holiday exclusions";
function dayStart(at: number) {
  return Math.floor((at + OFFSET) / DAY) * DAY - OFFSET;
}
function weekday(day: number) {
  const d = new Date(day + OFFSET).getUTCDay();
  return d !== 0 && d !== 6;
}
export function businessMinutes(start: string, end: string): number {
  const a = Date.parse(instant(start)),
    b = Date.parse(instant(end));
  ensure(b >= a, "Clock cannot move backwards");
  let total = 0;
  for (let day = dayStart(a); day <= b; day += DAY) {
    if (weekday(day))
      total +=
        Math.max(
          0,
          Math.min(b, day + 18 * 60 * MINUTE) -
            Math.max(a, day + 9 * 60 * MINUTE),
        ) / MINUTE;
  }
  return total;
}
export function addBusinessMinutes(start: string, minutes: number): string {
  let cursor = Date.parse(instant(start));
  ensure(
    Number.isFinite(minutes) && minutes >= 0 && minutes <= 1_000_000,
    "Invalid business-time allowance",
  );
  if (minutes === 0) return start;
  for (let guard = 0; guard < 5000; guard++) {
    const day = dayStart(cursor),
      open = day + 9 * 60 * MINUTE,
      close = day + 18 * 60 * MINUTE;
    if (!weekday(day) || cursor >= close) {
      cursor = day + DAY + 9 * 60 * MINUTE;
      continue;
    }
    cursor = Math.max(cursor, open);
    const available = (close - cursor) / MINUTE;
    if (minutes <= available)
      return instant(new Date(cursor + minutes * MINUTE).toISOString());
    minutes -= available;
    cursor = day + DAY + 9 * 60 * MINUTE;
  }
  throw new Error("Business calendar range exceeded");
}
