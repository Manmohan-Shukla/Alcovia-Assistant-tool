
import { describe, it, expect } from "vitest";

import {
  parseDateTime,
  compareDateTimes,
  hoursBetween,
  intervalsOverlap,
} from "../../src/utils/datetime.js";

import {
  now,
  today,
  currentMonth,
} from "../../src/config/clock.js";

describe("Deterministic datetime handling", () => {
  it("uses the supplied application clock", () => {
    expect(now().toISO()).toBe(
      "2026-12-21T10:00:00.000+05:30"
    );
  });

  it("returns the correct application date", () => {
    expect(today()).toBe("2026-12-21");
  });

  it("returns the correct application month", () => {
    expect(currentMonth()).toBe("2026-12");
  });

  it("compares UTC and IST timestamps correctly", () => {
    expect(
      compareDateTimes(
        "2026-12-21T06:00:00Z",
        "2026-12-21T11:30:00+05:30"
      )
    ).toBe(0);
  });

  it("calculates notice periods correctly", () => {
    expect(
      hoursBetween(
        "2026-12-21T10:00:00+05:30",
        "2026-12-21T22:00:00+05:30"
      )
    ).toBe(12);
  });

  it("rejects invalid datetimes", () => {
    expect(() => parseDateTime("invalid")).toThrow();
  });

  it("rejects timezone-less datetimes", () => {
    expect(() =>
      parseDateTime("2026-12-21T10:00:00")
    ).toThrow();
  });

  it("detects overlapping sessions", () => {
    expect(
      intervalsOverlap(
        "2026-12-22T16:00:00+05:30",
        45,
        "2026-12-22T16:30:00+05:30",
        45
      )
    ).toBe(true);
  });

  it("allows adjacent sessions", () => {
    expect(
      intervalsOverlap(
        "2026-12-22T16:00:00+05:30",
        45,
        "2026-12-22T16:45:00+05:30",
        45
      )
    ).toBe(false);
  });
});
