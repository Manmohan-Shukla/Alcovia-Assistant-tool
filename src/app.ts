
import express from "express";

import { DataRepository } from "./repositories/data.repository.js";
import { ActionRepository } from "./repositories/action.repository.js";

import { toolsRouter } from "./routes/tools.routes.js";
import { resetRouter } from "./routes/reset.routes.js";

import {
  notFoundMiddleware,
  errorMiddleware,
} from "./middleware/error.middleware.js";

import { Mutex } from "./utils/mutex.js";
import { success } from "./utils/response.js";

export function createApp(
  dataRepository = new DataRepository(),
  actionRepository = new ActionRepository()
) {
  const app = express();

  app.disable("x-powered-by");

  app.use(express.json({ limit: "100kb" }));

  app.locals.dataRepository = dataRepository;
  app.locals.actionRepository = actionRepository;
  app.locals.mutationMutex = new Mutex();

  app.get("/health", (_req, res) => {
    res.status(200).json(
      success({
        status: "healthy",
        service: "alcovia-assistant-tools",
      })
    );
  });

  app.use("/tools", toolsRouter);
  app.use("/reset", resetRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
