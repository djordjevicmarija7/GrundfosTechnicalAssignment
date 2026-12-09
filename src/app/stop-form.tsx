"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LINES, STOP_CAUSES, type Line, type StopCause } from "@/lib/stops/types";

type FormField = "line" | "startTime" | "endTime" | "cause" | "comment";
type FormErrors = Partial<Record<FormField | "_form", string[]>>;

function formatDateTimeLocal(date: Date): string {
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => typeof item === "string")
  );
}

function isFormField(field: string): field is FormField {
  return (
    field === "line" ||
    field === "startTime" ||
    field === "endTime" ||
    field === "cause" ||
    field === "comment"
  );
}

function serverErrors(payload: unknown): FormErrors {
  const fallbackMessage = "Could not save the stop. Please try again.";
  if (!isRecord(payload)) {
    return { _form: [fallbackMessage] };
  }

  const responseMessage =
    typeof payload.message === "string" ? payload.message : fallbackMessage;
  const rawErrors = payload.errors;
  if (!isRecord(rawErrors)) {
    return { _form: [responseMessage] };
  }

  const errors: FormErrors = {};
  for (const [field, value] of Object.entries(rawErrors)) {
    if (!isStringArray(value) || value.length === 0) {
      continue;
    }

    if (field === "_form") {
      errors._form = [...(errors._form ?? []), ...value];
    } else if (isFormField(field)) {
      errors[field] = [...(errors[field] ?? []), ...value];
    } else {
      errors._form = [...(errors._form ?? []), ...value];
    }
  }

  if (Object.keys(errors).length === 0) {
    errors._form = [responseMessage];
  }

  return errors;
}

function isLine(value: string): value is Line {
  return LINES.some((line) => line === value);
}

function isStopCause(value: string): value is StopCause {
  return STOP_CAUSES.some((cause) => cause === value);
}

function FieldError({
  id,
  messages,
}: {
  id: string;
  messages: string[] | undefined;
}) {
  if (!messages?.length) {
    return null;
  }

  return (
    <div className="field-errors" id={id} role="alert">
      {messages.map((message, index) => (
        <p key={`${message}-${index}`}>{message}</p>
      ))}
    </div>
  );
}

export default function StopForm() {
  const [line, setLine] = useState<Line>(LINES[0]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [cause, setCause] = useState<StopCause>(STOP_CAUSES[0]);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setStartTime(formatDateTimeLocal(new Date()));
  }, []);

  function clearFieldError(field: FormField): void {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setSuccessMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrors({});
    setSuccessMessage("");
    setIsSubmitting(true);

    try {
      const trimmedComment = comment.trim();
      const body = {
        line,
        startTime: startTime ? new Date(startTime).toISOString() : "",
        ...(endTime ? { endTime: new Date(endTime).toISOString() } : {}),
        cause,
        ...(trimmedComment ? { comment: trimmedComment } : {}),
      };

      const response = await fetch("/api/stops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        setErrors(serverErrors(payload));
        return;
      }

      setLine(LINES[0]);
      setStartTime(formatDateTimeLocal(new Date()));
      setEndTime("");
      setCause(STOP_CAUSES[0]);
      setComment("");
      setSuccessMessage("Stop saved.");
    } catch {
      setErrors({
        _form: ["Could not reach the server. Please try again."],
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="form-card" aria-labelledby="form-title">
      <h2 id="form-title">Log a stop</h2>
      <p className="form-intro">Enter the details of the line stoppage.</p>

      <form onSubmit={handleSubmit}>
        <div className="form-fields">
          <div className="form-field">
            <label htmlFor="line">Line</label>
            <select
              id="line"
              name="line"
              value={line}
              aria-invalid={Boolean(errors.line)}
              aria-describedby={errors.line ? "line-error" : undefined}
              onChange={(event) => {
                if (isLine(event.currentTarget.value)) {
                  setLine(event.currentTarget.value);
                }
                clearFieldError("line");
              }}
            >
              {LINES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <FieldError id="line-error" messages={errors.line} />
          </div>

          <div className="form-field">
            <label htmlFor="startTime">Start time</label>
            <input
              id="startTime"
              name="startTime"
              type="datetime-local"
              value={startTime}
              aria-invalid={Boolean(errors.startTime)}
              aria-describedby={
                errors.startTime ? "startTime-error" : undefined
              }
              onChange={(event) => {
                setStartTime(event.currentTarget.value);
                clearFieldError("startTime");
              }}
            />
            <FieldError
              id="startTime-error"
              messages={errors.startTime}
            />
          </div>

          <div className="form-field">
            <label htmlFor="endTime">End time <span>(optional)</span></label>
            <input
              id="endTime"
              name="endTime"
              type="datetime-local"
              value={endTime}
              aria-invalid={Boolean(errors.endTime)}
              aria-describedby={errors.endTime ? "endTime-error" : undefined}
              onChange={(event) => {
                setEndTime(event.currentTarget.value);
                clearFieldError("endTime");
              }}
            />
            <FieldError id="endTime-error" messages={errors.endTime} />
            <p className="field-hint">Leave empty if the stop is ongoing.</p>
          </div>

          <div className="form-field">
            <label htmlFor="cause">Cause</label>
            <select
              id="cause"
              name="cause"
              value={cause}
              aria-invalid={Boolean(errors.cause)}
              aria-describedby={errors.cause ? "cause-error" : undefined}
              onChange={(event) => {
                if (isStopCause(event.currentTarget.value)) {
                  setCause(event.currentTarget.value);
                }
                clearFieldError("cause");
              }}
            >
              {STOP_CAUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <FieldError id="cause-error" messages={errors.cause} />
          </div>

          <div className="form-field">
            <label htmlFor="comment">Comment <span>(optional)</span></label>
            <textarea
              id="comment"
              name="comment"
              maxLength={500}
              value={comment}
              aria-invalid={Boolean(errors.comment)}
              aria-describedby={errors.comment ? "comment-error" : undefined}
              onChange={(event) => {
                setComment(event.currentTarget.value);
                clearFieldError("comment");
              }}
            />
            <FieldError id="comment-error" messages={errors.comment} />
            <p className="field-hint">{comment.length}/500 characters</p>
          </div>
        </div>

        <div className="form-actions">
          {errors._form?.map((message, index) => (
            <p className="form-error" key={`${message}-${index}`} role="alert">
              {message}
            </p>
          ))}
          {successMessage && (
            <p className="form-success" role="status">
              {successMessage}
            </p>
          )}
          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save stop"}
          </button>
        </div>
      </form>
    </section>
  );
}
