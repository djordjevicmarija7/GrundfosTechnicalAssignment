import { LINES, STOP_CAUSES } from "./types";
import type { Line, Stop, StopCause, UtcDateTime } from "./types";

export type UtcDateRange = {
  from: UtcDateTime;
  to: UtcDateTime;
};

export type StopListFilters = {
  line?: Line;
  range?: UtcDateRange;
};

export type StopSummary = {
  downtimeByLine: { line: Line; downtimeMs: number }[];
  downtimeByCause: { cause: StopCause; downtimeMs: number }[];
  totalDowntimeMs: number;
  ongoingDowntimeMs: number;
};

type RangeBounds = {
  fromMs: number;
  toMs: number;
  nowMs: number;
};

function getRangeBounds(range: UtcDateRange, now: Date): RangeBounds {
  const fromMs = Date.parse(range.from);
  const toMs = Date.parse(range.to);
  const nowMs = now.getTime();

  if (
    !Number.isFinite(fromMs) ||
    !Number.isFinite(toMs) ||
    !Number.isFinite(nowMs) ||
    fromMs >= toMs
  ) {
    throw new RangeError("A valid range and current time are required");
  }

  return { fromMs, toMs, nowMs };
}

function getDowntimeInRange(stop: Stop, bounds: RangeBounds): number {
  const startMs = Date.parse(stop.startTime);
  const stopEndMs =
    stop.endTime === null ? bounds.nowMs : Date.parse(stop.endTime);
  const clippedStart = Math.max(startMs, bounds.fromMs);
  const clippedEnd = Math.min(stopEndMs, bounds.toMs);

  return Math.max(0, clippedEnd - clippedStart);
}

export function calculateStopSummary(
  stops: readonly Stop[],
  range: UtcDateRange,
  now: Date,
): StopSummary {
  const bounds = getRangeBounds(range, now);
  const lineTotals = new Map<Line, number>(
    LINES.map((line): [Line, number] => [line, 0]),
  );
  const causeTotals = new Map<StopCause, number>(
    STOP_CAUSES.map((cause): [StopCause, number] => [cause, 0]),
  );
  let totalDowntimeMs = 0;
  let ongoingDowntimeMs = 0;

  for (const stop of stops) {
    const downtimeMs = getDowntimeInRange(stop, bounds);
    if (downtimeMs === 0) {
      continue;
    }

    lineTotals.set(
      stop.line,
      (lineTotals.get(stop.line) ?? 0) + downtimeMs,
    );
    causeTotals.set(
      stop.cause,
      (causeTotals.get(stop.cause) ?? 0) + downtimeMs,
    );
    totalDowntimeMs += downtimeMs;

    if (stop.endTime === null) {
      ongoingDowntimeMs += downtimeMs;
    }
  }

  const downtimeByLine = LINES.map((line) => ({
    line,
    downtimeMs: lineTotals.get(line) ?? 0,
  })).sort((left, right) => right.downtimeMs - left.downtimeMs);

  const downtimeByCause = STOP_CAUSES.map((cause) => ({
    cause,
    downtimeMs: causeTotals.get(cause) ?? 0,
  })).sort((left, right) => right.downtimeMs - left.downtimeMs);

  return {
    downtimeByLine,
    downtimeByCause,
    totalDowntimeMs,
    ongoingDowntimeMs,
  };
}

export function filterStops(
  stops: readonly Stop[],
  filters: StopListFilters,
  now: Date,
): Stop[] {
  const bounds = filters.range
    ? getRangeBounds(filters.range, now)
    : undefined;

  return stops
    .filter((stop) => {
      if (filters.line !== undefined && stop.line !== filters.line) {
        return false;
      }

      return bounds === undefined || getDowntimeInRange(stop, bounds) > 0;
    })
    .sort(
      (left, right) =>
        Date.parse(right.startTime) - Date.parse(left.startTime),
    );
}
