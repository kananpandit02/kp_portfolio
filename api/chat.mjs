import netlifyChat from '../netlify/functions/chat.mjs';
import { clientIp } from './_lib/http.mjs';

// Vercel adapter wrapping the battle-tested KAI handler in netlify/functions/chat.mjs.
export async function POST(request) {
  return await netlifyChat(request, { ip: clientIp(request) });
}
