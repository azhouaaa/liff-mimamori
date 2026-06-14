interface VerifyIdTokenResult {
  sub: string;
  name?: string;
  picture?: string;
}

export const verifyLineIdToken = async (
  idToken: string,
  clientId: string,
): Promise<VerifyIdTokenResult> => {
  const response = await fetch('https://api.line.me/oauth2/v2.1/verify', {
    body: new URLSearchParams({
      client_id: clientId,
      id_token: idToken,
    }),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    method: 'POST',
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to verify LINE ID token: ${errorText}`);
  }

  const payload = (await response.json()) as VerifyIdTokenResult;
  if (!payload.sub) {
    throw new Error('LINE verification payload did not include sub.');
  }

  return payload;
};
