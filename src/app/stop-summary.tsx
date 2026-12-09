"use client";

import { useEffect, useState } from "react";
import { localDateRangeToUtc, isValidLocalDate } from "@/lib/stops/local-date-range";
import type { StopSummary as StopSummaryData } from "@/lib/stops/calculations";
import { LINES, STOP_CAUSES, type Line, type StopCause } from "@/lib/stops/types";
import { apiErrorMessage, isRecord } from "./api-error-message";

type SummaryRow = {
  label: string;
  downtimeMs: number;
};

function isLine(value: unknown): value is Line {
  return typeof value === "string" && LINES.some((line) => line === value);
}

function isCause(value: unknown): value is StopCause {
  return (
    typeof value === "string" &&
    STOP_CAUSES.some((cause) => cause === value)
  );
}

function isSummary(value: unknown): value is StopSummaryData {
  if (
    !isRecord(value) ||
    typeof value.totalDowntimeMs !== "number" ||
    !Number.isFinite(value.totalDowntimeMs) ||
    typeof value.ongoingDowntimeMs !== "number" ||
    !Number.isFinite(value.ongoingDowntimeMs) ||
    !Array.isArray(value.downtimeByLine) ||
    !Array.isArray(value.downtimeByCause)
  ) {
    return false;
  }

  const validLines = value.downtimeByLine.every(
    (row: unknown) =>
      isRecord(row) &&
      isLine(row.line) &&
      typeof row.downtimeMs === "number" &&
      Number.isFinite(row.downtimeMs),
  );
  const validCauses = value.downtimeByCause.every(
    (row: unknown) =>
      isRecord(row) &&
      isCause(row.cause) &&
      typeof row.downtimeMs === "number" &&
      Number.isFinite(row.downtimeMs),
  );

  return validLines && validCauses;
}

function formatDuration(durationMs: number): string {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours === 0 ? `${minutes}m` : `${hours}h ${minutes}m`;
}

function DowntimeTable({
  title,
  dimension,
  rows,
}: {
  title: string;
  dimension: string;
  rows: SummaryRow[];
}) {
  const maximum = Math.max(0, ...rows.map((row) => row.downtimeMs));

  return (
    <section className="summary-card" aria-label={title}>
      <h3>{title}</h3>
      <table className="summary-table">
        <thead>
          <tr>
            <th scope="col">{dimension}</th>
            <th scope="col">Downtime</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const percentage =
              maximum === 0 ? 0 : (row.downtimeMs / maximum) * 100;

            return (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  <div className="summary-value">
                    <span>{formatDuration(row.downtimeMs)}</span>
                    <span className="summary-bar-track" aria-hidden="true">
                      <span
                        className="summary-bar"
                        style={{ width: `${percentage}%` }}
                      />
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default function StopSummary({
  refreshVersion,
  dateRange,
}: {
  refreshVersion: number;
  dateRange: { fromDate: string; toDate: string } | null;
}) {
  const [summary, setSummary] = useState<StopSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const fromDate = dateRange?.fromDate;
  const toDate = dateRange?.toDate;

  useEffect(() => {
    if (!fromDate || !toDate) {
      setSummary(null);
      setError("");
      setIsLoading(false);
      return;
    }

    if (!isValidLocalDate(fromDate) || !isValidLocalDate(toDate)) {
      setSummary(null);
      setError("Choose valid dates to see a summary.");
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadSummary(
      selectedFromDate: string,
      selectedToDate: string,
    ): Promise<void> {
      setIsLoading(true);
      setError("");
      setSummary(null);

      try {
        const range = localDateRangeToUtc(
          selectedFromDate,
          selectedToDate,
        );
        const params = new URLSearchParams({
          from: range.from,
          to: range.to,
        });
        const response = await fetch(`/api/summary?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload: unknown = await response.json();

        if (controller.signal.aborted) {
          return;
        }

        if (!response.ok) {
          setSummary(null);
          setError(apiErrorMessage(payload, "Could not load the summary."));
          return;
        }

        if (!isSummary(payload)) {
          setSummary(null);
          setError("The server returned an invalid summary.");
          return;
        }

        setSummary(payload);
      } catch {
        if (!controller.signal.aborted) {
          setSummary(null);
          setError("Could not load the summary. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadSummary(fromDate, toDate);
    return () => controller.abort();
  }, [fromDate, refreshVersion, toDate]);

  return (
    <section className="summary-section" aria-labelledby="summary-title">
      <h2 id="summary-title">Downtime summary</h2>

      {!fromDate || !toDate ? (
        <p className="summary-message">
          Choose both dates above to see a downtime summary.
        </p>
      ) : (
        <>
          {isLoading && !summary && (
            <p className="summary-message" role="status">
              Loading summary...
            </p>
          )}
          {error && (
            <p className="summary-error" role="alert">
              {error}
            </p>
          )}
          {!isLoading && !error && summary?.totalDowntimeMs === 0 && (
            <p className="summary-message">
              No downtime falls in this date range.
            </p>
          )}
          {summary && summary.totalDowntimeMs > 0 && !error && (
            <>
              {summary.ongoingDowntimeMs > 0 && (
                <p className="ongoing-summary">
                  Includes {formatDuration(summary.ongoingDowntimeMs)} from
                  ongoing stops.
                </p>
              )}
              <div className="summary-tables">
                <DowntimeTable
                  title="Downtime by line"
                  dimension="Line"
                  rows={summary.downtimeByLine.map((row) => ({
                    label: row.line,
                    downtimeMs: row.downtimeMs,
                  }))}
                />
                <DowntimeTable
                  title="Downtime by cause"
                  dimension="Cause"
                  rows={summary.downtimeByCause.map((row) => ({
                    label: row.cause,
                    downtimeMs: row.downtimeMs,
                  }))}
                />
              </div>
              {summary.ongoingDowntimeMs > 0 && (
                <p className="summary-note">
                  Ongoing stops count up to now, or up to the end of the
                  selected range if that comes first.
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
