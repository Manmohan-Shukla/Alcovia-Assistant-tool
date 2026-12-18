
import type { AuthorizedCaller } from "../types/caller.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ToolName } from "../types/tools.js";

import type {
  ListStudentsArgs,
  GetRoadmapArgs,
  ListSessionsArgs,
  GetProgressArgs,
  SearchFAQsArgs,
} from "../schemas/tools.schema.js";

import { listStudents } from "../services/students.service.js";
import { getRoadmap } from "../services/roadmap.service.js";
import { listSessions } from "../services/sessions.service.js";
import { getProgress } from "../services/progress.service.js";
import { searchFAQs } from "../services/faq.service.js";

import { invalidRequest, notFound } from "../utils/errors.js";

export interface ToolContext {
  repository: DataRepository;
  caller: AuthorizedCaller;
}

export function executeTool(
  toolName: ToolName,
  context: ToolContext,
  args: unknown
): unknown {
  const { repository, caller } = context;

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
    case "escalate_to_coach":
    case "log_feedback":
      return invalidRequest(
        "This action tool is not implemented yet."
      );

    default:
      return notFound("Unknown tool.");
  }
}
