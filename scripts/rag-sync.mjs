// Incremental Neon pgvector Hybrid RAG sync for KP Verse (zero card, zero extra vendor).
// Embeds ONLY changed chunks from kai-knowledge.json + llms-full.txt using Gemini text-embedding-004,
// stores vectors + tsvector in public.kai_documents, tracks hashes in public.rag_sync_state,
// and automatically deletes stale sources.
// Usage: node scripts/rag-sync.mjs  (requires DATABASE_URL and GEMINI_API_KEY in .env.local or env)
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSql, isDbConfigured } from '../api/_lib/db.mjs';
import { embedBatch, isEmbeddingsConfigured } from '../api/_lib/embeddings.mjs';
import { deleteSourceDocuments, replaceSourceDocuments } from '../api/_lib/vector.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function classifySourceType(url) {
  if (url.includes('Resume.pdf')) return 'resume';
  if (url.includes('github.com')) return 'github';
  if (url.includes('llms')) return 'llms';
  return 'page';
}

function groupKnowledgeBySource(knowledge) {
  const grouped = new Map();
  for (const chunk of knowledge.chunks || []) {
    const url = String(chunk.url || '/');
    if (!grouped.has(url)) {
      grouped.set(url, { sourceId: url, url, sourceType: classifySourceType(url), chunks: [] });
    }
    grouped.get(url).chunks.push({
      heading: String(chunk.heading || 'KP Verse'),
      content: String(chunk.content || '').trim()
    });
  }
  return grouped;
}

async function run() {
  if (!isDbConfigured() || !isEmbeddingsConfigured()) {
    console.log('RAG sync skipped: set DATABASE_URL and GEMINI_API_KEY to enable Neon pgvector sync.');
    return;
  }

  const knowledge = JSON.parse(await fs.readFile(path.join(root, 'netlify/functions/kai-knowledge.json'), 'utf8'));
  const sources = groupKnowledgeBySource(knowledge);

  try {
    const llmsFull = (await fs.readFile(path.join(root, 'llms-full.txt'), 'utf8')).trim();
    if (llmsFull) {
      const parts = [];
      for (let i = 0; i < llmsFull.length; i += 850) {
        parts.push({ heading: 'KP Verse — Full AI Profile', content: llmsFull.slice(i, i + 950) });
      }
      sources.set('/llms-full.txt', { sourceId: '/llms-full.txt', url: '/llms-full.txt', sourceType: 'llms', chunks: parts });
    }
  } catch {
    // Optional file
  }

  const sql = getSql();
  const previous = new Map();
  const rows = await sql`select source_id, content_hash from public.rag_sync_state`;
  for (const r of rows) previous.set(r.source_id, r.content_hash);

  let updated = 0;
  let skipped = 0;
  let removed = 0;

  for (const [sourceId, src] of sources) {
    const validChunks = src.chunks.filter(c => c.content.length > 0);
    if (!validChunks.length) continue;
    const contentHash = hash(JSON.stringify(validChunks));
    if (previous.get(sourceId) === contentHash) {
      skipped += 1;
      continue;
    }

    const embeddings = await embedBatch(
      validChunks.map(c => `${c.heading}\n${c.content}`),
      { taskType: 'RETRIEVAL_DOCUMENT' }
    );
    await replaceSourceDocuments({
      sourceId,
      url: src.url,
      sourceType: src.sourceType,
      contentHash,
      chunks: validChunks,
      embeddings
    });
    updated += 1;
  }

  for (const oldId of previous.keys()) {
    if (!sources.has(oldId)) {
      await deleteSourceDocuments(oldId);
      removed += 1;
    }
  }

  console.log(`Neon pgvector RAG sync complete: updated=${updated}, skipped=${skipped}, removed=${removed}`);
}

run().catch(err => {
  console.error('RAG sync failed:', err.message);
  process.exitCode = 1;
});
