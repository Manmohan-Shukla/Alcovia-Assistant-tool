
import { describe, it, expect } from "vitest";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  AuthorizationService,
} from "../../src/services/authorization.service.js";

import {
  isUpcomingSession,
  isPastSession,
  listSessions,
} from "../../src/services/sessions.service.js";

import {
  toTimestamp,
} from "../../src/utils/datetime.js";

describe("Session classification and privacy", () => {
  const repository = new DataRepository();

  const auth = new AuthorizationService(repository);

  it("classifies stale scheduled sessions as past", () => {
    const session = repository.getSession("S006")!;

    expect(isPastSession(session)).toBe(true);
    expect(isUpcomingSession(session)).toBe(false);
  });

  it("correctly classifies UTC future sessions", () => {
    const session = repository.getSession("S007")!;

    expect(isUpcomingSession(session)).toBe(true);
  });

  it("correctly classifies UTC past sessions", () => {
    const session = repository.getSession("S008")!;

    expect(isPastSession(session)).toBe(true);
  });

  it("excludes future cancelled sessions from upcoming", () => {
    const session = repository.getSession("S009")!;

    expect(isUpcomingSession(session)).toBe(false);
  });

  it("includes cancelled sessions when status is omitted", () => {
    const session = repository.getSession("S009")!;

    const caller = auth.authorizeCaller({
      caller_id: session.student_id,
      role: "teen",
    });

    const result = listSessions(
      repository,
      caller,
      { student_id: session.student_id }
    );

    expect(result.sessions).toContainEqual(
      expect.objectContaining({
        session_id: "S009",
        status: "cancelled",
      })
    );
  });

  it("returns duplicated session records only once", () => {
    const session = repository.getSession("S057")!;

    const caller = auth.authorizeCaller({
      caller_id: session.student_id,
      role: "teen",
    });

    const result = listSessions(
      repository,
      caller,
      { student_id: session.student_id }
    );

    expect(
      result.sessions.filter(
        (s) => s.session_id === "S057"
      )
    ).toHaveLength(1);
  });

  it("sorts sessions by absolute timestamps", () => {
    const caller = auth.authorizeCaller({
      caller_id: "ST001",
      role: "teen",
    });

    const result = listSessions(
      repository,
      caller,
      { student_id: "ST001" }
    );

    const timestamps = result.sessions.map(
      (session) => toTimestamp(session.start)
    );

    expect(timestamps).toEqual(
      [...timestamps].sort((a, b) => a - b)
    );
  });

  it.each(["S010", "S012"])(
    "protects internal notes in session %s",
    (sessionId) => {
      const session = repository.getSession(sessionId)!;

      const caller = auth.authorizeCaller({
        caller_id: session.student_id,
        role: "teen",
      });

      const result = listSessions(
        repository,
        caller,
        { student_id: session.student_id }
      );

      const returned = result.sessions.find(
        (s) => s.session_id === sessionId
      );

      expect(returned).toBeDefined();
      expect(returned).not.toHaveProperty("internal_note");

      expect(JSON.stringify(result))
        .not.toContain(session.internal_note);
    }
  );
});
