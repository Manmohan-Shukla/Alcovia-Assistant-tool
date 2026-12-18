
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import { DateTime } from "luxon";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DataRepository } from "../../src/repositories/data.repository.js";
import { ActionRepository } from "../../src/repositories/action.repository.js";
import { AuthorizationService } from "../../src/services/authorization.service.js";

import {
  rescheduleSession,
  isWinterBreak,
} from "../../src/services/reschedule.service.js";

import type {
  AuthorizedCaller,
} from "../../src/types/caller.js";

describe("Scheduling business rules", () => {
  let repository: DataRepository;
  let actions: ActionRepository;
  let caller: AuthorizedCaller;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-scheduling-")
    );

    repository = new DataRepository();

    actions = new ActionRepository(
      join(directory, "actions_log.jsonl")
    );

    caller = new AuthorizationService(repository)
      .authorizeCaller({
        caller_id: "P014",
        role: "parent",
      });
  });

  afterEach(() => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  function move(datetime: string) {
    return rescheduleSession(
      repository,
      actions,
      caller,
      {
        session_id: "S005",
        new_datetime: datetime,
      }
    );
  }

  it("accepts exactly 12 hours of notice", () => {
    repository.updateSessionStart(
      "S005",
      "2026-12-21T22:00:00+05:30"
    );

    expect(() =>
      move("2026-12-28T17:30:00+05:30")
    ).not.toThrow();
  });

  it("rejects 11 hours and 59 minutes of notice", () => {
    repository.updateSessionStart(
      "S005",
      "2026-12-21T21:59:00+05:30"
    );

    expect(() =>
      move("2026-12-28T17:30:00+05:30")
    ).toThrow();

    expect(actions.getAll()).toEqual([]);
  });

  it("rejects equivalent times with different offsets", () => {
    repository.updateSessionStart(
      "S005",
      "2026-12-28T17:30:00+05:30"
    );

    expect(() =>
      move("2026-12-28T12:00:00Z")
    ).toThrow();

    expect(actions.getAll()).toEqual([]);
  });

  it("rejects the fourth monthly reschedule", () => {
    for (let i = 0; i < 3; i++) {
      actions.append({
        tool: "reschedule_session",
        caller_id: "ST014",
        role: "teen",
        student_id: "ST014",
        args: {
          session_id: "S005",
        },
        result: {},
      });
    }

    expect(() =>
      move("2026-12-28T17:30:00+05:30")
    ).toThrow(/limit/i);

    expect(actions.getAll()).toHaveLength(3);
  });

  it("does not count feedback toward rescheduling limits", () => {
    for (let i = 0; i < 3; i++) {
      actions.append({
        tool: "log_feedback",
        caller_id: "ST014",
        role: "teen",
        student_id: "ST014",
        args: { text: "Feedback" },
        result: {},
      });
    }

    expect(() =>
      move("2026-12-28T17:30:00+05:30")
    ).not.toThrow();
  });

  it("rejects overlapping student bookings", () => {
    const other = repository
      .getSessionsByStudent("ST014")
      .find((session) =>
        session.session_id !== "S005" &&
        session.status === "scheduled"
      );

    expect(other).toBeDefined();

    const target =
      "2026-12-29T20:00:00+05:30";

    repository.updateSessionStart(
      other!.session_id,
      target
    );

    expect(() => move(target))
      .toThrow(/conflicts/i);

    expect(actions.getAll()).toEqual([]);
  });

  it("rejects overlapping mentor bookings", () => {
    const original =
      repository.getSession("S005")!;

    const other = repository
      .getSessions()
      .find((session) =>
        session.session_id !== "S005" &&
        session.student_id !== original.student_id &&
        session.mentor_id === original.mentor_id &&
        session.status === "scheduled"
      );

    expect(other).toBeDefined();

    const target =
      "2026-12-29T20:00:00+05:30";

    repository.updateSessionStart(
      other!.session_id,
      target
    );

    expect(() => move(target))
      .toThrow(/conflicts/i);

    expect(actions.getAll()).toEqual([]);
  });

  it.each([
    ["2026-12-29T23:59:00+05:30", false],
    ["2026-12-30T00:00:00+05:30", true],
    ["2026-12-31T12:00:00+05:30", true],
    ["2027-01-03T23:59:00+05:30", true],
    ["2027-01-04T00:00:00+05:30", false],
    ["2026-12-29T19:00:00Z", true],
  ] as const)(
    "classifies winter break datetime %s",
    (datetime, expected) => {
      expect(
        isWinterBreak(
          DateTime.fromISO(datetime, {
            setZone: true,
          })
        )
      ).toBe(expected);
    }
  );
});
