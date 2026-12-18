
import type { AuthorizedCaller } from "../types/caller.js";
import type { ListSessionsArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { Session } from "../types/entities.js";

import { AuthorizationService } from "./authorization.service.js";
import { serializeSession } from "../utils/serializers.js";
import { toTimestamp } from "../utils/datetime.js";
import { now } from "../config/clock.js";

export function isUpcomingSession(
  session: Session,
  currentTime = now().toMillis()
): boolean {
  return (
    session.status === "scheduled" &&
    toTimestamp(session.start) >= currentTime
  );
}

export function isPastSession(
  session: Session,
  currentTime = now().toMillis()
): boolean {
  return toTimestamp(session.start) < currentTime;
}

export function listSessions(
  repository: DataRepository,
  caller: AuthorizedCaller,
  args: ListSessionsArgs
) {
  const auth = new AuthorizationService(repository);

  const student = auth.requireStudentAccess(
    caller,
    args.student_id
  );

  let sessions = repository.getSessionsByStudent(
    student.student_id
  );

  const currentTime = now().toMillis();

  if (args.status === "upcoming") {
    sessions = sessions.filter((session) =>
      isUpcomingSession(session, currentTime)
    );
  }

  if (args.status === "past") {
    sessions = sessions.filter((session) =>
      isPastSession(session, currentTime)
    );
  }

  sessions.sort(
    (a, b) =>
      toTimestamp(a.start) - toTimestamp(b.start) ||
      a.session_id.localeCompare(b.session_id)
  );

  return {
    sessions: sessions.map(serializeSession),
  };
}
