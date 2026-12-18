
import type { ErrorCode } from "../types/tools.js";

const STATUS_CODES: Record<ErrorCode, number> = {
  forbidden: 403,
  not_found: 404,
  invalid_request: 400,
  needs_clarification: 400,
};

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(
    public readonly code: ErrorCode,
    message: string
  ) {
    super(message);

    this.name = "AppError";
    this.statusCode = STATUS_CODES[code];
  }
}

export function forbidden(
  message = "You are not authorized to access this resource."
): never {
  throw new AppError("forbidden", message);
}

export function notFound(
  message = "The requested resource was not found."
): never {
  throw new AppError("not_found", message);
}

export function invalidRequest(message: string): never {
  throw new AppError("invalid_request", message);
}

export function needsClarification(message: string): never {
  throw new AppError("needs_clarification", message);
}
