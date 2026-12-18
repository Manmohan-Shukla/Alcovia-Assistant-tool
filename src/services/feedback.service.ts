
import { randomUUID } from "node:crypto";

import type { AuthorizedCaller } from "../types/caller.js";
import type { LogFeedbackArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";

import { AuthorizationService } from "./authorization.service.js";

export function logFeedback(
  repository: DataRepository,
  actions: ActionRepository,
  caller: AuthorizedCaller,
  args: LogFeedbackArgs
) {
  const auth = new AuthorizationService(repository);

  const student = auth.requireStudentAccess(
    caller,
    args.student_id
  );

  const feedback = {
    feedback_id: `FB-${randomUUID()}`,
    student_id: student.student_id,
  };

  const result = { feedback };

  actions.append({
    tool: "log_feedback",
    caller_id: caller.caller_id,
    role: caller.role,
    student_id: student.student_id,
    args: {
      student_id: student.student_id,
      text: args.text,
    },
    result,
  });

  return result;
}
