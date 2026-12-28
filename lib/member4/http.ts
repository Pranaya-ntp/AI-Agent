export function jsonResponse(
  body: unknown,
  status = 200,
): Response {
  return Response.json(body, { status });
}

export async function readJsonBody(
  request: Request,
): Promise<{ value: unknown } | { response: Response }> {
  try {
    return { value: await request.json() };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        response: jsonResponse({ error: "Request body must contain valid JSON." }, 400),
      };
    }

    console.error("Unable to read API request body.", error);
    return {
      response: jsonResponse({ error: "Unable to read request body." }, 500),
    };
  }
}
