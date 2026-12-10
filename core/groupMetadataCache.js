// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// Short-lived group metadata cache shared by permission checks and Baileys sends.

const GROUP_METADATA_TTL = 2 * 60 * 1000;
const cache = new Map();
const pending = new Map();

export function getCachedGroupMetadata(jid) {
  const key = String(jid || "");
  if (!key) return undefined;

  const entry = cache.get(key);
  if (!entry) return undefined;

  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }

  return entry.metadata;
}

export function setCachedGroupMetadata(jid, metadata) {
  const key = String(jid || "");
  if (!key || !metadata || !Array.isArray(metadata.participants)) return;

  cache.set(key, {
    metadata,
    expiresAt: Date.now() + GROUP_METADATA_TTL
  });

  // Bound memory use for long-running bot processes.
  while (cache.size > 500) {
    cache.delete(cache.keys().next().value);
  }
}

export function invalidateGroupMetadata(jid) {
  const key = String(jid || "");
  if (key) cache.delete(key);
}

export async function getOrFetchGroupMetadata(sock, jid) {
  const key = String(jid || "");
  if (!key || typeof sock?.groupMetadata !== "function") {
    throw new Error("Group metadata is unavailable for this context.");
  }

  const cached = getCachedGroupMetadata(key);
  if (cached) return cached;

  const activeRequest = pending.get(key);
  if (activeRequest) return activeRequest;

  const request = sock.groupMetadata(key)
    .then(metadata => {
      setCachedGroupMetadata(key, metadata);
      return metadata;
    })
    .finally(() => {
      pending.delete(key);
    });

  pending.set(key, request);
  return request;
}
