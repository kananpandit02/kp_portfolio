import { createHash } from 'node:crypto';
import { isDbConfigured } from '../_lib/db.mjs';
import { embedBatch, isEmbeddingsConfigured } from '../_lib/embeddings.mjs';
import { isAuthorizedBearer, json, readBoundedJson } from '../_lib/http.mjs';
import { deleteSourceDocuments, replaceSourceDocuments } from '../_lib/vector.mjs';

function chunkText(text, maxChars = 900) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const out = [];
  for (let i = 0; i < clean.length; i += maxChars - 120) {
    out.push(clean.slice(i, i + maxChars));
    if (i + maxChars >= clean.length) break;
  }
  return out;
}

// Protected webhook to upsert/delete individual live sources in Neon pgvector (used by CMS / admin / CI).
export async function POST(request) {
  if (!isAuthorizedBearer(request, process.env.RAG_SYNC_SECRET)) {
    return json(401, { error: 'Unauthorized.' });
  }
  if (!isDbConfigured() || !isEmbeddingsConfigured()) {
    return json(503, { error: 'Neon DATABASE_URL or GEMINI_API_KEY not configured.' });
  }

  let body;
  try {
    body = await readBoundedJson(request, 65536);
  } catch {
    return json(400, { error: 'Invalid payload.' });
  }

  const action = body?.action === 'delete' ? 'delete' : 'upsert';
  const sourceId = typeof body?.sourceId === 'string' ? body.sourceId.trim().slice(0, 120) : '';
  if (!sourceId) return json(400, { error: 'sourceId is required.' });

  try {
    if (action === 'delete') {
      await deleteSourceDocuments(sourceId);
      return json(200, { ok: true, action: 'delete', sourceId });
    }

    const url = typeof body?.url === 'string' ? body.url.trim().slice(0, 200) : '/';
    const heading = typeof body?.heading === 'string' ? body.heading.trim().slice(0, 140) : 'KP Verse';
    const sourceType = ['page', 'resume', 'llms', 'db_live', 'github'].includes(body?.sourceType) ? body.sourceType : 'db_live';
    const content = typeof body?.content === 'string' ? body.content.trim() : '';
    if (!content) return json(400, { error: 'content is required.' });

    const contentHash = createHash('sha256').update(`${url}|${heading}|${content}`).digest('hex');
    const rawChunks = chunkText(content);
    const chunks = rawChunks.map(text => ({ heading, content: text }));
    const embeddings = await embedBatch(chunks.map(c => `${c.heading}\n${c.content}`), { taskType: 'RETRIEVAL_DOCUMENT' });

    await replaceSourceDocuments({ sourceId, url, sourceType, contentHash, chunks, embeddings });
    return json(200, { ok: true, action: 'upsert', sourceId, chunks: chunks.length, engine: 'neon-pgvector' });
  } catch {
    return json(502, { error: 'RAG sync failed.' });
  }
}
