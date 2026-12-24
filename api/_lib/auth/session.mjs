import { json } from '../http.mjs';
import { isNeonAuthConfigured, verifyOwnerAccess } from '../owner-auth.mjs';

export async function GET(request) {
  const auth = await verifyOwnerAccess(request);
  if (auth.ok) {
    return json(200, {
      authenticated: true,
      method: auth.method,
      email: auth.email,
      authConfigured: isNeonAuthConfigured()
    });
  }
  return json(200, {
    authenticated: false,
    authConfigured: isNeonAuthConfigured()
  });
}
