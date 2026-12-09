import { describe, expect, it } from "vitest";
import { validateNewStop, validateStopClosure } from "./validation";
import type { Stop } from "./types";

const now = new Date("2026-12-09T12:00:00.000Z");

const newStop = {
  line: "Line 1",
  startTime: "2026-12-09T10:00:00.000Z",
  cause: "Mechanical failure",
};

function savedStop(
  id: string,
  startTime: string,
  endTime: string | null,
): Stop {
  return {
    id,
    line: "Line 1",
    startTime,
    endTime,
    cause: "Mechanical failure",
    comment: null,
  };
}

describe("stop validation", () => {
  it("rejects invalid time ordering and future times", () => {
    const invalidStops = [
      { ...newStop, endTime: "2026-12-09T09:59:59.999Z" },
      { ...newStop, endTime: "2026-12-09T10:00:00.000Z" },
      { ...newStop, startTime: "2026-12-09T12:00:00.001Z" },
      { ...newStop, endTime: "2026-12-09T12:00:00.001Z" },
    ];

    for (const input of invalidStops) {
      const result = validateNewStop(input, [], now);
      expect(result.success).toBe(false);
    }
  });

  it("rejects overlapping stops on one line but allows adjacent stops", () => {
    const existing = [
      savedStop(
        "existing",
        "2026-12-09T10:00:00.000Z",
        "2026-12-09T11:00:00.000Z",
      ),
    ];

    expect(
      validateNewStop(
        {
          ...newStop,
          startTime: "2026-12-09T10:30:00.000Z",
          endTime: "2026-12-09T11:30:00.000Z",
        },
        existing,
        now,
      ).success,
    ).toBe(false);

    expect(
      validateNewStop(
        {
          ...newStop,
          startTime: "2026-12-09T11:00:00.000Z",
          endTime: "2026-12-09T11:30:00.000Z",
        },
        existing,
        now,
      ).success,
    ).toBe(true);

    expect(
      validateNewStop(
        {
          ...newStop,
          startTime: "2026-12-09T09:00:00.000Z",
          endTime: "2026-12-09T10:00:00.000Z",
        },
        existing,
        now,
      ).success,
    ).toBe(true);
  });

  it("rejects a second ongoing stop on the same line, even at now", () => {
    const result = validateNewStop(
      { ...newStop, startTime: now.toISOString() },
      [savedStop("ongoing", "2026-12-09T11:00:00.000Z", null)],
      now,
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some(
          (issue) =>
            issue.code === "custom" &&
            issue.params?.category === "stop-conflict" &&
            issue.params?.conflict === "ongoing",
        ),
      ).toBe(true);
    }
  });

  it("rejects closing a stop that is already closed", () => {
    const closedStop = savedStop(
      "closed",
      "2026-12-09T10:00:00.000Z",
      "2026-12-09T11:00:00.000Z",
    );
    const result = validateStopClosure(
      closedStop,
      [closedStop],
      { endTime: "2026-12-09T11:30:00.000Z" },
      now,
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some(
          (issue) =>
            issue.code === "custom" &&
            issue.params?.category === "stop-conflict" &&
            issue.params?.conflict === "already-closed",
        ),
      ).toBe(true);
    }
  });

  it("allows closing an ongoing stop without conflicting with itself", () => {
    const ongoingStop = savedStop(
      "ongoing",
      "2026-12-09T11:00:00.000Z",
      null,
    );
    const result = validateStopClosure(
      ongoingStop,
      [ongoingStop],
      { endTime: "2026-12-09T11:30:00.000Z" },
      now,
    );

    expect(result.success).toBe(true);
  });
});
