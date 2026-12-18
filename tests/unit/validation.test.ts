
import { describe, it, expect } from "vitest";

import {
  ToolRequestSchema,
} from "../../src/schemas/request.schema.js";

import {
  ListStudentsSchema,
  ListSessionsSchema,
  GetProgressSchema,
  RescheduleSessionSchema,
  EscalateToCoachSchema,
  LogFeedbackSchema,
  SearchFAQsSchema,
  GetRoadmapSchema,
} from "../../src/schemas/tools.schema.js";

describe("Request validation", () => {
  it("accepts a valid request envelope", () => {
    expect(
      ToolRequestSchema.safeParse({
        caller_id: "P001",
        role: "parent",
        args: {},
      }).success
    ).toBe(true);
  });

  it("rejects missing caller ID", () => {
    expect(
      ToolRequestSchema.safeParse({
        role: "parent",
        args: {},
      }).success
    ).toBe(false);
  });

  it("rejects unsupported roles", () => {
    expect(
      ToolRequestSchema.safeParse({
        caller_id: "P001",
        role: "admin",
        args: {},
      }).success
    ).toBe(false);
  });

  it("rejects extra privilege fields", () => {
    expect(
      ToolRequestSchema.safeParse({
        caller_id: "P001",
        role: "parent",
        args: {},
        isAdmin: true,
      }).success
    ).toBe(false);
  });

  it("rejects null arguments", () => {
    expect(
      ToolRequestSchema.safeParse({
        caller_id: "P001",
        role: "parent",
        args: null,
      }).success
    ).toBe(false);
  });

  it("accepts omitted student name filters", () => {
    expect(
      ListStudentsSchema.safeParse({}).success
    ).toBe(true);
  });

  it("rejects unsupported session filters", () => {
    expect(
      ListSessionsSchema.safeParse({
        student_id: "ST001",
        status: "everything",
      }).success
    ).toBe(false);
  });

  it("rejects missing student IDs", () => {
    expect(
      GetRoadmapSchema.safeParse({}).success
    ).toBe(false);
  });

  it("rejects invalid calendar dates", () => {
    expect(
      GetProgressSchema.safeParse({
        student_id: "ST001",
        from: "2026-02-31",
      }).success
    ).toBe(false);
  });

  it("rejects reversed date ranges", () => {
    expect(
      GetProgressSchema.safeParse({
        student_id: "ST001",
        from: "2026-12-21",
        to: "2026-11-01",
      }).success
    ).toBe(false);
  });

  it("accepts valid inclusive date ranges", () => {
    expect(
      GetProgressSchema.safeParse({
        student_id: "ST001",
        from: "2026-12-21",
        to: "2026-12-21",
      }).success
    ).toBe(true);
  });

  it("rejects timezone-less rescheduling dates", () => {
    expect(
      RescheduleSessionSchema.safeParse({
        session_id: "S001",
        new_datetime: "2026-12-28T17:30:00",
      }).success
    ).toBe(false);
  });

  it("accepts timezone-aware rescheduling dates", () => {
    expect(
      RescheduleSessionSchema.safeParse({
        session_id: "S001",
        new_datetime: "2026-12-28T17:30:00+05:30",
      }).success
    ).toBe(true);
  });

  it("rejects blank feedback", () => {
    expect(
      LogFeedbackSchema.safeParse({
        student_id: "ST001",
        text: "   ",
      }).success
    ).toBe(false);
  });

  it("rejects missing escalation summaries", () => {
    expect(
      EscalateToCoachSchema.safeParse({
        student_id: "ST001",
        reason: "mentor_change",
      }).success
    ).toBe(false);
  });

  it("rejects empty FAQ queries", () => {
    expect(
      SearchFAQsSchema.safeParse({
        query: " ",
      }).success
    ).toBe(false);
  });

  it("rejects unknown tool arguments", () => {
    expect(
      GetRoadmapSchema.safeParse({
        student_id: "ST001",
        include_private: true,
      }).success
    ).toBe(false);
  });
});
