"use client";

import { useEffect, useState, type FormEvent } from "react";
import { localDateTimeInputValue } from "@/lib/stops/local-date-range";
import type { Stop } from "@/lib/stops/types";
import { apiErrorMessage } from "./api-error-message";

function formatLocalTime(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatDuration(durationMs: number): string {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  parts.push(`${minutes}m`);

  return parts.join(" ");
}

export default function StopRow({
  stop,
  now,
  onClosed,
}: {
  stop: Stop;
  now: Date;
  onClosed: () => void;
}) {
  const [endTime, setEndTime] = useState("");
  const [error, setError] = useState("");
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    setEndTime(localDateTimeInputValue(new Date()));
  }, []);

  async function handleClose(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setIsClosing(true);

    try {
      const response = await fetch(`/api/stops/${encodeURIComponent(stop.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endTime: endTime ? new Date(endTime).toISOString() : "",
        }),
      });

      if (!response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        setError(apiErrorMessage(payload, "Could not close this stop."));
        return;
      }

      onClosed();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsClosing(false);
    }
  }

  const durationMs =
    (stop.endTime === null ? now.getTime() : Date.parse(stop.endTime)) -
    Date.parse(stop.startTime);

  return (
    <article className="stop-row">
      <header className="stop-row-header">
        <h3>{stop.line}</h3>
        <span className="stop-cause">{stop.cause}</span>
      </header>

      <dl className="stop-details">
        <div>
          <dt>Start</dt>
          <dd>{formatLocalTime(stop.startTime)}</dd>
        </div>
        <div>
          <dt>End</dt>
          <dd>
            {stop.endTime === null ? (
              <span className="ongoing-label">Ongoing</span>
            ) : (
              formatLocalTime(stop.endTime)
            )}
          </dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{formatDuration(durationMs)}</dd>
        </div>
        <div className="stop-comment">
          <dt>Comment</dt>
          <dd>{stop.comment || "—"}</dd>
        </div>
      </dl>

      {stop.endTime === null && (
        <form className="close-stop-form" onSubmit={handleClose}>
          <label htmlFor={`close-time-${stop.id}`}>End time</label>
          <input
            id={`close-time-${stop.id}`}
            type="datetime-local"
            value={endTime}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `close-error-${stop.id}` : undefined}
            onChange={(event) => {
              setEndTime(event.currentTarget.value);
              setError("");
            }}
          />
          <button
            className="submit-button"
            type="submit"
            disabled={isClosing}
          >
            {isClosing ? "Closing..." : "Close"}
          </button>
          {error && (
            <p
              className="row-error"
              id={`close-error-${stop.id}`}
              role="alert"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </article>
  );
}
