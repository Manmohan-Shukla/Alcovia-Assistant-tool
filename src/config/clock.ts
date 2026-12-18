
import { DateTime } from "luxon";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Metadata } from "../types/entities.js";

const metaPath = resolve(process.cwd(), "data", "meta.json");

const meta = JSON.parse(
  readFileSync(metaPath, "utf-8")
) as Metadata;

export const APP_TIMEZONE = meta.timezone;

const fixedNow = DateTime.fromISO(meta.now, {
  setZone: true,
}).setZone(APP_TIMEZONE);

if (!fixedNow.isValid) {
  throw new Error("Invalid application clock configuration.");
}

export function now(): DateTime {
  return fixedNow;
}

export function nowISO(): string {
  return fixedNow.toISO()!;
}

export function today(): string {
  return fixedNow.toISODate()!;
}

export function currentMonth(): string {
  return fixedNow.toFormat("yyyy-MM");
}
