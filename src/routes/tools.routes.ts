
import { Router } from "express";

import type { AuthorizedCaller } from "../types/caller.js";
import type { ToolName } from "../types/tools.js";
import type { DataRepository } from "../repositories/data.repository.js";

import {
  validateRequest,
  validateToolArgs,
} from "../middleware/validation.middleware.js";

import {
  authorizeRequest,
} from "../middleware/auth.middleware.js";

import { executeTool } from "../tools/registry.js";
import { success } from "../utils/response.js";

export const toolsRouter = Router();

toolsRouter.post(
  "/:tool_name",

  validateRequest,

  authorizeRequest,

  validateToolArgs,

  async (req, res) => {
    const repository =
      req.app.locals.dataRepository as DataRepository;

    const caller =
      res.locals.caller as AuthorizedCaller;

    const toolName =
      res.locals.toolName as ToolName;

    const args = res.locals.toolArgs;

    const data = await executeTool(
      toolName,
      {
        repository,
        caller,
      },
      args
    );

    res.status(200).json(success(data));
  }
);
