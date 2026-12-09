import { describe, expect, it } from "vitest";
import {
  isValidLocalDate,
  localDateRangeToUtc,
  shiftLocalDate,
} from "./local-date-range";

describe("local date ranges", () => {
  it("uses local midnights on both sides of a daylight-saving change", () => {
    const previousTimezone = process.env.TZ;
    process.env.TZ = "America/New_York";

    try {
      expect(localDateRangeToUtc("2026-03-08", "2026-03-08")).toEqual({
        from: "2026-03-08T05:00:00.000Z",
        to: "2026-03-09T04:00:00.000Z",
      });
    } finally {
      if (previousTimezone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTimezone;
      }
    }
  });

  it("shifts dates by calendar day and rejects invalid dates", () => {
    expect(shiftLocalDate("2024-02-28", 1)).toBe("2024-02-29");
    expect(isValidLocalDate("2026-02-29")).toBe(false);
    expect(isValidLocalDate("2026-03-08")).toBe(true);
  });
});
