import { json } from './_lib/http.mjs';
import { POST as loginPost } from './_lib/auth/login.mjs';
import { POST as logoutPost } from './_lib/auth/logout.mjs';
import { GET as sessionGet } from './_lib/auth/session.mjs';
import { POST as forgotPost } from './_lib/auth/forgot-password.mjs';
import { POST as resetPost } from './_lib/auth/reset-password.mjs';

function getAction(request) {
  const url = new URL(request.url);
  return (url.searchParams.get('action') || url.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
}

export async function GET(request) {
  if (getAction(request) === 'session') return sessionGet(request);
  return json(404, { error: 'Not found.' });
}

export async function POST(request) {
  const action = getAction(request);
  if (action === 'login') return loginPost(request);
  if (action === 'logout') return logoutPost(request);
  if (action === 'forgot-password') return forgotPost(request);
  if (action === 'reset-password') return resetPost(request);
  return json(404, { error: 'Not found.' });
}
