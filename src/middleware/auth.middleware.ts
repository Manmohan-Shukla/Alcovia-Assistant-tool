
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  AuthorizationService,
} from "../services/authorization.service.js";

import type {
  DataRepository,
} from "../repositories/data.repository.js";

import type {
  ValidatedToolRequest,
} from "../schemas/request.schema.js";

export function authorizeRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const repository =
    req.app.locals.dataRepository as DataRepository;

  const request =
    res.locals.toolRequest as ValidatedToolRequest;

  const authorization =
    new AuthorizationService(repository);

  const caller = authorization.authorizeCaller({
    caller_id: request.caller_id,
    role: request.role,
  });

  res.locals.caller = caller;

  next();
}
