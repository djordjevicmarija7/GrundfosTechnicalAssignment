import {
  routeErrorResponse,
  readJsonBody,
  searchParamsToObject,
  zodErrorResponse,
} from "@/lib/api/route-errors";
import { stopListQuerySchema } from "@/lib/stops/api-schemas";
import { filterStops } from "@/lib/stops/calculations";
import { stopStore } from "@/lib/stops/store";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const result = stopListQuerySchema.safeParse(
    searchParamsToObject(url.searchParams),
  );

  if (!result.success) {
    return zodErrorResponse(result.error);
  }

  const { line, from, to } = result.data;
  const range = from !== undefined && to !== undefined ? { from, to } : undefined;

  try {
    const stops = await stopStore.list();
    return Response.json(
      filterStops(
        stops,
        {
          ...(line === undefined ? {} : { line }),
          ...(range === undefined ? {} : { range }),
        },
        new Date(),
      ),
    );
  } catch (error) {
    return routeErrorResponse(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const stop = await stopStore.create(parsedBody.body);
    return Response.json(stop, { status: 201 });
  } catch (error) {
    return routeErrorResponse(error);
  }
}
