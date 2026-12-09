import { z } from "zod";
import { LINES } from "./types";

function addRangeOrderIssues(
  from: string,
  to: string,
  context: z.RefinementCtx,
): void {
  if (Date.parse(from) >= Date.parse(to)) {
    context.addIssue({
      code: "custom",
      message: "from must be earlier than to",
      path: ["from"],
    });
    context.addIssue({
      code: "custom",
      message: "to must be later than from",
      path: ["to"],
    });
  }
}

export const stopListQuerySchema = z
  .object({
    line: z.enum(LINES).optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .strict()
  .superRefine((query, context) => {
    if (query.from === undefined && query.to !== undefined) {
      context.addIssue({
        code: "custom",
        message: "from is required when to is provided",
        path: ["from"],
      });
    }

    if (query.to === undefined && query.from !== undefined) {
      context.addIssue({
        code: "custom",
        message: "to is required when from is provided",
        path: ["to"],
      });
    }

    if (query.from !== undefined && query.to !== undefined) {
      addRangeOrderIssues(query.from, query.to, context);
    }
  });

export const summaryQuerySchema = z
  .object({
    from: z.iso.datetime(),
    to: z.iso.datetime(),
  })
  .strict()
  .superRefine(({ from, to }, context) => {
    addRangeOrderIssues(from, to, context);
  });
