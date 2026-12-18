
import {
  describe,
  it,
  expect,
  beforeEach,
} from "vitest";

import { DataRepository } from "../../src/repositories/data.repository.js";

describe("Dataset repository", () => {
  let repository: DataRepository;

  beforeEach(() => {
    repository = new DataRepository();
  });

  it("loads the expected number of unique records", () => {
    expect(repository.getStats()).toEqual({
      students: 15,
      parents: 15,
      coaches: 3,
      roadmaps: 14,
      sessions: 68,
      progressLogs: 57,
      faqs: 24,
    });
  });

  it("deduplicates session S057", () => {
    const sessions = repository.getSessions().filter(
      (s) => s.session_id === "S057"
    );

    expect(sessions).toHaveLength(1);
  });

  it("normalizes inconsistent student IDs", () => {
    const entries = repository.getProgressByStudent("ST003");

    expect(entries).toContainEqual(
      expect.objectContaining({
        log_id: "L010",
        student_id: "ST003",
      })
    );
  });

  it("normalizes inconsistent progress dates", () => {
    const entries = repository.getProgressByStudent("ST002");

    expect(entries).toContainEqual(
      expect.objectContaining({
        log_id: "L006",
        date: "2026-12-17",
      })
    );
  });

  it("preserves multiple children for one parent", () => {
    expect(repository.getParent("P004")?.student_ids)
      .toEqual(["ST005", "ST006"]);
  });

  it("preserves multiple parents for one student", () => {
    expect(repository.getStudent("ST008")?.parent_ids)
      .toEqual(expect.arrayContaining(["P006", "P007"]));
  });

  it("handles missing roadmaps without inventing data", () => {
    expect(repository.getRoadmap("ST015")).toBeUndefined();
  });

  it("preserves paused student status", () => {
    expect(repository.getStudent("ST013")?.status)
      .toBe("paused");
  });

  it("normalizes empty session summaries to null", () => {
    expect(repository.getSession("S001")?.summary_for_family)
      .toBeNull();
  });

  it("prevents accidental mutation of stored entities", () => {
    const student = repository.getStudent("ST001")!;

    student.name = "Modified Name";

    expect(repository.getStudent("ST001")?.name)
      .toBe("Ishaan Verma");
  });

  it("makes session updates visible to subsequent reads", () => {
    const newStart = "2026-12-28T17:30:00+05:30";

    repository.updateSessionStart("S005", newStart);

    expect(repository.getSession("S005")?.start)
      .toBe(newStart);
  });

  it("restores original session state after reset", () => {
    const original = repository.getSession("S005")?.start;

    repository.updateSessionStart(
      "S005",
      "2026-12-28T17:30:00+05:30"
    );

    repository.reset();

    expect(repository.getSession("S005")?.start)
      .toBe(original);
  });
});
