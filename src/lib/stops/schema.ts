import { z } from "zod";
import { LINES, STOP_CAUSES } from "./types";

export const createStopSchema = z.object({
  line: z.enum(LINES),
  startTime: z.iso.datetime(),
  endTime: z.iso.datetime().nullable().optional(),
  cause: z.enum(STOP_CAUSES),
  comment: z.string().optional(),
});

export type CreateStopInput = z.infer<typeof createStopSchema>;
