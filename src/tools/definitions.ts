
import { z } from "zod";

import type { ToolName } from "../types/tools.js";
import { ToolSchemas } from "../schemas/tools.schema.js";

const descriptions: Record<ToolName, string> = {
  list_students: [
    "Find students the authenticated caller is authorized to access.",
    "Use before student-specific tools when the student ID is unknown.",
    "Supports case-insensitive partial name matching.",
    "Omit name to retrieve all authorized students.",
    "If multiple students match, ask the user to clarify.",
    "Never guess a student ID.",
    "An empty list means no authorized student matched.",
    "This tool is read-only.",
  ].join(" "),

  get_roadmap: [
    "Retrieve a student's goals, milestones, statuses and due dates.",
    "Use when asked about roadmap progress or pending goals.",
    "Requires an exact authorized student_id.",
    "If the roadmap is missing, do not invent milestones.",
    "This tool is read-only.",
  ].join(" "),

  list_sessions: [
    "Retrieve sessions belonging to an authorized student.",
    "Use upcoming for future scheduled sessions and past for historical sessions.",
    "Omit status to retrieve all sessions.",
    "Results are sorted chronologically.",
    "Use returned session IDs before rescheduling.",
    "Ask for clarification if multiple sessions match.",
    "Do not invent missing session summaries.",
    "This tool is read-only.",
  ].join(" "),

  get_progress: [
    "Retrieve dated progress entries for an authorized student.",
    "Use for progress reports, achievements and historical updates.",
    "Optional from and to dates use YYYY-MM-DD format.",
    "Both date boundaries are inclusive.",
    "An empty result means no recorded entries matched.",
    "This tool is read-only.",
  ].join(" "),

  search_faqs: [
    "Search Alcovia programme FAQs using a natural-language query.",
    "Use for policy, refund, rescheduling and programme questions.",
    "Current policies take precedence over outdated versions.",
    "Internal policies are restricted by caller role.",
    "Do not invent answers when no relevant FAQ is found.",
    "This tool is read-only.",
  ].join(" "),

  reschedule_session: [
    "Move an existing authorized session to a new datetime.",
    "This is a state-changing operation.",
    "Identify the exact session using list_sessions.",
    "Clarify ambiguous sessions or proposed times.",
    "Confirm the intended change before calling.",
    "Provide an ISO 8601 datetime with an explicit timezone offset.",
    "The server enforces notice periods, monthly limits and scheduling restrictions.",
    "Only claim success when the response contains ok:true.",
    "Do not automatically retry rejected actions with guessed times.",
    "No external notification is sent.",
  ].join(" "),

  escalate_to_coach: [
    "Create a support task for the student's assigned coach.",
    "Use for unresolved concerns or requests requiring coach assistance.",
    "Requires student_id, reason and a factual summary.",
    "The assigned coach is determined automatically.",
    "Do not invent or override coach identities.",
    "This is a state-changing operation.",
    "Success confirms task creation, not resolution.",
    "No external notification is sent.",
  ].join(" "),

  log_feedback: [
    "Record feedback or complaints for an authorized student.",
    "Requires student_id and non-empty feedback text.",
    "Preserve the user's intended meaning.",
    "Do not invent additional details.",
    "This is a state-changing operation.",
    "Success confirms feedback was recorded, not reviewed or resolved.",
    "No external notification is sent.",
  ].join(" "),
};

export function getToolDefinitions() {
  return (Object.keys(ToolSchemas) as ToolName[]).map(
    (name) => ({
      name,
      description: descriptions[name],
      parameters: z.toJSONSchema(ToolSchemas[name]),
    })
  );
}
