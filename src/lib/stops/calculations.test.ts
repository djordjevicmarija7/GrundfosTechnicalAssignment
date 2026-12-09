import { describe, expect, it } from "vitest";
import { calculateStopSummary, filterStops } from "./calculations";
import type { Line, Stop, StopCause } from "./types";

const range = {
  from: "2026-12-09T10:00:00.000Z",
  to: "2026-12-09T12:00:00.000Z",
};

function savedStop(
  id: string,
  startTime: string,
  endTime: string | null,
  line: Line = "Line 1",
  cause: StopCause = "Mechanical failure",
): Stop {
  return { id, line, startTime, endTime, cause, comment: null };
}

describe("calculateStopSummary", () => {
  it("clips a stop that crosses the range start", () => {
    const summary = calculateStopSummary(
      [
        savedStop(
          "crossing-start",
          "2026-12-09T09:30:00.000Z",
          "2026-12-09T10:30:00.000Z",
        ),
      ],
      range,
      new Date("2026-12-09T13:00:00.000Z"),
    );

    expect(summary.totalDowntimeMs).toBe(30 * 60 * 1000);
  });

  it("clips a stop that crosses the range end", () => {
    const summary = calculateStopSummary(
      [
        savedStop(
          "crossing-end",
          "2026-12-09T11:30:00.000Z",
          "2026-12-09T12:30:00.000Z",
        ),
      ],
      range,
      new Date("2026-12-09T13:00:00.000Z"),
    );

    expect(summary.totalDowntimeMs).toBe(30 * 60 * 1000);
  });

  it("counts ongoing time only up to now or the range end", () => {
    const ongoing = [
      savedStop("ongoing", "2026-12-09T10:30:00.000Z", null),
    ];

    expect(
      calculateStopSummary(
        ongoing,
        range,
        new Date("2026-12-09T11:00:00.000Z"),
      ).ongoingDowntimeMs,
    ).toBe(30 * 60 * 1000);

    expect(
      calculateStopSummary(
        ongoing,
        range,
        new Date("2026-12-09T13:00:00.000Z"),
      ).ongoingDowntimeMs,
    ).toBe(90 * 60 * 1000);
  });

  it("does not count a stop outside the range", () => {
    const summary = calculateStopSummary(
      [
        savedStop(
          "outside",
          "2026-12-09T08:00:00.000Z",
          "2026-12-09T09:00:00.000Z",
        ),
      ],
      range,
      new Date("2026-12-09T13:00:00.000Z"),
    );

    expect(summary.totalDowntimeMs).toBe(0);
    expect(summary.ongoingDowntimeMs).toBe(0);
  });

  it("sorts line and cause totals from largest to smallest", () => {
    const summary = calculateStopSummary(
      [
        savedStop(
          "largest",
          "2026-12-09T10:00:00.000Z",
          "2026-12-09T12:00:00.000Z",
          "Line 2",
          "Material shortage",
        ),
        savedStop(
          "middle",
          "2026-12-09T10:00:00.000Z",
          "2026-12-09T11:00:00.000Z",
          "Line 1",
          "Mechanical failure",
        ),
        savedStop(
          "smallest",
          "2026-12-09T10:00:00.000Z",
          "2026-12-09T10:30:00.000Z",
          "Line 3",
          "Quality issue",
        ),
      ],
      range,
      new Date("2026-12-09T13:00:00.000Z"),
    );

    expect(summary.downtimeByLine.slice(0, 3).map(({ line }) => line)).toEqual([
      "Line 2",
      "Line 1",
      "Line 3",
    ]);
    expect(
      summary.downtimeByCause.slice(0, 3).map(({ cause }) => cause),
    ).toEqual(["Material shortage", "Mechanical failure", "Quality issue"]);
  });
});

describe("filterStops", () => {
  it("combines line and range filters and returns newest stops first", () => {
    const results = filterStops(
      [
        savedStop(
          "crossing-start",
          "2026-12-09T09:30:00.000Z",
          "2026-12-09T10:30:00.000Z",
        ),
        savedStop(
          "older-match",
          "2026-12-09T10:30:00.000Z",
          "2026-12-09T11:00:00.000Z",
        ),
        savedStop(
          "newer-match",
          "2026-12-09T11:30:00.000Z",
          "2026-12-09T12:30:00.000Z",
        ),
        savedStop(
          "outside-range",
          "2026-12-09T08:00:00.000Z",
          "2026-12-09T09:00:00.000Z",
        ),
        savedStop(
          "other-line",
          "2026-12-09T10:00:00.000Z",
          "2026-12-09T11:00:00.000Z",
          "Line 2",
        ),
      ],
      { line: "Line 1", range },
      new Date("2026-12-09T13:00:00.000Z"),
    );

    expect(results.map(({ id }) => id)).toEqual([
      "newer-match",
      "older-match",
      "crossing-start",
    ]);
  });
});
