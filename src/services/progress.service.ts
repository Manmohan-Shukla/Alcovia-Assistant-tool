
import type { AuthorizedCaller } from "../types/caller.js";
import type { GetProgressArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";

import { AuthorizationService } from "./authorization.service.js";
import { serializeProgress } from "../utils/serializers.js";

export function getProgress(
  repository: DataRepository,
  caller: AuthorizedCaller,
  args: GetProgressArgs
) {
  const auth = new AuthorizationService(repository);

  const student = auth.requireStudentAccess(
    caller,
    args.student_id
  );

  let entries = repository.getProgressByStudent(
    student.student_id
  );

  if (args.from) {
    entries = entries.filter(
      (entry) => entry.date >= args.from!
    );
  }

  if (args.to) {
    entries = entries.filter(
      (entry) => entry.date <= args.to!
    );
  }

  entries.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.log_id.localeCompare(b.log_id)
  );

  return {
    entries: entries.map(serializeProgress),
  };
}
