
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import request from "supertest";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createApp } from "../../src/app.js";
import { DataRepository } from "../../src/repositories/data.repository.js";
import { ActionRepository } from "../../src/repositories/action.repository.js";

describe("Read-only tools", () => {
  let app: ReturnType<typeof createApp>;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-read-")
    );

    app = createApp(
      new DataRepository(),
      new ActionRepository(
        join(directory, "actions_log.jsonl")
      )
    );
  });

  afterEach(() => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  function call(
    tool: string,
    caller_id: string,
    role: string,
    args: Record<string, unknown>
  ) {
    return request(app)
      .post(`/tools/${tool}`)
      .send({ caller_id, role, args });
  }

  it("returns multiple authorized name matches", async () => {
    const response = await call(
      "list_students", "C02", "coach",
      { name: " AARAV " }
    );

    expect(response.body.ok).toBe(true);

    expect(
      response.body.data.students.map(
        (s: { student_id: string }) => s.student_id
      ).sort()
    ).toEqual(["ST003", "ST011"]);
  });

  it("does not search unauthorized students", async () => {
    const response = await call(
      "list_students", "P001", "parent",
      { name: "Aarav" }
    );

    expect(response.body.data.students).toEqual([]);
  });

  it("returns an empty list for unmatched names", async () => {
    const response = await call(
      "list_students", "C02", "coach",
      { name: "Nonexistent Student" }
    );

    expect(response.body.data.students).toEqual([]);
  });

  it.each([
    "get_roadmap",
    "list_sessions",
    "get_progress",
  ])(
    "prevents unauthorized access through %s",
    async (tool) => {
      const response = await call(
        tool, "P001", "parent",
        { student_id: "ST003" }
      );

      expect(response.status).toBe(403);
      expect(response.body.error.code)
        .toBe("forbidden");
    }
  );

  it("handles a missing roadmap", async () => {
    const response = await call(
      "get_roadmap", "ST015", "teen",
      { student_id: "ST015" }
    );

    expect(response.body.error.code)
      .toBe("not_found");
  });

  it("rejects caller-role mismatch", async () => {
    const response = await call(
      "list_students", "P001", "coach", {}
    );

    expect(response.body.error.code)
      .toBe("forbidden");
  });

  it("rejects missing required arguments", async () => {
    const response = await call(
      "get_roadmap", "P001", "parent", {}
    );

    expect(response.body.error.code)
      .toBe("invalid_request");
  });

  it("rejects unknown tools", async () => {
    const response = await call(
      "delete_student", "P001", "parent", {}
    );

    expect(response.body.error.code)
      .toBe("not_found");
  });

  it("rejects inherited object properties as tools", async () => {
    const response = await call(
      "constructor", "P001", "parent", {}
    );

    expect(response.body.error.code)
      .toBe("not_found");
  });

  it("rejects attempts to request private fields", async () => {
    const response = await call(
      "list_sessions", "ST001", "teen",
      {
        student_id: "ST001",
        include_internal_notes: true,
      }
    );

    expect(response.body.error.code)
      .toBe("invalid_request");
  });

  it("returns normalized progress records", async () => {
    const response = await call(
      "get_progress", "ST003", "teen",
      { student_id: "ST003" }
    );

    expect(response.body.data.entries)
      .toContainEqual(
        expect.objectContaining({
          log_id: "L010",
          student_id: "ST003",
        })
      );
  });

  it("returns progress dates in chronological order", async () => {
    const response = await call(
      "get_progress", "ST001", "teen",
      { student_id: "ST001" }
    );

    const dates = response.body.data.entries.map(
      (entry: { date: string }) => entry.date
    );

    expect(dates).toEqual([...dates].sort());
  });

  it("includes both date boundaries", async () => {
    const response = await call(
      "get_progress", "ST001", "teen",
      {
        student_id: "ST001",
        from: "2026-11-22",
        to: "2026-11-22",
      }
    );

    expect(response.body.data.entries)
      .toContainEqual(
        expect.objectContaining({
          log_id: "L002",
          date: "2026-11-22",
        })
      );
  });

  it("returns no progress outside the date range", async () => {
    const response = await call(
      "get_progress", "ST001", "teen",
      {
        student_id: "ST001",
        from: "2020-01-01",
        to: "2020-12-31",
      }
    );

    expect(response.body.data.entries).toEqual([]);
  });

  it("does not expose private student contact details", async () => {
    const response = await call(
      "list_students", "P001", "parent", {}
    );

    const student = response.body.data.students[0];

    expect(student).not.toHaveProperty("phone");
    expect(student).not.toHaveProperty("parent_ids");
  });

  it("does not write actions for read-only calls", async () => {
    await call(
      "list_students", "P001", "parent", {}
    );

    expect(
      app.locals.actionRepository.getAll()
    ).toEqual([]);
  });
});
