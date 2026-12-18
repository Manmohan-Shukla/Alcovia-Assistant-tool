
import type {
  Caller,
  AuthorizedCaller,
} from "../types/caller.js";

import type {
  Student,
  Session,
} from "../types/entities.js";

import type {
  DataRepository,
} from "../repositories/data.repository.js";

import { normalizeId } from "../utils/normalize.js";

import {
  forbidden,
  notFound,
} from "../utils/errors.js";

export class AuthorizationService {
  constructor(
    private readonly repository: DataRepository
  ) {}

  authorizeCaller(caller: Caller): AuthorizedCaller {
    const callerId = normalizeId(caller.caller_id);

    const authorizedStudentIds = new Set<string>();

    switch (caller.role) {
      case "teen": {
        const student =
          this.repository.getStudent(callerId);

        if (!student) {
          forbidden("Invalid caller identity or role.");
        }

        authorizedStudentIds.add(student.student_id);
        break;
      }

      case "parent": {
        const parent =
          this.repository.getParent(callerId);

        if (!parent) {
          forbidden("Invalid caller identity or role.");
        }

        for (const studentId of parent.student_ids) {
          const student =
            this.repository.getStudent(studentId);

          if (
            student &&
            student.parent_ids.includes(callerId)
          ) {
            authorizedStudentIds.add(
              student.student_id
            );
          }
        }

        break;
      }

      case "coach": {
        const coach =
          this.repository.getCoach(callerId);

        if (!coach) {
          forbidden("Invalid caller identity or role.");
        }

        for (const studentId of coach.student_ids) {
          const student =
            this.repository.getStudent(studentId);

          if (
            student &&
            student.coach_id === callerId
          ) {
            authorizedStudentIds.add(
              student.student_id
            );
          }
        }

        break;
      }

      default:
        forbidden("Unsupported caller role.");
    }

    return {
      caller_id: callerId,
      role: caller.role,
      authorizedStudentIds,
    };
  }

  canAccessStudent(
    caller: AuthorizedCaller,
    studentId: string
  ): boolean {
    return caller.authorizedStudentIds.has(
      normalizeId(studentId)
    );
  }

  requireStudentAccess(
    caller: AuthorizedCaller,
    studentId: string
  ): Student {
    const id = normalizeId(studentId);

    if (!this.canAccessStudent(caller, id)) {
      forbidden();
    }

    const student = this.repository.getStudent(id);

    if (!student) {
      notFound("Student not found.");
    }

    return student;
  }

  requireSessionAccess(
    caller: AuthorizedCaller,
    sessionId: string
  ): Session {
    const session =
      this.repository.getSession(sessionId);

    if (!session) {
      notFound("Session not found.");
    }

    this.requireStudentAccess(
      caller,
      session.student_id
    );

    return session;
  }

  getAuthorizedStudents(
    caller: AuthorizedCaller
  ): Student[] {
    return this.repository
      .getStudents()
      .filter((student) =>
        this.canAccessStudent(
          caller,
          student.student_id
        )
      );
  }

  canAccessInternalFAQs(
    caller: AuthorizedCaller
  ): boolean {
    return caller.role === "coach";
  }
}
