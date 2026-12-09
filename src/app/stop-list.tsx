"use client";

import { useEffect, useState } from "react";
import {
  isValidLocalDate,
  localDateRangeToUtc,
  localDateString,
  shiftLocalDate,
} from "@/lib/stops/local-date-range";
import { LINES, STOP_CAUSES, type Line, type Stop } from "@/lib/stops/types";
import { apiErrorMessage, isRecord } from "./api-error-message";
import StopRow from "./stop-row";

type LineFilter = Line | "all";

type StopFilters = {
  line: LineFilter;
  fromDate: string;
  toDate: string;
};

function isLine(value: unknown): value is Line {
  return typeof value === "string" && LINES.some((line) => line === value);
}

function isStopCause(value: unknown): value is Stop["cause"] {
  return (
    typeof value === "string" &&
    STOP_CAUSES.some((cause) => cause === value)
  );
}

function isStop(value: unknown): value is Stop {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isLine(value.line) &&
    typeof value.startTime === "string" &&
    (typeof value.endTime === "string" || value.endTime === null) &&
    isStopCause(value.cause) &&
    (typeof value.comment === "string" || value.comment === null)
  );
}

function parseStops(payload: unknown): Stop[] | null {
  if (!Array.isArray(payload)) {
    return null;
  }

  const stops: Stop[] = [];
  for (const value of payload as unknown[]) {
    if (!isStop(value)) {
      return null;
    }
    stops.push(value);
  }

  return stops;
}

function localDefaultFilters(): StopFilters {
  const toDate = localDateString(new Date());
  return {
    line: "all",
    fromDate: shiftLocalDate(toDate, -6),
    toDate,
  };
}

export default function StopList({
  refreshVersion,
  onClosed,
  onDateRangeChange,
}: {
  refreshVersion: number;
  onClosed: () => void;
  onDateRangeChange: (fromDate: string, toDate: string) => void;
}) {
  const [filters, setFilters] = useState<StopFilters>({
    line: "all",
    fromDate: "",
    toDate: "",
  });
  const [filtersReady, setFiltersReady] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lineParam = params.get("line");
    const line = isLine(lineParam) ? lineParam : "all";
    const fromDate = params.get("from");
    const toDate = params.get("to");

    if (
      params.has("from") &&
      params.has("to") &&
      fromDate === "" &&
      toDate === ""
    ) {
      setFilters({ line, fromDate: "", toDate: "" });
    } else if (isValidLocalDate(fromDate) && isValidLocalDate(toDate)) {
      setFilters({ line, fromDate, toDate });
    } else {
      setFilters({ ...localDefaultFilters(), line });
    }
    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) {
      return;
    }

    const url = new URL(window.location.href);
    if (filters.line === "all") {
      url.searchParams.delete("line");
    } else {
      url.searchParams.set("line", filters.line);
    }
    url.searchParams.set("from", filters.fromDate);
    url.searchParams.set("to", filters.toDate);
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
    onDateRangeChange(filters.fromDate, filters.toDate);
  }, [filters, filtersReady, onDateRangeChange]);

  useEffect(() => {
    if (!filtersReady) {
      return;
    }

    const controller = new AbortController();

    async function loadStops(): Promise<void> {
      setIsLoading(true);
      setError("");

      const noDateRange = filters.fromDate === "" && filters.toDate === "";
      const validDateRange =
        isValidLocalDate(filters.fromDate) &&
        isValidLocalDate(filters.toDate);

      if (!noDateRange && !validDateRange) {
        setStops([]);
        setLoadedAt(null);
        setError("Choose both dates, or clear both to show all dates.");
        setIsLoading(false);
        return;
      }

      try {
        const params = new URLSearchParams();
        if (!noDateRange) {
          const range = localDateRangeToUtc(
            filters.fromDate,
            filters.toDate,
          );
          params.set("from", range.from);
          params.set("to", range.to);
        }
        if (filters.line !== "all") {
          params.set("line", filters.line);
        }

        const query = params.toString();
        const response = await fetch(
          query ? `/api/stops?${query}` : "/api/stops",
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        const payload: unknown = await response.json();
        if (controller.signal.aborted) {
          return;
        }

        if (!response.ok) {
          setStops([]);
          setError(apiErrorMessage(payload, "Could not load stops."));
          return;
        }

        const nextStops = parseStops(payload);
        if (nextStops === null) {
          setStops([]);
          setError("The server returned an invalid stop list.");
          return;
        }

        setStops(nextStops);
        setLoadedAt(new Date());
      } catch {
        if (!controller.signal.aborted) {
          setStops([]);
          setError("Could not load stops. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadStops();
    return () => controller.abort();
  }, [
    filters.fromDate,
    filters.line,
    filters.toDate,
    filtersReady,
    refreshVersion,
  ]);

  function updateFilters(update: Partial<StopFilters>): void {
    setFilters((current) => ({ ...current, ...update }));
  }

  return (
    <section className="stops-section" aria-labelledby="stops-title">
      <h2 id="stops-title">Stops</h2>
      <div className="stop-filters">
        <label className="stop-filter" htmlFor="filter-line">
          Line
          <select
            id="filter-line"
            value={filters.line}
            onChange={(event) => {
              const value = event.currentTarget.value;
              updateFilters({ line: isLine(value) ? value : "all" });
            }}
          >
            <option value="all">All lines</option>
            {LINES.map((line) => (
              <option key={line} value={line}>
                {line}
              </option>
            ))}
          </select>
        </label>
        <label className="stop-filter" htmlFor="filter-from">
          From
          <input
            id="filter-from"
            type="date"
            value={filters.fromDate}
            onChange={(event) =>
              updateFilters({ fromDate: event.currentTarget.value })
            }
          />
        </label>
        <label className="stop-filter" htmlFor="filter-to">
          To
          <input
            id="filter-to"
            type="date"
            value={filters.toDate}
            onChange={(event) =>
              updateFilters({ toDate: event.currentTarget.value })
            }
          />
        </label>
        <p className="filter-hint">Clear both dates to include all dates.</p>
      </div>

      {isLoading && stops.length === 0 && (
        <p className="list-status" role="status">
          Loading stops...
        </p>
      )}
      {isLoading && stops.length > 0 && (
        <p className="list-status" role="status">
          Refreshing stops...
        </p>
      )}
      {error && (
        <p className="list-error" role="alert">
          {error}
        </p>
      )}
      {filtersReady && !isLoading && !error && stops.length === 0 && (
        <p className="list-status">No stops match these filters.</p>
      )}
      {!error && stops.length > 0 && loadedAt && (
        <div className="stop-list">
          {stops.map((stop) => (
            <StopRow
              key={stop.id}
              stop={stop}
              now={loadedAt}
              onClosed={onClosed}
            />
          ))}
        </div>
      )}
    </section>
  );
}
