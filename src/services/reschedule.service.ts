
import type { DateTime } from "luxon";

import type { AuthorizedCaller } from "../types/caller.js";
import type { RescheduleSessionArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";

import { AuthorizationService } from "./authorization.service.js";

import {
  APP_TIMEZONE,
  now,
  currentMonth,
} from "../config/clock.js";

import {
  RESCHEDULE_POLICY,
  WINTER_BREAK_POLICY,
} from "../config/policies.js";

import {
  parseDateTime,
  intervalsOverlap,
} from "../utils/datetime.js";

import {
  forbidden,
  invalidRequest,
} from "../utils/errors.js";

import { serializeSession } from "../utils/serializers.js";

export function isWinterBreak(
  datetime: DateTime
): boolean {
  const local = datetime.setZone(APP_TIMEZONE);

  return (
    (
      local.month === WINTER_BREAK_POLICY.startMonth &&
      local.day >= WINTER_BREAK_POLICY.startDay
    ) ||
    (
      local.month === WINTER_BREAK_POLICY.endMonth &&
      local.day <= WINTER_BREAK_POLICY.endDay
    )
  );
}

export function rescheduleSession(
  repository: DataRepository,
  actions: ActionRepository,
  caller: AuthorizedCaller,
  args: RescheduleSessionArgs
) {
  const auth = new AuthorizationService(repository);

  // 1. Verify resource authorization.
  const session = auth.requireSessionAccess(
    caller,
    args.session_id
  );

  const student = auth.requireStudentAccess(
    caller,
    session.student_id
  );

  // 2. Verify student programme status.
  if (student.status !== "active") {
    forbidden(
      "Sessions cannot be rescheduled while the programme is paused."
    );
  }

  // 3. Verify session status.
  if (session.status !== "scheduled") {
    invalidRequest(
      "Only scheduled sessions can be rescheduled."
    );
  }

  const currentTime = now();
  const originalStart = parseDateTime(session.start);

  // 4. Reject historical sessions.
  if (
    originalStart.toMillis() <= currentTime.toMillis()
  ) {
    invalidRequest(
      "Past or already-started sessions cannot be rescheduled."
    );
  }

  // 5. Enforce the latest notice policy.
  const noticeHours = originalStart
    .diff(currentTime, "hours")
    .hours;

  if (
    noticeHours < RESCHEDULE_POLICY.minimumNoticeHours
  ) {
    invalidRequest(
      `At least ${RESCHEDULE_POLICY.minimumNoticeHours} hours' notice is required to reschedule.`
    );
  }

  // 6. Parse the proposed datetime.
  let proposedStart: DateTime;

  try {
    proposedStart = parseDateTime(args.new_datetime);
  } catch {
    return invalidRequest(
      "Provide a valid ISO datetime with a timezone offset."
    );
  }

  // 7. Reject past or present proposed times.
  if (
    proposedStart.toMillis() <= currentTime.toMillis()
  ) {
    invalidRequest(
      "The new session time must be in the future."
    );
  }

  // 8. Reject no-op reschedules.
  if (
    proposedStart.toMillis() === originalStart.toMillis()
  ) {
    invalidRequest(
      "The proposed time is identical to the current session time."
    );
  }

  // 9. Enforce winter break.
  const proposedEnd = proposedStart.plus({
    minutes: session.duration_min,
  });

  if (
    isWinterBreak(proposedStart) ||
    isWinterBreak(
      proposedEnd.minus({ milliseconds: 1 })
    )
  ) {
    invalidRequest(
      "Sessions cannot be scheduled during the winter break from 30 December to 3 January."
    );
  }

  // 10. Count successful reschedules this month.
  const monthlyCount = actions
    .getByStudent(student.student_id)
    .filter((action) => {
      if (action.tool !== "reschedule_session") {
        return false;
      }

      const actionMonth = parseDateTime(
        action.timestamp
      )
        .setZone(APP_TIMEZONE)
        .toFormat("yyyy-MM");

      return actionMonth === currentMonth();
    }).length;

  if (
    monthlyCount >= RESCHEDULE_POLICY.maximumPerMonth
  ) {
    invalidRequest(
      `This student has reached the limit of ${RESCHEDULE_POLICY.maximumPerMonth} reschedules per month.`
    );
  }

  // 11. Check student and mentor availability.
  const conflictingSession = repository
    .getSessions()
    .some((other) => {
      if (
        other.session_id === session.session_id ||
        other.status !== "scheduled"
      ) {
        return false;
      }

      const sameStudent =
        other.student_id === session.student_id;

      const sameMentor =
        other.mentor_id === session.mentor_id;

      if (!sameStudent && !sameMentor) {
        return false;
      }

      return intervalsOverlap(
        args.new_datetime,
        session.duration_min,
        other.start,
        other.duration_min
      );
    });

  if (conflictingSession) {
    invalidRequest(
      "The proposed time conflicts with an existing booking."
    );
  }

  // 12. Prepare the safe response.
  const updatedSession = {
    ...session,
    start: args.new_datetime,
  };

  const result = {
    session: serializeSession(updatedSession),
  };

  // 13. Append the successful action.
  actions.append({
    tool: "reschedule_session",
    caller_id: caller.caller_id,
    role: caller.role,
    student_id: student.student_id,
    args: {
      session_id: session.session_id,
      previous_datetime: session.start,
      new_datetime: args.new_datetime,
    },
    result,
  });

  // 14. Commit the validated in-memory change.
  repository.updateSessionStart(
    session.session_id,
    args.new_datetime
  );

  return result;
}
