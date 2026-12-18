
import type { AuthorizedCaller } from "../types/caller.js";
import type { ListStudentsArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";

import { AuthorizationService } from "./authorization.service.js";
import { normalizeSearchText } from "../utils/normalize.js";
import { serializeStudent } from "../utils/serializers.js";

export function listStudents(
  repository: DataRepository,
  caller: AuthorizedCaller,
  args: ListStudentsArgs
) {
  const auth = new AuthorizationService(repository);

  let students = auth.getAuthorizedStudents(caller);

  if (args.name) {
    const query = normalizeSearchText(args.name);

    students = students.filter((student) =>
      normalizeSearchText(student.name).includes(query)
    );
  }

  students.sort((a, b) =>
    a.student_id.localeCompare(b.student_id)
  );

  return {
    students: students.map(serializeStudent),
  };
}
