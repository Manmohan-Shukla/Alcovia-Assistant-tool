
import type { AuthorizedCaller } from "../types/caller.js";
import type { GetRoadmapArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";

import { AuthorizationService } from "./authorization.service.js";
import { serializeRoadmap } from "../utils/serializers.js";
import { notFound } from "../utils/errors.js";

export function getRoadmap(
  repository: DataRepository,
  caller: AuthorizedCaller,
  args: GetRoadmapArgs
) {
  const auth = new AuthorizationService(repository);

  const student = auth.requireStudentAccess(
    caller,
    args.student_id
  );

  const roadmap = repository.getRoadmap(
    student.student_id
  );

  if (!roadmap) {
    notFound("No roadmap is available for this student.");
  }

  return serializeRoadmap(roadmap);
}
