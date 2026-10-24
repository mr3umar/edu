import { CalendarDate, startOfWeek } from "@internationalized/date";

export function getStartOfCurrentWeek(countryCode: string): Date {
  const locale = `en-${countryCode}`;
  const now = new Date();

  const date = new CalendarDate(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate()
  );

  const start = startOfWeek(date, locale);

  return new Date(start.year, start.month - 1, start.day);
}