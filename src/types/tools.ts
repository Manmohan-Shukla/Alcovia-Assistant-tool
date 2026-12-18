
import type { Role } from "./caller.js";

export type ErrorCode =
  | "forbidden"
  | "not_found"
  | "invalid_request"
  | "needs_clarification";

export type ToolName =
  | "list_students"
  | "get_roadmap"
  | "list_sessions"
  | "get_progress"
  | "search_faqs"
  | "reschedule_session"
  | "escalate_to_coach"
  | "log_feedback";

export interface ToolRequest {
  caller_id: string;
  role: Role;
  args: Record<string, unknown>;
}

export interface SuccessResponse<T> {
  ok: true;
  data: T;
}

export interface ErrorResponse {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
  };
}

export type ToolResponse<T> =
  | SuccessResponse<T>
  | ErrorResponse;

export type ActionToolName =
  | "reschedule_session"
  | "escalate_to_coach"
  | "log_feedback";

export interface ActionRecord {
  action_id: string;
  tool: ActionToolName;
  timestamp: string;
  caller_id: string;
  role: Role;
  student_id: string;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
}
