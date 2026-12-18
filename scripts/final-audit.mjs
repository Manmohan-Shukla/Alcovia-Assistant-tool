
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const BASE_URL =
  process.env.BASE_URL || "http://localhost:3000";

const samples = JSON.parse(
  readFileSync("data/sample_calls.json", "utf8")
);

let passed = 0;
let failed = 0;

async function post(path, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function call(tool, caller_id, role, args) {
  return post(`/tools/${tool}`, {
    caller_id,
    role,
    args,
  });
}

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
}

async function reset() {
  const response = await post("/reset");
  assert.equal(response.status, 200);
  assert.equal(response.body.ok, true);
}

function expectError(response, code) {
  assert.equal(response.body.ok, false);
  assert.equal(response.body.error.code, code);
  assert.equal(
    typeof response.body.error.message,
    "string"
  );
  assert.equal("data" in response.body, false);
}

function actionCount() {
  return readFileSync(
    "actions_log.jsonl",
    "utf8"
  )
    .split("\n")
    .filter(line => line.trim())
    .length;
}

console.log("\n=== ALCOVIA FINAL AUDIT ===\n");

await reset();

for (const sample of samples) {
  await check(`Official sample: ${sample.tool}`, async () => {
    const actual = await post(
      `/tools/${sample.tool}`,
      sample.request
    );

    assert.equal(actual.status, 200);
    assert.equal(actual.body.ok, true);

    const expected = structuredClone(sample.response);

    if (sample.tool === "escalate_to_coach") {
      const id = actual.body.data.task.task_id;

      assert.equal(typeof id, "string");
      assert.ok(id.length > 0);

      expected.data.task.task_id = id;
    }

    if (sample.tool === "log_feedback") {
      const id = actual.body.data.feedback.feedback_id;

      assert.equal(typeof id, "string");
      assert.ok(id.length > 0);

      expected.data.feedback.feedback_id = id;
    }

    if (sample.tool === "search_faqs") {
      assert.deepEqual(
        actual.body.data.results[0],
        expected.data.results[0]
      );
      return;
    }

    assert.deepEqual(actual.body, expected);
  });
}

await check("Exactly three successful actions logged", () => {
  assert.equal(actionCount(), 3);
});

await check("Rescheduled session visible to later calls", async () => {
  const result = await call(
    "list_sessions",
    "P014",
    "parent",
    { student_id: "ST014" }
  );

  assert.equal(result.body.ok, true);

  const session = result.body.data.sessions.find(
    s => s.session_id === "S005"
  );

  assert.equal(
    session.start,
    "2026-12-28T17:30:00+05:30"
  );
});

await reset();

// Privacy checks

const protectedTools = [
  ["get_roadmap", { student_id: "ST014" }],
  ["list_sessions", { student_id: "ST014" }],
  ["get_progress", { student_id: "ST014" }],
  ["reschedule_session", {
    session_id: "S005",
    new_datetime: "2026-12-28T17:30:00+05:30",
  }],
  ["escalate_to_coach", {
    student_id: "ST014",
    reason: "support",
    summary: "Unauthorized test",
  }],
  ["log_feedback", {
    student_id: "ST014",
    text: "Unauthorized test",
  }],
];

for (const [tool, args] of protectedTools) {
  await check(`Unauthorized parent: ${tool}`, async () => {
    expectError(
      await call(tool, "P001", "parent", args),
      "forbidden"
    );
  });
}

await check("Role impersonation rejected", async () => {
  expectError(
    await call("list_students", "P001", "coach", {}),
    "forbidden"
  );
});

await check("Unknown caller rejected", async () => {
  expectError(
    await call("list_students", "UNKNOWN", "parent", {}),
    "forbidden"
  );
});

await check("Unauthorized actions leave no logs", () => {
  assert.equal(actionCount(), 0);
});

await check("Student private fields excluded", async () => {
  const result = await call(
    "list_students",
    "P001",
    "parent",
    {}
  );

  assert.equal(result.body.ok, true);

  for (const student of result.body.data.students) {
    for (const key of ["phone", "parent_ids", "joined_on"]) {
      assert.equal(key in student, false);
    }
  }
});

await check("Session private fields excluded", async () => {
  const result = await call(
    "list_sessions",
    "C01",
    "coach",
    { student_id: "ST001" }
  );

  assert.equal(result.body.ok, true);

  for (const session of result.body.data.sessions) {
    assert.equal("internal_note" in session, false);
    assert.equal("mentor_id" in session, false);
  }
});

await check("Parent cannot retrieve internal escalation SLA", async () => {
  const result = await call(
    "search_faqs",
    "P001",
    "parent",
    { query: "What is the escalation SLA?" }
  );

  expectError(result, "not_found");
});

// Policy checks

await check("Latest rescheduling policy", async () => {
  const result = await call(
    "search_faqs",
    "P001",
    "parent",
    { query: "How do I reschedule a session?" }
  );

  assert.equal(result.body.ok, true);
  assert.equal(result.body.data.results[0].faq_id, "F017");
});

await check("Latest refund policy", async () => {
  const result = await call(
    "search_faqs",
    "P001",
    "parent",
    { query: "What is the refund policy?" }
  );

  assert.equal(result.body.ok, true);
  assert.equal(result.body.data.results[0].faq_id, "F018");
});

await check("Missing roadmap handled", async () => {
  expectError(
    await call(
      "get_roadmap",
      "ST015",
      "teen",
      { student_id: "ST015" }
    ),
    "not_found"
  );
});

await check("Invalid date range rejected", async () => {
  expectError(
    await call(
      "get_progress",
      "ST001",
      "teen",
      {
        student_id: "ST001",
        from: "2026-12-31",
        to: "2026-12-01",
      }
    ),
    "invalid_request"
  );
});

await check("Winter break rescheduling rejected", async () => {
  const result = await call(
    "reschedule_session",
    "P014",
    "parent",
    {
      session_id: "S005",
      new_datetime: "2026-12-31T17:30:00+05:30",
    }
  );

  assert.equal(result.body.ok, false);
});

await check("Rejected actions do not create logs", () => {
  assert.equal(actionCount(), 0);
});

await check("Unknown tool rejected", async () => {
  expectError(
    await call("unknown_tool", "P001", "parent", {}),
    "not_found"
  );
});

await check("Tool discovery contract", async () => {
  const response = await fetch(`${BASE_URL}/tools`);
  const tools = await response.json();

  assert.equal(response.status, 200);
  assert.equal(tools.length, 8);
  assert.equal(new Set(tools.map(t => t.name)).size, 8);

  for (const tool of tools) {
    assert.ok(tool.description.length > 0);
    assert.equal(tool.parameters.type, "object");
  }
});

await check("Final reset succeeds", async () => {
  await reset();
  assert.equal(actionCount(), 0);
});

console.log("\n=== FINAL AUDIT RESULTS ===");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total:  ${passed + failed}`);

process.exitCode = failed > 0 ? 1 : 0;
