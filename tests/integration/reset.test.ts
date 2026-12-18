
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import request from "supertest";

import {
  mkdtempSync,
  rmSync,
  readFileSync,
} from "node:fs";

import { tmpdir } from "node:os";
import { join } from "node:path";

import { createApp } from "../../src/app.js";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  ActionRepository,
} from "../../src/repositories/action.repository.js";

describe("Reset endpoint", () => {
  let app: ReturnType<typeof createApp>;
  let repository: DataRepository;
  let actions: ActionRepository;
  let directory: string;
  let logPath: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-reset-")
    );

    logPath = join(
      directory,
      "actions_log.jsonl"
    );

    repository = new DataRepository();
    actions = new ActionRepository(logPath);

    app = createApp(repository, actions);
  });

  afterEach(() => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  function reschedule() {
    return request(app)
      .post("/tools/reschedule_session")
      .send({
        caller_id: "P014",
        role: "parent",
        args: {
          session_id: "S005",
          new_datetime:
            "2026-12-28T17:30:00+05:30",
        },
      });
  }

  function feedback() {
    return request(app)
      .post("/tools/log_feedback")
      .send({
        caller_id: "ST010",
        role: "teen",
        args: {
          student_id: "ST010",
          text: "Testing reset functionality.",
        },
      });
  }

  it("returns a successful reset response", async () => {
    const response = await request(app)
      .post("/reset");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      ok: true,
      data: {
        message:
          "Dataset and action log reset successfully.",
      },
    });
  });

  it("restores original session timestamps", async () => {
    const original =
      repository.getSession("S005")!.start;

    const response = await reschedule();

    expect(response.body.ok).toBe(true);

    expect(repository.getSession("S005")?.start)
      .not.toBe(original);

    const reset = await request(app)
      .post("/reset");

    expect(reset.body.ok).toBe(true);

    expect(repository.getSession("S005")?.start)
      .toBe(original);
  });

  it("clears successful rescheduling records", async () => {
    const response = await reschedule();

    expect(response.body.ok).toBe(true);
    expect(actions.getAll()).toHaveLength(1);

    await request(app).post("/reset");

    expect(actions.getAll()).toEqual([]);
  });

  it("physically empties the action log file", async () => {
    const response = await feedback();

    expect(response.body.ok).toBe(true);

    expect(readFileSync(logPath, "utf-8"))
      .not.toBe("");

    await request(app).post("/reset");

    expect(readFileSync(logPath, "utf-8"))
      .toBe("");
  });

  it("supports repeated resets", async () => {
    for (let i = 0; i < 3; i++) {
      const response = await request(app)
        .post("/reset");

      expect(response.status).toBe(200);
      expect(response.body.ok).toBe(true);
    }

    expect(actions.getAll()).toEqual([]);
  });

  it("allows the same valid reschedule after reset", async () => {
    const first = await reschedule();

    expect(first.body.ok).toBe(true);

    await request(app).post("/reset");

    const second = await reschedule();

    expect(second.body.ok).toBe(true);
    expect(actions.getAll()).toHaveLength(1);
  });

  it("preserves original dataset files", async () => {
    const original = readFileSync(
      "data/sessions.json",
      "utf-8"
    );

    const response = await reschedule();

    expect(response.body.ok).toBe(true);

    await request(app).post("/reset");

    expect(
      readFileSync("data/sessions.json", "utf-8")
    ).toBe(original);
  });

  it("clears feedback records", async () => {
    const response = await feedback();

    expect(response.body.ok).toBe(true);
    expect(actions.getAll()).toHaveLength(1);

    await request(app).post("/reset");

    expect(actions.getAll()).toEqual([]);
  });

  it("restores the original normalized dataset", async () => {
    const originalStats = repository.getStats();
    const originalSessions = repository.getSessions();

    const response = await reschedule();

    expect(response.body.ok).toBe(true);

    await request(app).post("/reset");

    expect(repository.getStats())
      .toEqual(originalStats);

    expect(repository.getSessions())
      .toEqual(originalSessions);
  });

  it("restores the monthly rescheduling allowance", async () => {
    for (let i = 0; i < 3; i++) {
      actions.append({
        tool: "reschedule_session",
        caller_id: "P014",
        role: "parent",
        student_id: "ST014",
        args: {
          session_id: "S005",
        },
        result: {},
      });
    }

    const rejected = await reschedule();

    expect(rejected.body.ok).toBe(false);
    expect(actions.getAll()).toHaveLength(3);

    const reset = await request(app)
      .post("/reset");

    expect(reset.body.ok).toBe(true);

    const accepted = await reschedule();

    expect(accepted.body.ok).toBe(true);
    expect(actions.getAll()).toHaveLength(1);
  });
});
