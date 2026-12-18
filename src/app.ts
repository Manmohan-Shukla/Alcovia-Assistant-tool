
import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");

  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      data: {
        status: "healthy",
        service: "alcovia-assistant-tools",
      },
    });
  });

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      error: {
        code: "not_found",
        message: "Endpoint not found.",
      },
    });
  });

  app.use(
    (
      error: unknown,
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (res.headersSent) {
        return next(error);
      }

      if (error instanceof SyntaxError && "body" in error) {
        res.status(400).json({
          ok: false,
          error: {
            code: "invalid_request",
            message: "Malformed JSON request.",
          },
        });
        return;
      }

      console.error("Unexpected server error.");

      res.status(500).json({
        ok: false,
        error: {
          code: "invalid_request",
          message: "Unable to process request.",
        },
      });
    }
  );

  return app;
}
