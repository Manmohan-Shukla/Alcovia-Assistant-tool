
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import request from "supertest";

import {
  readFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";

import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { createApp } from "../../src/app.js";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  ActionRepository,
} from "../../src/repositories/action.repository.js";

interface SampleCall {
  tool: string;
  request: Record<string, unknown>;
  response: {
    ok: boolean;
    data: Record<string, unknown>;
  };
}

const samples = JSON.parse(
  readFileSync(
    resolve("data", "sample_calls.json"),
    "utf-8"
  )
) as SampleCall[];

const readOnlyTools = new Set([
  "list_students",
  "get_roadmap",
  "list_sessions",
  "get_progress",
  "search_faqs",
]);

const readOnlySamples = samples.filter(
  (sample) => readOnlyTools.has(sample.tool)
);

describe("Supplied read-only sample contracts", () => {
  let app: ReturnType<typeof createApp>;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "alcovia-samples-")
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

  it.each(readOnlySamples)(
    "matches the supplied $tool contract",
    async (sample) => {
      const response = await request(app)
        .post(`/tools/${sample.tool}`)
        .send(sample.request);

      expect(response.status).toBe(200);

      if (sample.tool === "search_faqs") {
        expect(response.body.ok).toBe(true);

        const expected = sample.response.data
          .results as unknown[];

        expect(response.body.data.results[0])
          .toEqual(expected[0]);
      } else {
        expect(response.body).toEqual(
          sample.response
        );
      }
    }
  );
});
