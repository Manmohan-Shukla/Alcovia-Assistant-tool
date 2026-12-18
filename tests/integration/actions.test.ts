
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

describe("Action tools", () => {
  let app: ReturnType<typeof createApp>;
  let repository: DataRepository;
  let actions: ActionRepository;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-actions-")
    );

    repository = new DataRepository();

    actions = new ActionRepository(
      join(directory, "actions_log.jsonl")
    );

    app = createApp(repository, actions);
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

  function reschedule(
    datetime: string,
    callerId = "P014"
  ) {
    return call(
      "reschedule_session",
      callerId,
      "parent",
      {
        session_id: "S005",
        new_datetime: datetime,
      }
    );
  }

  it("successfully reschedules the supplied sample session", async () => {
    const response = await reschedule(
      "2026-12-28T17:30:00+05:30"
    );

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      ok: true,
      data: {
        session: {
          session_id: "S005",
          student_id: "ST014",
          type: "mentor_1on1",
          mentor_name: "Nikhil Desai",
          start: "2026-12-28T17:30:00+05:30",
          duration_min: 45,
          status: "scheduled",
          summary: null,
        },
      },
    });

    expect(actions.getAll()).toHaveLength(1);
  });

  it("makes rescheduled time visible to later calls", async () => {
    const newStart =
      "2026-12-28T17:30:00+05:30";

    await reschedule(newStart);

    const response = await call(
      "list_sessions",
      "P014",
      "parent",
      {
        student_id: "ST014",
        status: "upcoming",
      }
    );

    expect(response.body.data.sessions)
      .toContainEqual(
        expect.objectContaining({
          session_id: "S005",
          start: newStart,
        })
      );
  });

  it("rejects unauthorized rescheduling without mutation", async () => {
    const original =
      repository.getSession("S005")?.start;

    const response = await reschedule(
      "2026-12-28T17:30:00+05:30",
      "P001"
    );

    expect(response.body.error.code)
      .toBe("forbidden");

    expect(repository.getSession("S005")?.start)
      .toBe(original);

    expect(actions.getAll()).toEqual([]);
  });

  it.each([
    "2026-12-20T17:30:00+05:30",
    "2026-12-21T10:00:00+05:30",
    "2026-12-30T17:30:00+05:30",
    "2026-12-31T17:30:00+05:30",
    "2027-01-01T17:30:00+05:30",
    "2027-01-03T17:30:00+05:30",
  ])(
    "rejects prohibited datetime %s",
    async (datetime) => {
      const original =
        repository.getSession("S005")?.start;

      const response = await reschedule(datetime);

      expect(response.body.ok).toBe(false);

      expect(repository.getSession("S005")?.start)
        .toBe(original);

      expect(actions.getAll()).toEqual([]);
    }
  );

  it("rejects a no-op reschedule", async () => {
    const original =
      repository.getSession("S005")!.start;

    const response = await reschedule(original);

    expect(response.body.error.code)
      .toBe("invalid_request");

    expect(actions.getAll()).toEqual([]);
  });

  it.each(["S006", "S007", "S008", "S009"])(
    "rejects non-reschedulable session %s",
    async (sessionId) => {
      const session =
        repository.getSession(sessionId)!;

      const response = await call(
        "reschedule_session",
        session.student_id,
        "teen",
        {
          session_id: sessionId,
          new_datetime:
            "2026-12-28T17:30:00+05:30",
        }
      );

      expect(response.body.ok).toBe(false);

      expect(actions.getAll()).toEqual([]);
    }
  );

  it("creates a task for the assigned coach", async () => {
    const response = await call(
      "escalate_to_coach",
      "P009",
      "parent",
      {
        student_id: "ST009",
        reason: "mentor_change",
        summary: "Current timings clash with football.",
      }
    );

    expect(response.body).toEqual({
      ok: true,
      data: {
        task: {
          task_id: expect.any(String),
          student_id: "ST009",
          coach_id: "C02",
          reason: "mentor_change",
        },
      },
    });

    expect(actions.getAll()).toHaveLength(1);
  });

  it("rejects unauthorized escalation", async () => {
    const response = await call(
      "escalate_to_coach",
      "P001",
      "parent",
      {
        student_id: "ST009",
        reason: "mentor_change",
        summary: "Change the mentor.",
      }
    );

    expect(response.body.error.code)
      .toBe("forbidden");

    expect(actions.getAll()).toEqual([]);
  });

  it("generates unique task identifiers", async () => {
    const args = {
      student_id: "ST009",
      reason: "support",
      summary: "Need assistance.",
    };

    const first = await call(
      "escalate_to_coach",
      "P009",
      "parent",
      args
    );

    const second = await call(
      "escalate_to_coach",
      "P009",
      "parent",
      args
    );

    expect(first.body.data.task.task_id)
      .not.toBe(second.body.data.task.task_id);

    expect(actions.getAll()).toHaveLength(2);
  });

  it("records authorized student feedback", async () => {
    const response = await call(
      "log_feedback",
      "ST010",
      "teen",
      {
        student_id: "ST010",
        text: "The workshop was too fast.",
      }
    );

    expect(response.body).toEqual({
      ok: true,
      data: {
        feedback: {
          feedback_id: expect.any(String),
          student_id: "ST010",
        },
      },
    });

    expect(actions.getAll()).toHaveLength(1);

    expect(actions.getAll()[0]?.args.text)
      .toBe("The workshop was too fast.");
  });

  it("rejects feedback for unrelated students", async () => {
    const response = await call(
      "log_feedback",
      "ST001",
      "teen",
      {
        student_id: "ST010",
        text: "Feedback",
      }
    );

    expect(response.body.error.code)
      .toBe("forbidden");

    expect(actions.getAll()).toEqual([]);
  });

  it("rejects empty feedback without logging", async () => {
    const response = await call(
      "log_feedback",
      "ST010",
      "teen",
      {
        student_id: "ST010",
        text: "   ",
      }
    );

    expect(response.body.error.code)
      .toBe("invalid_request");

    expect(actions.getAll()).toEqual([]);
  });

  it("generates unique feedback identifiers", async () => {
    const args = {
      student_id: "ST010",
      text: "Feedback",
    };

    const first = await call(
      "log_feedback", "ST010", "teen", args
    );

    const second = await call(
      "log_feedback", "ST010", "teen", args
    );

    expect(first.body.data.feedback.feedback_id)
      .not.toBe(
        second.body.data.feedback.feedback_id
      );

    expect(actions.getAll()).toHaveLength(2);
  });
});
