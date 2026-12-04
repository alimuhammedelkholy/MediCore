const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * The API sends UTC timestamps. SQL Server round trips can drop the trailing "Z",
 * and `new Date('2026-01-01T10:00:00')` would then be read as local time, so add it back.
 */
export function parseUtc(value: string | Date): Date {
  if (value instanceof Date) {
    return value;
  }
  return new Date(HAS_ZONE.test(value) ? value : `${value}Z`);
}

/** Reads "yyyy-MM-dd" as a calendar day in the local zone (no timezone shift). */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isDateOnly(value: string): boolean {
  return DATE_ONLY.test(value);
}

/** Combines the browser-local date and time inputs into the UTC ISO string the API expects. */
export function toUtcIso(date: string, time: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes).toISOString();
}

/** Local "yyyy-MM-dd" for an <input type="date">. */
export function toDateInput(value: string | Date): string {
  const date = parseUtc(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local "HH:mm" for an <input type="time">. */
export function toTimeInput(value: string | Date): string {
  const date = parseUtc(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function todayInput(): string {
  return toDateInput(new Date());
}
