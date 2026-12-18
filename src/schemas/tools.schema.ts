
import { z } from "zod";
import { DateTime } from "luxon";
import type { ToolName } from "../types/tools.js";

const StudentIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(50);

const SessionIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(50);

const DateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Date must use YYYY-MM-DD format."
  )
  .refine(
    (value) => DateTime.fromISO(value).isValid,
    "Invalid calendar date."
  );

const DateTimeSchema = z.iso.datetime({
  offset: true,
}).refine(
  (value) =>
    DateTime.fromISO(value, { setZone: true }).isValid,
  "Invalid datetime."
);

export const ListStudentsSchema = z.strictObject({
  name: z.string().trim().min(1).max(150).optional(),
});

export const GetRoadmapSchema = z.strictObject({
  student_id: StudentIdSchema,
});

export const ListSessionsSchema = z.strictObject({
  student_id: StudentIdSchema,
  status: z.enum(["upcoming", "past"]).optional(),
});

export const GetProgressSchema = z
  .strictObject({
    student_id: StudentIdSchema,
    from: DateSchema.optional(),
    to: DateSchema.optional(),
  })
  .refine(
    ({ from, to }) => !from || !to || from <= to,
    {
      message: "'from' must not be later than 'to'.",
      path: ["from"],
    }
  );

export const SearchFAQsSchema = z.strictObject({
  query: z.string().trim().min(1).max(1000),
});

export const RescheduleSessionSchema = z.strictObject({
  session_id: SessionIdSchema,
  new_datetime: DateTimeSchema,
});

export const EscalateToCoachSchema = z.strictObject({
  student_id: StudentIdSchema,
  reason: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(5000),
});

export const LogFeedbackSchema = z.strictObject({
  student_id: StudentIdSchema,
  text: z.string().trim().min(1).max(5000),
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
