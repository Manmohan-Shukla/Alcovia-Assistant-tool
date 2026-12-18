
import { Router } from "express";

import type { AuthorizedCaller } from "../types/caller.js";
import type { ToolName } from "../types/tools.js";
import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";
import type { Mutex } from "../utils/mutex.js";

import {
  validateRequest,
  validateToolArgs,
} from "../middleware/validation.middleware.js";

import {
  authorizeRequest,
} from "../middleware/auth.middleware.js";

import {
  executeTool,
  isActionTool,
} from "../tools/registry.js";

import {
  getToolDefinitions,
} from "../tools/definitions.js";

import { success } from "../utils/response.js";

export const toolsRouter = Router();

// Tool discovery endpoint.
toolsRouter.get("/", (_req, res) => {
  res.status(200).json(getToolDefinitions());
});

// Tool execution endpoint.
toolsRouter.post(
  "/:tool_name",

  validateRequest,

  authorizeRequest,

  validateToolArgs,

  async (req, res) => {
    const repository =
      req.app.locals.dataRepository as DataRepository;

    const actions =
      req.app.locals.actionRepository as ActionRepository;

    const mutex =
      req.app.locals.mutationMutex as Mutex;

    const caller =
      res.locals.caller as AuthorizedCaller;

    const toolName =
      res.locals.toolName as ToolName;

    const args = res.locals.toolArgs;

    const execute = () =>
      executeTool(
        toolName,
        {
          repository,
          actions,
          caller,
        },
        args
      );

    const data = isActionTool(toolName)
      ? await mutex.runExclusive(execute)
      : await execute();

    res.status(200).json(success(data));
  }
);
