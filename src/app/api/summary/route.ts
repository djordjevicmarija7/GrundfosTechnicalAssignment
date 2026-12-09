import {
  routeErrorResponse,
  searchParamsToObject,
  zodErrorResponse,
} from "@/lib/api/route-errors";
import { summaryQuerySchema } from "@/lib/stops/api-schemas";
import { calculateStopSummary } from "@/lib/stops/calculations";
import { stopStore } from "@/lib/stops/store";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const result = summaryQuerySchema.safeParse(
    searchParamsToObject(url.searchParams),
  );

  if (!result.success) {
    return zodErrorResponse(result.error);
  }

  try {
    const stops = await stopStore.list();
    return Response.json(
      calculateStopSummary(stops, result.data, new Date()),
    );
  } catch (error) {
    return routeErrorResponse(error);
  }
}
