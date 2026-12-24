import { json } from './_lib/http.mjs';
import { POST as eventPost } from './_lib/analytics/event.mjs';
import { GET as summaryGet } from './_lib/analytics/summary.mjs';
import { POST as adminPost } from './_lib/analytics/admin.mjs';

function getAction(request) {
  const url = new URL(request.url);
  return (url.searchParams.get('action') || url.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
}

export async function GET(request) {
  if (getAction(request) === 'summary') return summaryGet(request);
  return json(404, { error: 'Not found.' });
}

export async function POST(request) {
  const action = getAction(request);
  if (action === 'event') return eventPost(request);
  if (action === 'admin') return adminPost(request);
  return json(404, { error: 'Not found.' });
}
