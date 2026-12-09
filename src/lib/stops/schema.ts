import { z } from "zod";
import { LINES, STOP_CAUSES } from "./types";

export const createStopSchema = z
  .object({
    line: z.enum(LINES),
    startTime: z.iso.datetime(),
    endTime: z.iso.datetime().nullable().optional(),
    cause: z.enum(STOP_CAUSES),
    comment: z.string().max(500).optional(),
  })
  .strict();

export type CreateStopInput = z.infer<typeof createStopSchema>;

export const closeStopSchema = z
  .object({
    endTime: z.iso.datetime(),
  })
  .strict();

export const stopSchema = z
  .object({
    id: z.string().min(1),
    line: z.enum(LINES),
    startTime: z.iso.datetime(),
    endTime: z.iso.datetime().nullable(),
    cause: z.enum(STOP_CAUSES),
    comment: z.string().max(500).nullable(),
  })
  .strict();

export const stopsSchema = z.array(stopSchema);
