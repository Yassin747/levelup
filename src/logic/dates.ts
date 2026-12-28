/** The date on the phone's own calendar, as YYYY-MM-DD. */
export function localDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return localDate(new Date(year!, month! - 1, day! + days));
}

/** Counts days, so two dates can be subtracted. */
export const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/** Which week a day is in, counting from Sunday. */
export const weekNumber = (date: string) => Math.floor((dayNumber(date) + 4) / 7);

/** True only for a real calendar date written as YYYY-MM-DD. */
export const isDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && addDays(text, 0) === text;
