export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => typeof item === "string")
  );
}

export function apiErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) {
    return fallback;
  }

  const messages: string[] = [];
  if (isRecord(payload.errors)) {
    for (const value of Object.values(payload.errors)) {
      if (isStringArray(value)) {
        messages.push(...value);
      }
    }
  }

  if (messages.length > 0) {
    return messages.join(" ");
  }

  return typeof payload.message === "string" ? payload.message : fallback;
}
