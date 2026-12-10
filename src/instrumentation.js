export async function onRequestError(error, _request, context) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { recordServerError } = await import("./lib/server-diagnostics");
  recordServerError(context.routePath, context.routeType, error?.digest);
}
