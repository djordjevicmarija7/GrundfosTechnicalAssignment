import { randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { stopsSchema } from "./schema";
import { generateSeedStops } from "./seed";
import { validateNewStop, validateStopClosure } from "./validation";
import type { Stop } from "./types";

declare global {
  var __lineStopLogFileQueues: Map<string, Promise<void>> | undefined;
  var __lineStopLogStore: StopStore | undefined;
}

const fileQueues =
  (globalThis.__lineStopLogFileQueues ??= new Map<
    string,
    Promise<void>
  >());

function runInFileQueue<T>(
  filePath: string,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = fileQueues.get(filePath) ?? Promise.resolve();
  const result = previous.then(operation);
  fileQueues.set(
    filePath,
    result.then(
      () => undefined,
      () => undefined,
    ),
  );
  return result;
}

function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}

export class StopNotFoundError extends Error {
  constructor(id: string) {
    super(`Stop with id "${id}" was not found`);
    this.name = "StopNotFoundError";
  }
}

export class StopStore {
  private readonly filePath: string;

  constructor(filePath = resolve(process.cwd(), "data", "stops.json")) {
    this.filePath = resolve(filePath);
  }

  list(): Promise<Stop[]> {
    return runInFileQueue(this.filePath, () => this.readStops());
  }

  create(input: unknown): Promise<Stop> {
    return runInFileQueue(this.filePath, async () => {
      const stops = await this.readStops();
      const result = validateNewStop(input, stops, new Date());
      if (!result.success) {
        throw result.error;
      }

      const stop: Stop = {
        id: randomUUID(),
        line: result.data.line,
        startTime: result.data.startTime,
        endTime: result.data.endTime ?? null,
        cause: result.data.cause,
        comment: result.data.comment ?? null,
      };

      await this.writeStops([...stops, stop]);
      return stop;
    });
  }

  close(id: string, input: unknown): Promise<Stop> {
    return runInFileQueue(this.filePath, async () => {
      const stops = await this.readStops();
      const stop = stops.find((candidate) => candidate.id === id);
      if (!stop) {
        throw new StopNotFoundError(id);
      }

      const result = validateStopClosure(stop, stops, input, new Date());
      if (!result.success) {
        throw result.error;
      }

      const closedStop: Stop = { ...stop, endTime: result.data.endTime };
      await this.writeStops(
        stops.map((candidate) =>
          candidate.id === id ? closedStop : candidate,
        ),
      );
      return closedStop;
    });
  }

  private async readStops(): Promise<Stop[]> {
    let contents: string;
    try {
      contents = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (!hasErrorCode(error, "ENOENT")) {
        throw error;
      }

      const seedStops = generateSeedStops(new Date());
      await this.writeStops(seedStops);
      return seedStops;
    }

    const parsedContents: unknown = JSON.parse(contents);
    return stopsSchema.parse(parsedContents);
  }

  private async writeStops(stops: Stop[]): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });

    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    const contents = `${JSON.stringify(stops, null, 2)}\n`;

    try {
      await writeFile(temporaryPath, contents, {
        encoding: "utf8",
        flag: "wx",
      });
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      try {
        await rm(temporaryPath, { force: true });
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write ${this.filePath} or clean up its temporary file`,
        );
      }
      throw error;
    }
  }
}

export const stopStore = globalThis.__lineStopLogStore ??= new StopStore();
