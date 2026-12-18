
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/errors.js";
import { failure } from "../utils/response.js";

export function notFoundMiddleware(
  _req: Request,
  res: Response
): void {
  res.status(404).json(
    failure("not_found", "Endpoint not found.")
  );
}

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json(
      failure(error.code, error.message)
    );

    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json(
      failure(
        "invalid_request",
        "Malformed JSON request."
      )
    );

    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    res.status(413).json(
      failure(
        "invalid_request",
        "Request body is too large."
      )
    );

    return;
  }

  console.error("Unexpected application error.");

  res.status(500).json(
    failure(
      "invalid_request",
      "Unable to process request."
    )
  );
}
