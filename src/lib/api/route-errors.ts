import { ZodError } from "zod";
import { StopNotFoundError } from "@/lib/stops/store";
import { hasStopConflictIssue } from "@/lib/stops/validation";

function validationErrors(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};

  function add(field: string, message: string): void {
    errors[field] ??= [];
    errors[field].push(message);
  }

  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        add(key, `Unrecognized field: ${key}`);
      }
      continue;
    }

    const field = issue.path.map(String).join(".") || "_form";
    add(field, issue.message);
  }

  return errors;
}

export function zodErrorResponse(error: ZodError): Response {
  const conflict = hasStopConflictIssue(error);

  return Response.json(
    {
      message: conflict ? "Stop conflicts with existing data" : "Invalid input",
      errors: validationErrors(error),
    },
    { status: conflict ? 409 : 400 },
  );
}

export function routeErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) {
    return zodErrorResponse(error);
  }

  if (error instanceof StopNotFoundError) {
    return Response.json(
      {
        message: "Stop not found",
        errors: { id: [error.message] },
      },
      { status: 404 },
    );
  }

  throw error;
}

export async function readJsonBody(
  request: Request,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, body: await request.json() };
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    return {
      ok: false,
      response: Response.json(
        {
          message: "Invalid input",
          errors: { body: ["Request body must be valid JSON"] },
        },
        { status: 400 },
      ),
    };
  }
}

export function searchParamsToObject(
  params: URLSearchParams,
): Record<string, unknown> {
  const valuesByKey = new Map<string, string[]>();

  params.forEach((value, key) => {
    const values = valuesByKey.get(key);
    if (values) {
      values.push(value);
    } else {
      valuesByKey.set(key, [value]);
    }
  });

  const entries = Array.from(valuesByKey, ([key, values]) => [
    key,
    values.length === 1 ? values[0] : values,
  ]);
  return Object.fromEntries(entries);
}
