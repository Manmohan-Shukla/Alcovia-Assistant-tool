
import { DateTime } from "luxon";

export function normalizeId(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeSearchText(value: string): string {
  return normalizeName(value).toLowerCase();
}

export function normalizeDate(value: string): string {
  const input = value.trim();

  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? DateTime.fromISO(input, { zone: "UTC" })
    : DateTime.fromFormat(input, "dd/MM/yyyy", {
        zone: "UTC",
      });

  const result = parsed.toISODate();

  if (!parsed.isValid || result === null) {
    throw new Error(`Invalid dataset date: ${value}`);
  }

  return result;
}

export function uniqueById<T>(
  records: T[],
  getId: (record: T) => string
): T[] {
  const unique = new Map<string, T>();

  for (const record of records) {
    const id = getId(record);
    const existing = unique.get(id);

    if (existing !== undefined) {
      if (JSON.stringify(existing) !== JSON.stringify(record)) {
        throw new Error(`Conflicting duplicate record: ${id}`);
      }

      continue;
    }

    unique.set(id, record);
  }

  return Array.from(unique.values());
}
