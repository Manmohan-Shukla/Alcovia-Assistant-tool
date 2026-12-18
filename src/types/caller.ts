
export type Role = "teen" | "parent" | "coach";

export interface Caller {
  caller_id: string;
  role: Role;
}

export interface AuthorizedCaller extends Caller {
  authorizedStudentIds: ReadonlySet<string>;
}
