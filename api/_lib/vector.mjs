import { getSql } from './db.mjs';

export function toVectorLiteral(values) {
  if (!Array.isArray(values) || !values.length) throw new Error('Invalid embedding vector');
  for (const n of values) {
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error('Non-finite embedding value');
  }
  return '[' + values.join(',') + ']';
}

export async function checkVectorHealth(env = process.env) {
  const sql = getSql(env);
  if (!sql) return { configured: false, ok: false, engine: 'neon-pgvector' };
  try {
    const start = Date.now();
    const rows = await sql`select count(*)::int as documents from public.kai_documents`;
    return {
      configured: true,
      ok: true,
      engine: 'neon-pgvector',
      latencyMs: Date.now() - start,
      documents: rows[0]?.documents ?? 0
    };
  } catch {
    return { configured: true, ok: false, engine: 'neon-pgvector' };
  }
}

export async function replaceSourceDocuments({ sourceId, url, sourceType, contentHash, chunks, embeddings, env = process.env }) {
  const sql = getSql(env);
  if (!sql) throw new Error('Database not configured');
  await sql`delete from public.kai_documents where source_id = ${sourceId}`;
  for (let i = 0; i < chunks.length; i += 1) {
    const c = chunks[i];
    const id = `${sourceId}#${i}`;
    const vec = toVectorLiteral(embeddings[i]);
    await sql`
      insert into public.kai_documents (id, source_id, url, heading, source_type, content, content_hash, embedding, updated_at)
      values (${id}, ${sourceId}, ${url}, ${c.heading}, ${sourceType}, ${c.content}, ${contentHash}, ${vec}::vector, now())
    `;
  }
  await sql`
    insert into public.rag_sync_state (source_id, url, source_type, content_hash, chunk_count, updated_at)
    values (${sourceId}, ${url}, ${sourceType}, ${contentHash}, ${chunks.length}, now())
    on conflict (source_id) do update set
      url = excluded.url,
      source_type = excluded.source_type,
      content_hash = excluded.content_hash,
      chunk_count = excluded.chunk_count,
      updated_at = now()
  `;
}

export async function deleteSourceDocuments(sourceId, { env = process.env } = {}) {
  const sql = getSql(env);
  if (!sql) throw new Error('Database not configured');
  await sql`delete from public.kai_documents where source_id = ${sourceId}`;
  await sql`delete from public.rag_sync_state where source_id = ${sourceId}`;
}

export async function hybridSearchDocuments(query, embedding, { limit = 6, env = process.env } = {}) {
  const sql = getSql(env);
  if (!sql) return [];
  const vec = toVectorLiteral(embedding);
  return await sql`
    select id, source_id, url, heading, source_type, content, score
    from public.kai_hybrid_search(${String(query || '')}, ${vec}::vector, ${limit})
  `;
}
