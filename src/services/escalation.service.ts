
import { randomUUID } from "node:crypto";

import type { AuthorizedCaller } from "../types/caller.js";
import type { EscalateToCoachArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";

import { AuthorizationService } from "./authorization.service.js";
import { notFound } from "../utils/errors.js";

export function escalateToCoach(
  repository: DataRepository,
  actions: ActionRepository,
  caller: AuthorizedCaller,
  args: EscalateToCoachArgs
) {
  const auth = new AuthorizationService(repository);

  const student = auth.requireStudentAccess(
    caller,
    args.student_id
  );

  const coach = repository.getCoach(
    student.coach_id
  );

  if (
    !coach ||
    !coach.student_ids.includes(student.student_id)
  ) {
    notFound(
      "No verified coach assignment is available for this student."
    );
  }

  const task = {
    task_id: `T-${randomUUID()}`,
    student_id: student.student_id,
    coach_id: coach.coach_id,
    reason: args.reason,
  };

  const result = { task };

  actions.append({
    tool: "escalate_to_coach",
    caller_id: caller.caller_id,
    role: caller.role,
    student_id: student.student_id,
    args: {
      student_id: student.student_id,
      reason: args.reason,
      summary: args.summary,
    },
    result,
  });

  return result;
}
