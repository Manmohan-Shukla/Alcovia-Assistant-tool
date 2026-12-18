
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ActionRepository } from "../../src/repositories/action.repository.js";

describe("Action repository", () => {
  let directory: string;
  let repository: ActionRepository;

  const action = {
    tool: "log_feedback" as const,
    caller_id: "P001",
    role: "parent" as const,
    student_id: "ST001",
    args: {
      text: "Helpful session",
    },
    result: {
      feedback_id: "FB-001",
      student_id: "ST001",
    },
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "alcovia-"));

    repository = new ActionRepository(
      join(directory, "actions_log.jsonl")
    );
  });

  afterEach(() => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  it("starts with an empty action log", () => {
    expect(repository.getAll()).toEqual([]);
  });

  it("appends and retrieves successful action records", () => {
    const record = repository.append(action);

    expect(repository.getAll()).toEqual([record]);
  });

  it("generates unique action IDs", () => {
    const first = repository.append(action);
    const second = repository.append(action);

    expect(first.action_id).not.toBe(second.action_id);
  });

  it("uses the fixed application timestamp", () => {
    const record = repository.append(action);

    expect(record.timestamp).toBe(
      "2026-12-21T10:00:00.000+05:30"
    );
  });

  it("filters actions by student", () => {
    repository.append(action);

    expect(repository.getByStudent("ST001")).toHaveLength(1);
    expect(repository.getByStudent("ST002")).toHaveLength(0);
  });

  it("clears the action log", () => {
    repository.append(action);
    repository.clear();

    expect(repository.getAll()).toEqual([]);
  });
});
