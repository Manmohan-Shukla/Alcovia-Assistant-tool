
import { Router } from "express";

import type { DataRepository } from "../repositories/data.repository.js";
import type { ActionRepository } from "../repositories/action.repository.js";
import type { Mutex } from "../utils/mutex.js";

import { success } from "../utils/response.js";

export const resetRouter = Router();

resetRouter.post("/", async (req, res) => {
  const repository =
    req.app.locals.dataRepository as DataRepository;

  const actions =
    req.app.locals.actionRepository as ActionRepository;

  const mutex =
    req.app.locals.mutationMutex as Mutex;

  await mutex.runExclusive(() => {
    repository.reset();
    actions.clear();
  });

  res.status(200).json(
    success({
      message: "Dataset and action log reset successfully.",
    })
  );
});
