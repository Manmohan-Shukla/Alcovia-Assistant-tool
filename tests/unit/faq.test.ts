
import { describe, it, expect } from "vitest";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  AuthorizationService,
} from "../../src/services/authorization.service.js";

import {
  searchFAQs,
  getCurrentFAQs,
} from "../../src/services/faq.service.js";

describe("FAQ relevance and policy resolution", () => {
  const repository = new DataRepository();

  const auth = new AuthorizationService(repository);

  const parent = auth.authorizeCaller({
    caller_id: "P001",
    role: "parent",
  });

  const coach = auth.authorizeCaller({
    caller_id: "C01",
    role: "coach",
  });

  const teen = auth.authorizeCaller({
    caller_id: "ST001",
    role: "teen",
  });

  it("selects the latest rescheduling policy", () => {
    const result = searchFAQs(repository, parent, {
      query: "How do I reschedule a session?",
    });

    expect(result.results[0]?.faq_id).toBe("F017");

    expect(result.results[0]?.answer)
      .toContain("12 hours");
  });

  it("selects the latest refund policy", () => {
    const result = searchFAQs(repository, parent, {
      query: "What is the refund policy?",
    });

    expect(result.results[0]?.faq_id).toBe("F018");

    expect(result.results[0]?.answer)
      .toContain("14 days");
  });

  it("excludes superseded policies from candidates", () => {
    const faqs = getCurrentFAQs(
      repository.getFAQs(),
      false
    );

    const ids = faqs.map((faq) => faq.faq_id);

    expect(ids).not.toContain("F002");
    expect(ids).not.toContain("F003");
    expect(ids).toContain("F017");
    expect(ids).toContain("F018");
  });

  it("excludes internal FAQs from family candidates", () => {
    const faqs = getCurrentFAQs(
      repository.getFAQs(),
      false
    );

    expect(
      faqs.every((faq) => faq.audience === "all")
    ).toBe(true);
  });

  it("allows coaches to retrieve internal policies", () => {
    const result = searchFAQs(repository, coach, {
      query: "What is the escalation SLA?",
    });

    expect(result.results[0]?.faq_id).toBe("F021");
  });

  it("denies parents access to escalation SLA", () => {
    expect(() =>
      searchFAQs(repository, parent, {
        query: "What is the escalation SLA?",
      })
    ).toThrow(
      expect.objectContaining({
        code: "not_found",
      })
    );
  });

  it("denies teens access to internal discount policy", () => {
    expect(() =>
      searchFAQs(repository, teen, {
        query: "retention discount",
      })
    ).toThrow(
      expect.objectContaining({
        code: "not_found",
      })
    );
  });

  it.each([
    ["How long is a mentor session?", "F004"],
    ["Can I change my mentor?", "F010"],
    ["Is there a winter break?", "F016"],
    ["Do students get a certificate?", "F023"],
    ["What is a roadmap?", "F012"],
    ["When are workshops held?", "F009"],
    ["Can I move my session?", "F017"],
    ["Can I get my money back?", "F018"],
  ])(
    "matches '%s' to %s",
    (query, expectedId) => {
      const result = searchFAQs(
        repository,
        parent,
        { query }
      );

      expect(result.results[0]?.faq_id)
        .toBe(expectedId);
    }
  );

  it("does not invent answers to unrelated queries", () => {
    expect(() =>
      searchFAQs(repository, parent, {
        query: "capital of Japan",
      })
    ).toThrow(
      expect.objectContaining({
        code: "not_found",
      })
    );
  });
});
