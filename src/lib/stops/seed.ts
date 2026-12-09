import { LINES } from "./types";
import type { Line, Stop, StopCause } from "./types";
import { validateNewStop } from "./validation";

const WORK_START_MINUTE = 7 * 60;
const WORK_END_MINUTE = 17 * 60;
const MINUTE_MS = 60 * 1000;

const comments = [
  "Restarted after inspection",
  "Waiting for a replacement part",
  "Adjusted tooling before restart",
  "Cleared after a quality check",
];

function createRandomGenerator(): () => number {
  let state = 0x5eed1234;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
}

function randomInteger(
  random: () => number,
  min: number,
  max: number,
): number {
  return min + Math.floor(random() * (max - min + 1));
}

function repeatCause(cause: StopCause, count: number): StopCause[] {
  return Array.from({ length: count }, () => cause);
}

function shuffle<T>(values: T[], random: () => number): T[] {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const otherIndex = randomInteger(random, 0, index);
    [values[index], values[otherIndex]] = [values[otherIndex], values[index]];
  }

  return values;
}

function utcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function addDays(date: Date, count: number): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + count,
    ),
  );
}

function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();
  return day >= 1 && day <= 5;
}

function getOngoingDay(now: Date): Date {
  const today = utcDay(now);
  const minutesToday = now.getUTCHours() * 60 + now.getUTCMinutes();

  if (isWorkingDay(today) && minutesToday >= WORK_START_MINUTE + 5) {
    return today;
  }

  let previousDay = addDays(today, -1);
  while (!isWorkingDay(previousDay)) {
    previousDay = addDays(previousDay, -1);
  }
  return previousDay;
}

function getPreviousWorkingDays(day: Date, count: number): Date[] {
  const days: Date[] = [];

  for (let offset = 1; days.length < count; offset += 1) {
    const candidate = addDays(day, -offset);
    if (isWorkingDay(candidate)) {
      days.push(candidate);
    }
  }

  return days.reverse();
}

function timestampAtMinuteOfDay(day: Date, minute: number): string {
  const dayStart = utcDay(day).getTime();
  return new Date(dayStart + minute * MINUTE_MS).toISOString();
}

function assertSeedIsValid(stops: Stop[], now: Date): void {
  const acceptedStops: Stop[] = [];

  for (const stop of stops) {
    const result = validateNewStop(
      {
        line: stop.line,
        startTime: stop.startTime,
        endTime: stop.endTime,
        cause: stop.cause,
        comment: stop.comment ?? undefined,
      },
      acceptedStops,
      now,
    );

    if (!result.success) {
      const messages = result.error.issues
        .map((issue) => issue.message)
        .join("; ");
      throw new Error(`Seed stop ${stop.id} failed validation: ${messages}`);
    }

    acceptedStops.push(stop);
  }
}

export function generateSeedStops(now: Date): Stop[] {
  if (!Number.isFinite(now.getTime())) {
    throw new RangeError(
      "A valid current time is required to generate seed stops",
    );
  }

  const random = createRandomGenerator();
  const causes = shuffle(
    [
      ...repeatCause("Mechanical failure", 9),
      ...repeatCause("Changeover", 7),
      ...repeatCause("Material shortage", 4),
      ...repeatCause("Quality issue", 3),
      ...repeatCause("Planned maintenance", 2),
      ...repeatCause("Other", 2),
    ],
    random,
  );
  const seedStops: Stop[] = [];
  let stopNumber = 1;
  let causeIndex = 0;

  for (const day of getPreviousWorkingDays(getOngoingDay(now), 9)) {
    for (const line of LINES) {
      const durationMinutes = randomInteger(random, 5, 180);
      const latestStartMinute = WORK_END_MINUTE - durationMinutes;
      const startMinute = randomInteger(
        random,
        WORK_START_MINUTE,
        latestStartMinute,
      );
      const endMinute = startMinute + durationMinutes;

      seedStops.push({
        id: `seed-${String(stopNumber).padStart(3, "0")}`,
        line,
        startTime: timestampAtMinuteOfDay(day, startMinute),
        endTime: timestampAtMinuteOfDay(day, endMinute),
        cause: causes[causeIndex],
        comment:
          random() < 0.25
            ? comments[randomInteger(random, 0, comments.length - 1)]
            : null,
      });

      stopNumber += 1;
      causeIndex += 1;
    }
  }

  const ongoingDay = getOngoingDay(now);
  const ongoingDayStart = utcDay(ongoingDay).getTime();
  const latestStartMs = Math.min(
    now.getTime(),
    ongoingDayStart + WORK_END_MINUTE * MINUTE_MS,
  );
  const availableMinutes = Math.floor(
    (latestStartMs -
      (ongoingDayStart + WORK_START_MINUTE * MINUTE_MS)) /
      MINUTE_MS,
  );

  const ongoingStops: readonly (readonly [Line, StopCause])[] = [
    ["Line 1", "Mechanical failure"],
    ["Line 2", "Changeover"],
  ];

  for (const [line, cause] of ongoingStops) {
    const durationMinutes = Math.min(
      randomInteger(random, 45, 120),
      availableMinutes,
    );
    const startMinute =
      Math.floor((latestStartMs - ongoingDayStart) / MINUTE_MS) -
      durationMinutes;

    seedStops.push({
      id: `seed-${String(stopNumber).padStart(3, "0")}`,
      line,
      startTime: timestampAtMinuteOfDay(ongoingDay, startMinute),
      endTime: null,
      cause,
      comment: null,
    });
    stopNumber += 1;
  }

  assertSeedIsValid(seedStops, now);
  return seedStops;
}
