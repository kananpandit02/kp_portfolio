const defaultCollection = env => (env.QDRANT_COLLECTION || 'kp_verse_rag').trim();

export function isQdrantConfigured(env = process.env) {
  try {
    if (!env.QDRANT_URL || !env.QDRANT_API_KEY) return false;
    const u = new URL(env.QDRANT_URL);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function qdrantHeaders(env) {
  return {
    'api-key': env.QDRANT_API_KEY,
    'Content-Type': 'application/json'
  };
}

function baseUrl(env) {
  return env.QDRANT_URL.replace(/\/+$/, '');
}

export async function qdrantFetch(path, { env = process.env, method = 'GET', body, timeoutMs = 10000, fetchImpl = fetch } = {}) {
  if (!isQdrantConfigured(env)) throw new Error('Qdrant not configured');
  const res = await fetchImpl(baseUrl(env) + path, {
    method,
    headers: qdrantHeaders(env),
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) throw new Error(`Qdrant HTTP ${res.status}`);
  return await res.json();
}

export async function checkQdrantHealth(env = process.env, fetchImpl = fetch) {
  if (!isQdrantConfigured(env)) return { configured: false, ok: false };
  try {
    const start = Date.now();
    const col = encodeURIComponent(defaultCollection(env));
    const data = await qdrantFetch(`/collections/${col}`, { env, timeoutMs: 6000, fetchImpl });
    return {
      configured: true,
      ok: true,
      latencyMs: Date.now() - start,
      points: data?.result?.points_count ?? 0
    };
  } catch {
    return { configured: true, ok: false };
  }
}

export async function ensureCollection({ vectorSize = 768, env = process.env, fetchImpl = fetch } = {}) {
  const col = encodeURIComponent(defaultCollection(env));
  try {
    await qdrantFetch(`/collections/${col}`, { env, fetchImpl });
    return { created: false };
  } catch {
    await qdrantFetch(`/collections/${col}`, {
      env,
      method: 'PUT',
      fetchImpl,
      body: {
        vectors: { size: vectorSize, distance: 'Cosine' }
      }
    });
    // Create keyword index for fast source_id deletions and filtering.
    await qdrantFetch(`/collections/${col}/index`, {
      env,
      method: 'PUT',
      fetchImpl,
      body: { field_name: 'source_id', field_schema: 'keyword' }
    }).catch(() => {});
    return { created: true };
  }
}

export async function upsertPoints(points, { env = process.env, fetchImpl = fetch } = {}) {
  if (!points.length) return;
  const col = encodeURIComponent(defaultCollection(env));
  await qdrantFetch(`/collections/${col}/points?wait=true`, {
    env,
    method: 'PUT',
    fetchImpl,
    timeoutMs: 25000,
    body: { points }
  });
}

export async function deleteBySourceId(sourceId, { env = process.env, fetchImpl = fetch } = {}) {
  const col = encodeURIComponent(defaultCollection(env));
  await qdrantFetch(`/collections/${col}/points/delete?wait=true`, {
    env,
    method: 'POST',
    fetchImpl,
    body: {
      filter: { must: [{ key: 'source_id', match: { value: sourceId } }] }
    }
  });
}

export async function searchVectors(vector, { limit = 6, env = process.env, fetchImpl = fetch } = {}) {
  if (!isQdrantConfigured(env)) return [];
  const col = encodeURIComponent(defaultCollection(env));
  const data = await qdrantFetch(`/collections/${col}/points/search`, {
    env,
    method: 'POST',
    fetchImpl,
    timeoutMs: 6000,
    body: { vector, limit, with_payload: true }
  });
  return Array.isArray(data?.result) ? data.result : [];
}
