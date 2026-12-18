
export interface Student {
  student_id: string;
  name: string;
  grade: number;
  coach_id: string;
  parent_ids: string[];
  status: "active" | "paused";
  joined_on: string;
  phone: string;
}

export interface Parent {
  parent_id: string;
  name: string;
  student_ids: string[];
  phone: string;
  email: string;
}

export interface Coach {
  coach_id: string;
  name: string;
  email: string;
  student_ids: string[];
}

export interface Milestone {
  milestone_id: string;
  title: string;
  status: "done" | "in_progress" | "not_started";
  due_date: string;
}

export interface Goal {
  goal_id: string;
  title: string;
  milestones: Milestone[];
}

export interface Roadmap {
  student_id: string;
  updated_at: string;
  goals: Goal[];
}

export type SessionStatus =
  | "scheduled"
  | "completed"
  | "cancelled";

export interface Session {
  session_id: string;
  student_id: string;
  mentor_id: string;
  mentor_name: string;
  type: string;
  start: string;
  duration_min: number;
  status: SessionStatus;
  internal_note: string;
  summary_for_family: string | null;
}

export interface ProgressLog {
  log_id: string;
  student_id: string;
  date: string;
  text: string;
  logged_by: string;
}

export interface FAQ {
  faq_id: string;
  question: string;
  answer: string;
  category: string;
  updated_at: string;
  audience: "all" | "internal";
}

export interface Metadata {
  now: string;
  timezone: string;
  note: string;
}

export interface Dataset {
  students: Student[];
  parents: Parent[];
  coaches: Coach[];
  roadmaps: Roadmap[];
  sessions: Session[];
  progressLogs: ProgressLog[];
  faqs: FAQ[];
  meta: Metadata;
}
