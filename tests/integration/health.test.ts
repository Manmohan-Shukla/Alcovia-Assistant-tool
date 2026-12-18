
import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";

describe("Application foundation", () => {
  const app = createApp();

  it("returns a healthy service response", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ok: true,
      data: {
        status: "healthy",
        service: "alcovia-assistant-tools",
      },
    });
  });

  it("returns a structured error for unknown routes", async () => {
    const response = await request(app).get("/unknown");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      ok: false,
      error: {
        code: "not_found",
        message: "Endpoint not found.",
      },
    });
  });

  it("rejects malformed JSON", async () => {
    const response = await request(app)
      .post("/tools/list_students")
      .set("Content-Type", "application/json")
      .send('{"caller_id":');

    expect(response.status).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.error.code).toBe("invalid_request");
  });
});
