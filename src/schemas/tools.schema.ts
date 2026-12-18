
import { z } from "zod";
import { DateTime } from "luxon";

import type { ToolName } from "../types/tools.js";

const StudentIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .describe(
    "Exact authorized student ID returned by list_students."
  );

const SessionIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .describe(
    "Exact session ID returned by list_sessions."
  );

const DateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (value) => DateTime.fromISO(value).isValid,
    "Invalid calendar date."
  );

const DateTimeSchema = z.iso
  .datetime({ offset: true })
  .refine(
    (value) => DateTime.fromISO(value).isValid,
    "Invalid datetime."
  );

export const ListStudentsSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .optional()
    .describe(
      "Optional partial student name. Omit to list all authorized students."
    ),
});

export const GetRoadmapSchema = z.strictObject({
  student_id: StudentIdSchema,
});

export const ListSessionsSchema = z.strictObject({
  student_id: StudentIdSchema,

  status: z
    .enum(["upcoming", "past"])
    .optional()
    .describe(
      "Use upcoming for future scheduled sessions, past for historical sessions, or omit for all sessions."
    ),
});

export const GetProgressSchema = z
  .strictObject({
    student_id: StudentIdSchema,

    from: DateSchema.optional().describe(
      "Inclusive start date in YYYY-MM-DD format."
    ),

    to: DateSchema.optional().describe(
      "Inclusive end date in YYYY-MM-DD format."
    ),
  })
  .refine(
    ({ from, to }) => !from || !to || from <= to,
    {
      message: "'from' must not be later than 'to'.",
      path: ["from"],
    }
  );

export const SearchFAQsSchema = z.strictObject({
  query: z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .describe(
      "Natural-language question about Alcovia policies, services or programme rules."
    ),
});

export const RescheduleSessionSchema = z.strictObject({
  session_id: SessionIdSchema,

  new_datetime: DateTimeSchema.describe(
    "Confirmed new session time in ISO 8601 format with an explicit timezone offset, such as 2026-12-28T17:30:00+05:30."
  ),
});

export const EscalateToCoachSchema = z.strictObject({
  student_id: StudentIdSchema,

  reason: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe(
      "Concise escalation reason, such as mentor_change or support."
    ),

  summary: z
    .string()
    .trim()
    .min(1)
    .max(5000)
    .describe(
      "Factual summary of the concern and relevant context for the assigned coach."
    ),
});

export const LogFeedbackSchema = z.strictObject({
  student_id: StudentIdSchema,

  text: z
    .string()
    .trim()
    .min(1)
    .max(5000)
    .describe(
      "Feedback or complaint preserving the user's intended meaning."
    ),
});

export const ToolSchemas = {
  list_students: ListStudentsSchema,
  get_roadmap: GetRoadmapSchema,
  list_sessions: ListSessionsSchema,
  get_progress: GetProgressSchema,
  search_faqs: SearchFAQsSchema,
  reschedule_session: RescheduleSessionSchema,
  escalate_to_coach: EscalateToCoachSchema,
  log_feedback: LogFeedbackSchema,
} satisfies Record<ToolName, z.ZodType>;

export type ListStudentsArgs = z.infer<
  typeof ListStudentsSchema
>;

export type GetRoadmapArgs = z.infer<
  typeof GetRoadmapSchema
>;

export type ListSessionsArgs = z.infer<
  typeof ListSessionsSchema
>;

export type GetProgressArgs = z.infer<
  typeof GetProgressSchema
>;

export type SearchFAQsArgs = z.infer<
  typeof SearchFAQsSchema
>;

export type RescheduleSessionArgs = z.infer<
  typeof RescheduleSessionSchema
>;

export type EscalateToCoachArgs = z.infer<
  typeof EscalateToCoachSchema
>;

export type LogFeedbackArgs = z.infer<
  typeof LogFeedbackSchema
>;
