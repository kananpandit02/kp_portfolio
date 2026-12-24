const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta';

export function isEmbeddingsConfigured(env = process.env) {
  return typeof env.GEMINI_API_KEY === 'string' && env.GEMINI_API_KEY.trim().length > 10;
}

export async function embedText(text, { env = process.env, taskType = 'RETRIEVAL_QUERY', fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  if (!isEmbeddingsConfigured(env)) throw new Error('Embeddings not configured');
  const model = (env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001').trim();
  const outputDimensionality = Number(env.GEMINI_EMBEDDING_DIM || 768);
  const url = `${GEMINI_ENDPOINT}/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(env.GEMINI_API_KEY.trim())}`;
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model: `models/${model}`,
      content: { parts: [{ text: String(text || '').slice(0, 8000) }] },
      taskType,
      outputDimensionality
    })
  });
  if (!res.ok) throw new Error(`Embedding HTTP ${res.status}`);
  const data = await res.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || !values.length) throw new Error('Empty embedding');
  return values;
}

export async function embedBatch(texts, { env = process.env, taskType = 'RETRIEVAL_DOCUMENT', fetchImpl = fetch, timeoutMs = 20000 } = {}) {
  if (!texts.length) return [];
  if (!isEmbeddingsConfigured(env)) throw new Error('Embeddings not configured');
  const model = (env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001').trim();
  const outputDimensionality = Number(env.GEMINI_EMBEDDING_DIM || 768);
  const url = `${GEMINI_ENDPOINT}/models/${encodeURIComponent(model)}:batchEmbedContents?key=${encodeURIComponent(env.GEMINI_API_KEY.trim())}`;
  const results = [];
  for (let i = 0; i < texts.length; i += 50) {
    const slice = texts.slice(i, i + 50);
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        requests: slice.map(t => ({
          model: `models/${model}`,
          content: { parts: [{ text: String(t || '').slice(0, 8000) }] },
          taskType,
          outputDimensionality
        }))
      })
    });
    if (!res.ok) throw new Error(`Batch embedding HTTP ${res.status}`);
    const data = await res.json();
    const batch = data?.embeddings;
    if (!Array.isArray(batch) || batch.length !== slice.length) throw new Error('Embedding batch mismatch');
    for (const item of batch) {
      if (!Array.isArray(item?.values) || !item.values.length) throw new Error('Missing embedding values');
      results.push(item.values);
    }
  }
  return results;
}
