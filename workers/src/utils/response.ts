interface ErrorBody {
  code: string;
  message: string;
}

interface JsonInit {
  requestId: string;
  status?: number;
}

export const createCorsHeaders = () => ({
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Internal-API-Key',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json; charset=utf-8',
});

export const jsonSuccess = (data: unknown, { requestId, status = 200 }: JsonInit): Response =>
  new Response(
    JSON.stringify({
      data,
      error: null,
      requestId,
      success: true,
    }),
    {
      headers: createCorsHeaders(),
      status,
    },
  );

export const jsonError = (
  error: ErrorBody,
  { requestId, status = 400 }: JsonInit,
): Response =>
  new Response(
    JSON.stringify({
      data: null,
      error,
      requestId,
      success: false,
    }),
    {
      headers: createCorsHeaders(),
      status,
    },
  );

export const handleOptions = (): Response =>
  new Response(null, {
    headers: createCorsHeaders(),
    status: 204,
  });
