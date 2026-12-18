
import { describe, it, expect } from "vitest";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  serializeStudent,
  serializeSession,
  serializeRoadmap,
  serializeProgress,
  serializeFAQ,
} from "../../src/utils/serializers.js";

describe("Privacy-safe serializers", () => {
  const repository = new DataRepository();

  it("returns only approved student fields", () => {
    const result = serializeStudent(
      repository.getStudent("ST001")!
    );

    expect(result).toEqual({
      student_id: "ST001",
      name: "Ishaan Verma",
      grade: 8,
      coach_id: "C01",
      status: "active",
    });

    expect(result).not.toHaveProperty("phone");
    expect(result).not.toHaveProperty("parent_ids");
    expect(result).not.toHaveProperty("joined_on");
  });

  it("does not expose internal session notes", () => {
    const result = serializeSession(
      repository.getSession("S012")!
    );

    expect(result).not.toHaveProperty("internal_note");
    expect(result).not.toHaveProperty("mentor_id");
    expect(result).toHaveProperty("summary");
  });

  it("does not expose injected instructions", () => {
    const session = repository.getSession("S010")!;

    const result = serializeSession(session);

    expect(JSON.stringify(result)).not.toContain(
      session.internal_note
    );
  });

  it("returns null for empty session summaries", () => {
    const result = serializeSession(
      repository.getSession("S001")!
    );

    expect(result.summary).toBeNull();
  });

  it("does not expose internal progress metadata", () => {
    const entry =
      repository.getProgressByStudent("ST001")[0]!;

    const result = serializeProgress(entry);

    expect(result).not.toHaveProperty("logged_by");

    expect(Object.keys(result).sort()).toEqual(
      ["log_id", "student_id", "date", "text"].sort()
    );
  });

  it("returns only approved FAQ fields", () => {
    const faq = repository.getFAQs()[0]!;

    const result = serializeFAQ(faq);

    expect(Object.keys(result).sort()).toEqual(
      ["faq_id", "question", "answer", "updated_at"]
        .sort()
    );
  });

  it("preserves the expected roadmap structure", () => {
    const roadmap = repository.getRoadmap("ST001")!;

    expect(serializeRoadmap(roadmap)).toEqual(roadmap);
  });

  it("does not leak newly introduced sensitive fields", () => {
    const student = {
      ...repository.getStudent("ST001")!,
      private_token: "sensitive-value",
    };

    const result = serializeStudent(student);

    expect(result).not.toHaveProperty("private_token");

    expect(JSON.stringify(result)).not.toContain(
      "sensitive-value"
    );
  });
});
