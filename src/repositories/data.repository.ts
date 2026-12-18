
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type {
  Student,
  Parent,
  Coach,
  Roadmap,
  Session,
  ProgressLog,
  FAQ,
  Metadata,
  Dataset,
} from "../types/entities.js";

import {
  normalizeId,
  normalizeName,
  normalizeDate,
  uniqueById,
} from "../utils/normalize.js";

import { parseDateTime } from "../utils/datetime.js";

export class DataRepository {
  private students = new Map<string, Student>();
  private parents = new Map<string, Parent>();
  private coaches = new Map<string, Coach>();
  private roadmaps = new Map<string, Roadmap>();
  private sessions = new Map<string, Session>();
  private progressLogs: ProgressLog[] = [];
  private faqs: FAQ[] = [];

  private meta!: Metadata;

  constructor(
    private readonly dataDir = resolve(process.cwd(), "data")
  ) {
    this.reset();
  }

  private readJSON<T>(filename: string): T {
    const filePath = resolve(this.dataDir, filename);

    return JSON.parse(
      readFileSync(filePath, "utf-8")
    ) as T;
  }

  private loadDataset(): Dataset {
    return {
      students: this.readJSON<Student[]>("students.json"),
      parents: this.readJSON<Parent[]>("parents.json"),
      coaches: this.readJSON<Coach[]>("coaches.json"),
      roadmaps: this.readJSON<Roadmap[]>("roadmaps.json"),
      sessions: this.readJSON<Session[]>("sessions.json"),
      progressLogs: this.readJSON<ProgressLog[]>(
        "progress_logs.json"
      ),
      faqs: this.readJSON<FAQ[]>("faqs.json"),
      meta: this.readJSON<Metadata>("meta.json"),
    };
  }

  reset(): void {
    const data = this.loadDataset();

    const students = data.students.map((student) => ({
      ...student,
      student_id: normalizeId(student.student_id),
      name: normalizeName(student.name),
      coach_id: normalizeId(student.coach_id),
      parent_ids: student.parent_ids.map(normalizeId),
      joined_on: normalizeDate(student.joined_on),
    }));

    const parents = data.parents.map((parent) => ({
      ...parent,
      parent_id: normalizeId(parent.parent_id),
      name: normalizeName(parent.name),
      student_ids: parent.student_ids.map(normalizeId),
    }));

    const coaches = data.coaches.map((coach) => ({
      ...coach,
      coach_id: normalizeId(coach.coach_id),
      name: normalizeName(coach.name),
      student_ids: coach.student_ids.map(normalizeId),
    }));

    const roadmaps = data.roadmaps.map((roadmap) => ({
      ...roadmap,
      student_id: normalizeId(roadmap.student_id),
      updated_at: normalizeDate(roadmap.updated_at),
      goals: roadmap.goals.map((goal) => ({
        ...goal,
        milestones: goal.milestones.map((milestone) => ({
          ...milestone,
          due_date: normalizeDate(milestone.due_date),
        })),
      })),
    }));

    const sessions = data.sessions.map((session) => {
      parseDateTime(session.start);

      return {
        ...session,
        session_id: normalizeId(session.session_id),
        student_id: normalizeId(session.student_id),
        mentor_id: normalizeId(session.mentor_id),
        mentor_name: normalizeName(session.mentor_name),
        summary_for_family:
          session.summary_for_family?.trim() || null,
      };
    });

    const progressLogs = data.progressLogs.map((entry) => ({
      ...entry,
      log_id: normalizeId(entry.log_id),
      student_id: normalizeId(entry.student_id),
      logged_by: normalizeId(entry.logged_by),
      date: normalizeDate(entry.date),
    }));

    const faqs = data.faqs.map((faq) => ({
      ...faq,
      faq_id: normalizeId(faq.faq_id),
      updated_at: normalizeDate(faq.updated_at),
    }));

    // Prepare complete replacement state before mutation.

    const nextStudents = new Map(
      uniqueById(students, (s) => s.student_id)
        .map((s) => [s.student_id, s])
    );

    const nextParents = new Map(
      uniqueById(parents, (p) => p.parent_id)
        .map((p) => [p.parent_id, p])
    );

    const nextCoaches = new Map(
      uniqueById(coaches, (c) => c.coach_id)
        .map((c) => [c.coach_id, c])
    );

    const nextRoadmaps = new Map(
      uniqueById(roadmaps, (r) => r.student_id)
        .map((r) => [r.student_id, r])
    );

    const nextSessions = new Map(
      uniqueById(sessions, (s) => s.session_id)
        .map((s) => [s.session_id, s])
    );

    const nextProgress = uniqueById(
      progressLogs,
      (p) => p.log_id
    );

    const nextFaqs = uniqueById(faqs, (f) => f.faq_id);

    this.students = nextStudents;
    this.parents = nextParents;
    this.coaches = nextCoaches;
    this.roadmaps = nextRoadmaps;
    this.sessions = nextSessions;
    this.progressLogs = nextProgress;
    this.faqs = nextFaqs;
    this.meta = data.meta;
  }

  getStudent(id: string): Student | undefined {
    return structuredClone(
      this.students.get(normalizeId(id))
    );
  }

  getStudents(): Student[] {
    return structuredClone([...this.students.values()]);
  }

  getParent(id: string): Parent | undefined {
    return structuredClone(
      this.parents.get(normalizeId(id))
    );
  }

  getCoach(id: string): Coach | undefined {
    return structuredClone(
      this.coaches.get(normalizeId(id))
    );
  }

  getRoadmap(studentId: string): Roadmap | undefined {
    return structuredClone(
      this.roadmaps.get(normalizeId(studentId))
    );
  }

  getSession(id: string): Session | undefined {
    return structuredClone(
      this.sessions.get(normalizeId(id))
    );
  }

  getSessions(): Session[] {
    return structuredClone([...this.sessions.values()]);
  }

  getSessionsByStudent(studentId: string): Session[] {
    const id = normalizeId(studentId);

    return this.getSessions().filter(
      (session) => session.student_id === id
    );
  }

  getProgressByStudent(studentId: string): ProgressLog[] {
    const id = normalizeId(studentId);

    return structuredClone(
      this.progressLogs.filter(
        (entry) => entry.student_id === id
      )
    );
  }

  getFAQs(): FAQ[] {
    return structuredClone(this.faqs);
  }

  getMetadata(): Metadata {
    return structuredClone(this.meta);
  }

  updateSessionStart(
    sessionId: string,
    newStart: string
  ): Session {
    const id = normalizeId(sessionId);
    const session = this.sessions.get(id);

    if (!session) {
      throw new Error(`Session does not exist: ${id}`);
    }

    parseDateTime(newStart);

    const updated: Session = {
      ...session,
      start: newStart,
    };

    this.sessions.set(id, updated);

    return structuredClone(updated);
  }

  getStats() {
    return {
      students: this.students.size,
      parents: this.parents.size,
      coaches: this.coaches.size,
      roadmaps: this.roadmaps.size,
      sessions: this.sessions.size,
      progressLogs: this.progressLogs.length,
      faqs: this.faqs.length,
    };
  }
}
