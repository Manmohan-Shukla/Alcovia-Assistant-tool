
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { z } from "zod";

import {
  ToolRequestSchema,
} from "../schemas/request.schema.js";

import {
  ToolSchemas,
} from "../schemas/tools.schema.js";

import type {
  ToolName,
} from "../types/tools.js";

import {
  invalidRequest,
  notFound,
} from "../utils/errors.js";

export function validateRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const parsed = ToolRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    invalidRequest(
      "Invalid request. Provide caller_id, role and args."
    );
  }

  res.locals.toolRequest = parsed.data;

  next();
}

export function validateToolArgs(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const toolName = req.params.tool_name;

  if (
    typeof toolName !== "string" ||
    !Object.hasOwn(ToolSchemas, toolName)
  ) {
    notFound("Unknown tool.");
  }

  const schema = ToolSchemas[toolName as ToolName];

  const parsed = schema.safeParse(
    res.locals.toolRequest.args
  );

  if (!parsed.success) {
    invalidRequest(
      z.prettifyError(parsed.error)
    );
  }

  res.locals.toolName = toolName;
  res.locals.toolArgs = parsed.data;

  next();
}
