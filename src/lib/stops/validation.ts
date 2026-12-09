import { z } from "zod";
import {
  closeStopSchema,
  createStopSchema,
} from "./schema";
import type { Stop } from "./types";

type StopInterval = Pick<Stop, "line" | "startTime" | "endTime">;

export type StopConflict = "overlap" | "ongoing";

export function hasStopConflictIssue(error: z.ZodError): boolean {
  return error.issues.some(
    (issue) =>
      issue.code === "custom" &&
      issue.params?.category === "stop-conflict",
  );
}

export function findStopConflict(
  candidate: StopInterval,
  existingStops: readonly Stop[],
  now: Date,
): StopConflict | null {
  const sameLineStops = existingStops.filter(
    (stop) => stop.line === candidate.line,
  );

  if (
    candidate.endTime === null &&
    sameLineStops.some((stop) => stop.endTime === null)
  ) {
    return "ongoing";
  }

  const candidateStart = Date.parse(candidate.startTime);
  const candidateEnd =
    candidate.endTime === null
      ? now.getTime()
      : Date.parse(candidate.endTime);
  const overlaps = sameLineStops.some((stop) => {
    const existingStart = Date.parse(stop.startTime);
    const existingEnd =
      stop.endTime === null ? now.getTime() : Date.parse(stop.endTime);

    return candidateStart < existingEnd && existingStart < candidateEnd;
  });

  return overlaps ? "overlap" : null;
}

function addTimeIssues(
  startTime: string,
  endTime: string | null | undefined,
  now: Date,
  context: z.RefinementCtx,
): boolean {
  const start = Date.parse(startTime);
  const nowTime = now.getTime();
  let valid = true;

  if (start > nowTime) {
    context.addIssue({
      code: "custom",
      message: "Start time cannot be in the future",
      path: ["startTime"],
    });
    valid = false;
  }

  if (endTime !== undefined && endTime !== null) {
    const end = Date.parse(endTime);

    if (end <= start) {
      context.addIssue({
        code: "custom",
        message: "End time must be after start time",
        path: ["endTime"],
      });
      valid = false;
    }

    if (end > nowTime) {
      context.addIssue({
        code: "custom",
        message: "End time cannot be in the future",
        path: ["endTime"],
      });
      valid = false;
    }
  }

  return valid;
}

function addConflictIssue(
  conflict: StopConflict,
  context: z.RefinementCtx,
): void {
  context.addIssue({
    code: "custom",
    message:
      conflict === "ongoing"
        ? "Only one ongoing stop is allowed per line"
        : "Stop overlaps another stop on this line",
    params: {
      category: "stop-conflict",
      conflict,
    },
  });
}

export function validateNewStop(
  input: unknown,
  existingStops: readonly Stop[],
  now: Date,
) {
  return createStopSchema
    .superRefine((candidate, context) => {
      const validTimes = addTimeIssues(
        candidate.startTime,
        candidate.endTime,
        now,
        context,
      );

      if (!validTimes) {
        return;
      }

      const conflict = findStopConflict(
        {
          line: candidate.line,
          startTime: candidate.startTime,
          endTime: candidate.endTime ?? null,
        },
        existingStops,
        now,
      );

      if (conflict !== null) {
        addConflictIssue(conflict, context);
      }
    })
    .safeParse(input);
}

export function validateStopClosure(
  stop: Stop,
  existingStops: readonly Stop[],
  input: unknown,
  now: Date,
) {
  return closeStopSchema
    .superRefine(({ endTime }, context) => {
      if (stop.endTime !== null) {
        context.addIssue({
          code: "custom",
          message: "Stop is already closed",
          path: ["endTime"],
          params: {
            category: "stop-conflict",
            conflict: "already-closed",
          },
        });
        return;
      }

      const validTimes = addTimeIssues(stop.startTime, endTime, now, context);
      if (!validTimes) {
        return;
      }

      const conflict = findStopConflict(
        { line: stop.line, startTime: stop.startTime, endTime },
        existingStops.filter((existing) => existing.id !== stop.id),
        now,
      );

      if (conflict !== null) {
        addConflictIssue(conflict, context);
      }
    })
    .safeParse(input);
}
