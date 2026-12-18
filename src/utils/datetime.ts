
import { DateTime } from "luxon";

export function parseDateTime(value: string): DateTime {
  if (!/(Z|[+-]\d{2}:\d{2})$/i.test(value)) {
    throw new Error("Datetime must include a timezone offset.");
  }

  const parsed = DateTime.fromISO(value, {
    setZone: true,
  });

  if (!parsed.isValid) {
    throw new Error(`Invalid datetime: ${value}`);
  }

  return parsed;
}

export function toTimestamp(value: string): number {
  return parseDateTime(value).toMillis();
}

export function compareDateTimes(
  first: string,
  second: string
): number {
  return toTimestamp(first) - toTimestamp(second);
}

export function hoursBetween(
  first: string,
  second: string
): number {
  return parseDateTime(second)
    .diff(parseDateTime(first), "hours")
    .hours;
}

export function intervalsOverlap(
  firstStart: string,
  firstDuration: number,
  secondStart: string,
  secondDuration: number
): boolean {
  const startA = parseDateTime(firstStart);
  const endA = startA.plus({ minutes: firstDuration });

  const startB = parseDateTime(secondStart);
  const endB = startB.plus({ minutes: secondDuration });

  return (
    startA.toMillis() < endB.toMillis() &&
    startB.toMillis() < endA.toMillis()
  );
}
