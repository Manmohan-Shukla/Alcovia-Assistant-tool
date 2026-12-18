
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import request from "supertest";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createApp } from "../../src/app.js";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  ActionRepository,
} from "../../src/repositories/action.repository.js";

import {
  getToolDefinitions,
} from "../../src/tools/definitions.js";

import {
  ToolSchemas,
} from "../../src/schemas/tools.schema.js";

describe("Tool discovery", () => {
  const definitions = getToolDefinitions();

  let app: ReturnType<typeof createApp>;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-discovery-")
    );

    app = createApp(
      new DataRepository(),
      new ActionRepository(
        join(directory, "actions_log.jsonl")
      )
    );
  });

  afterEach(() => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  it("advertises exactly eight tools", () => {
    expect(definitions).toHaveLength(8);
  });

  it("advertises all implemented tools", () => {
    expect(
      definitions.map((tool) => tool.name).sort()
    ).toEqual(
      Object.keys(ToolSchemas).sort()
    );
  });

  it("provides unique tool names", () => {
    const names = definitions.map(
      (tool) => tool.name
    );

    expect(new Set(names).size).toBe(8);
  });

  it("provides meaningful tool descriptions", () => {
    for (const tool of definitions) {
      expect(tool.description.length)
        .toBeGreaterThan(100);
    }
  });

  it("provides valid object argument schemas", () => {
    for (const tool of definitions) {
      expect(tool.parameters.type).toBe("object");

      expect(tool.parameters.properties)
        .toBeDefined();

      expect(tool.parameters.additionalProperties)
        .toBe(false);
    }
  });

  it("correctly marks student name as optional", () => {
    const tool = definitions.find(
      (item) => item.name === "list_students"
    )!;

    expect(tool.parameters.required ?? [])
      .not.toContain("name");
  });

  it("requires both rescheduling arguments", () => {
    const tool = definitions.find(
      (item) => item.name === "reschedule_session"
    )!;

    expect(tool.parameters.required).toEqual(
      expect.arrayContaining([
        "session_id",
        "new_datetime",
      ])
    );
  });

  it("marks progress date boundaries as optional", () => {
    const tool = definitions.find(
      (item) => item.name === "get_progress"
    )!;

    expect(tool.parameters.required)
      .toEqual(["student_id"]);
  });

  it("does not advertise administrative endpoints", () => {
    const names = definitions.map(
      (tool) => tool.name
    );

    expect(names).not.toContain("reset");
    expect(names).not.toContain("health");
  });

  it("returns all tool definitions through HTTP", async () => {
    const response = await request(app)
      .get("/tools");

    expect(response.status).toBe(200);

    expect(response.body)
      .toEqual(definitions);
  });

  it("does not require caller identity for discovery", async () => {
    const response = await request(app)
      .get("/tools");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(8);
  });
});
