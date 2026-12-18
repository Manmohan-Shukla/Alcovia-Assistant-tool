
import {
  appendFileSync,
  readFileSync,
  writeFileSync,
  existsSync,
} from "node:fs";

import { resolve } from "node:path";
import { randomUUID } from "node:crypto";

import { nowISO } from "../config/clock.js";
import type { ActionRecord } from "../types/tools.js";

type NewAction = Omit<
  ActionRecord,
  "action_id" | "timestamp"
>;

export class ActionRepository {
  constructor(
    private readonly filePath = resolve(
      process.cwd(),
      "actions_log.jsonl"
    )
  ) {
    if (!existsSync(this.filePath)) {
      writeFileSync(this.filePath, "", "utf-8");
    }
  }

  append(action: NewAction): ActionRecord {
    const record: ActionRecord = {
      ...action,
      action_id: randomUUID(),
      timestamp: nowISO(),
    };

    appendFileSync(
      this.filePath,
      JSON.stringify(record) + "\n",
      "utf-8"
    );

    return structuredClone(record);
  }

  getAll(): ActionRecord[] {
    const content = readFileSync(
      this.filePath,
      "utf-8"
    ).trim();

    if (!content) {
      return [];
    }

    return content
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line) as ActionRecord);
  }

  getByStudent(studentId: string): ActionRecord[] {
    return this.getAll().filter(
      (action) => action.student_id === studentId
    );
  }

  clear(): void {
    writeFileSync(this.filePath, "", "utf-8");
  }
}
