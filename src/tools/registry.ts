
import type { AuthorizedCaller } from "../types/caller.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";
import type { ToolName } from "../types/tools.js";

import type {
  ListStudentsArgs,
  GetRoadmapArgs,
  ListSessionsArgs,
  GetProgressArgs,
  SearchFAQsArgs,
  RescheduleSessionArgs,
  EscalateToCoachArgs,
  LogFeedbackArgs,
} from "../schemas/tools.schema.js";

import { listStudents } from "../services/students.service.js";
import { getRoadmap } from "../services/roadmap.service.js";
import { listSessions } from "../services/sessions.service.js";
import { getProgress } from "../services/progress.service.js";
import { searchFAQs } from "../services/faq.service.js";

import { rescheduleSession } from "../services/reschedule.service.js";
import { escalateToCoach } from "../services/escalation.service.js";
import { logFeedback } from "../services/feedback.service.js";

import { notFound } from "../utils/errors.js";

export interface ToolContext {
  repository: DataRepository;
  actions: ActionRepository;
  caller: AuthorizedCaller;
}

export function isActionTool(
  toolName: ToolName
): boolean {
  return (
    toolName === "reschedule_session" ||
    toolName === "escalate_to_coach" ||
    toolName === "log_feedback"
  );
}

export function executeTool(
  toolName: ToolName,
  context: ToolContext,
  args: unknown
): unknown {
  const {
    repository,
    actions,
    caller,
  } = context;

  switch (toolName) {
    case "list_students":
      return listStudents(
        repository,
        caller,
        args as ListStudentsArgs
      );

    case "get_roadmap":
      return getRoadmap(
        repository,
        caller,
        args as GetRoadmapArgs
      );

    case "list_sessions":
      return listSessions(
        repository,
        caller,
        args as ListSessionsArgs
      );

    case "get_progress":
      return getProgress(
        repository,
        caller,
        args as GetProgressArgs
      );

    case "search_faqs":
      return searchFAQs(
        repository,
        caller,
        args as SearchFAQsArgs
      );

    case "reschedule_session":
      return rescheduleSession(
        repository,
        actions,
        caller,
        args as RescheduleSessionArgs
      );

    case "escalate_to_coach":
      return escalateToCoach(
        repository,
        actions,
        caller,
        args as EscalateToCoachArgs
      );

    case "log_feedback":
      return logFeedback(
        repository,
        actions,
        caller,
        args as LogFeedbackArgs
      );

    default:
      return notFound("Unknown tool.");
  }
}
