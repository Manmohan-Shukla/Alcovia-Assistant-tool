
import type {
  ErrorCode,
  ErrorResponse,
  SuccessResponse,
} from "../types/tools.js";

export function success<T>(
  data: T
): SuccessResponse<T> {
  return {
    ok: true,
    data,
  };
}

export function failure(
  code: ErrorCode,
  message: string
): ErrorResponse {
  return {
    ok: false,
    error: {
      code,
      message,
    },
  };
}
