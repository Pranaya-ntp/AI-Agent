import { listAuditEntries, listAuditEvents } from "../../../lib/member4/auditStore";
import { calculateMetrics } from "../../../lib/member4/metrics";
import { jsonResponse } from "../../../lib/member4/http";

export async function GET(request: Request): Promise<Response> {
  const requestPath = new URL(request.url).pathname;
  if (requestPath !== "/api/dashboard") {
    return jsonResponse({ error: "Dashboard data is unavailable at this path." }, 404);
  }

  const actions = listAuditEntries();
  const metrics = calculateMetrics(
    actions.map(({ classification, decision, latencyMs }) => ({
      classification,
      decision,
      latencyMs,
    })),
  );

  return Response.json(
    {
      actions,
      auditEntries: listAuditEvents(),
      metrics,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
