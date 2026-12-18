
import { z } from "zod";

export const RoleSchema = z.enum([
  "teen",
  "parent",
  "coach",
]);

export const ToolRequestSchema = z.strictObject({
  caller_id: z.string().trim().min(1).max(50),

  role: RoleSchema,

  args: z.record(z.string(), z.unknown()),
});

export type ValidatedToolRequest = z.infer<
  typeof ToolRequestSchema
>;
