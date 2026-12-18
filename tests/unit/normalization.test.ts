
import { describe, it, expect } from "vitest";

import {
  normalizeId,
  normalizeName,
  normalizeSearchText,
  normalizeDate,
  uniqueById,
} from "../../src/utils/normalize.js";

describe("Data normalization", () => {
  it("normalizes lowercase IDs", () => {
    expect(normalizeId("st003")).toBe("ST003");
  });

  it("removes whitespace from IDs", () => {
    expect(normalizeId(" ST005 ")).toBe("ST005");
  });

  it("normalizes name whitespace", () => {
    expect(normalizeName(" aarav   khanna ")).toBe(
      "aarav khanna"
    );
  });

  it("supports case-insensitive name search", () => {
    expect(normalizeSearchText(" AARAV ")).toBe("aarav");
  });

  it("converts Indian date format to ISO", () => {
    expect(normalizeDate("17/12/2026")).toBe(
      "2026-12-17"
    );
  });

  it("preserves valid ISO dates", () => {
    expect(normalizeDate("2026-12-17")).toBe(
      "2026-12-17"
    );
  });

  it("rejects impossible dates", () => {
    expect(() => normalizeDate("31/02/2026")).toThrow();
  });

  it("removes identical duplicate records", () => {
    const records = [
      { id: "S057", value: 1 },
      { id: "S057", value: 1 },
    ];

    expect(uniqueById(records, (r) => r.id)).toHaveLength(1);
  });

  it("rejects conflicting duplicate records", () => {
    const records = [
      { id: "S057", value: 1 },
      { id: "S057", value: 2 },
    ];

    expect(() =>
      uniqueById(records, (r) => r.id)
    ).toThrow();
  });
});
