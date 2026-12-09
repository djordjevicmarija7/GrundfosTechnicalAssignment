import {
  readJsonBody,
  routeErrorResponse,
} from "@/lib/api/route-errors";
import { stopStore } from "@/lib/stops/store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const { id } = await context.params;
    const stop = await stopStore.close(id, parsedBody.body);
    return Response.json(stop);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
