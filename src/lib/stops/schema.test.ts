import { describe, expect, it } from "vitest";
import { createStopSchema } from "./schema";

describe("createStopSchema", () => {
  it("accepts an ongoing stop with no end time or comment", () => {
    const result = createStopSchema.safeParse({
      line: "Line 1",
      startTime: "2026-12-09T08:30:00.000Z",
      cause: "Mechanical failure",
    });

    expect(result.success).toBe(true);
  });

  it("rejects unknown lines and non-UTC timestamps", () => {
    const result = createStopSchema.safeParse({
      line: "Line 4",
      startTime: "2026-12-09T09:30:00+01:00",
      cause: "Mechanical failure",
    });

    expect(result.success).toBe(false);
  });
});
