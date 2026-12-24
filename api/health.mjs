import { checkDbHealth } from './_lib/db.mjs';
import { checkVectorHealth } from './_lib/vector.mjs';
import { isEmbeddingsConfigured } from './_lib/embeddings.mjs';
import { json } from './_lib/http.mjs';

export async function GET() {
  const [database, vector] = await Promise.all([
    checkDbHealth(),
    checkVectorHealth()
  ]);

  const emailConfigured = Boolean(
    process.env.BUSINESS_RESEND_API_KEY &&
    process.env.BUSINESS_EMAIL_FROM &&
    process.env.BUSINESS_EMAIL_TO
  );
  const llmConfigured = Boolean(process.env.OPENROUTER_API_KEY);
  const embeddingsConfigured = isEmbeddingsConfigured();

  const healthy =
    (!database.configured || database.ok) &&
    (!vector.configured || vector.ok);

  return json(healthy ? 200 : 503, {
    ok: healthy,
    service: 'kp-verse-api',
    platform: 'vercel',
    timestamp: new Date().toISOString(),
    checks: {
      neon: database,
      pgvector: vector,
      embeddings: { configured: embeddingsConfigured },
      llm: { configured: llmConfigured },
      email: { configured: emailConfigured }
    }
  });
}
