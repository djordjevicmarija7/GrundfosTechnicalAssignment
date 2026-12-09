import { describe, expect, it } from "vitest";
import { generateSeedStops } from "./seed";

const moments = [
  new Date("2026-12-09T07:01:00.000Z"),
  new Date("2026-12-09T20:30:00.000Z"),
  new Date("2026-12-12T23:30:00.000Z"),
  new Date("2026-12-13T23:30:00.000Z"),
];

const minuteMs = 60 * 1000;

describe("generateSeedStops", () => {
  it("creates a valid 29-stop seed across different times of the week", () => {
    for (const now of moments) {
      const stops = generateSeedStops(now);
      const ongoingStops = stops.filter((stop) => stop.endTime === null);
      const closedStops = stops.filter((stop) => stop.endTime !== null);

      expect(stops).toHaveLength(29);
      expect(ongoingStops).toHaveLength(2);
      expect(new Set(ongoingStops.map((stop) => stop.line)).size).toBe(2);
      expect(closedStops).toHaveLength(27);

      for (const stop of ongoingStops) {
        const elapsedMs = now.getTime() - Date.parse(stop.startTime);
        expect(elapsedMs).toBeGreaterThanOrEqual(30 * minuteMs);
        expect(elapsedMs).toBeLessThanOrEqual(120 * minuteMs);
      }

      for (const stop of closedStops) {
        if (stop.endTime === null) {
          continue;
        }

        const start = new Date(stop.startTime);
        const end = new Date(stop.endTime);
        const startMinute = start.getUTCHours() * 60 + start.getUTCMinutes();
        const endMinute = end.getUTCHours() * 60 + end.getUTCMinutes();
        const startDay = Date.UTC(
          start.getUTCFullYear(),
          start.getUTCMonth(),
          start.getUTCDate(),
        );
        const currentDay = Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate(),
        );

        expect(start.getUTCDay()).toBeGreaterThanOrEqual(1);
        expect(start.getUTCDay()).toBeLessThanOrEqual(5);
        expect(startDay).toBeLessThan(currentDay);
        expect(startMinute).toBeGreaterThanOrEqual(7 * 60);
        expect(endMinute).toBeLessThanOrEqual(17 * 60);
      }
    }
  });
});
