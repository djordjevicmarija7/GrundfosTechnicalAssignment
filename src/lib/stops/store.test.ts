import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { StopStore } from "./store";
import { LINES } from "./types";

describe("StopStore", () => {
  it("does not lose parallel non-overlapping creates", async () => {
    const directory = await mkdtemp(join(tmpdir(), "line-stop-store-"));

    try {
      const store = new StopStore(join(directory, "stops.json"));
      const secondStore = new StopStore(join(directory, "stops.json"));
      const before = await store.list();
      const inputs = Array.from({ length: 20 }, (_, index) => {
        const lineIndex = index % LINES.length;
        const stopIndexOnLine = Math.floor(index / LINES.length);
        const startTime = new Date(
          Date.UTC(2025, 0, 6, 7 + stopIndexOnLine),
        );

        return {
          line: LINES[lineIndex],
          startTime: startTime.toISOString(),
          endTime: new Date(startTime.getTime() + 10 * 60 * 1000).toISOString(),
          cause: "Mechanical failure",
        };
      });

      const createdStops = await Promise.all(
        inputs.map((input, index) =>
          (index % 2 === 0 ? store : secondStore).create(input),
        ),
      );
      const storedStops = await store.list();
      const storedIds = new Set(storedStops.map((stop) => stop.id));

      expect(storedStops).toHaveLength(before.length + inputs.length);
      expect(createdStops).toHaveLength(inputs.length);
      expect(createdStops.every((stop) => storedIds.has(stop.id))).toBe(true);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
