const DEFAULT_TTL_SECONDS = 60;
const MAX_MEMORY_ENTRIES = 500;

class MemoryCacheStore {
  constructor() {
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  set(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
    if (this.store.size >= MAX_MEMORY_ENTRIES && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  del(key) {
    this.store.delete(key);
  }

  delByPrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear() {
    this.store.clear();
  }
}

const memoryStore = new MemoryCacheStore();
let redisClient = null;
let redisChecked = false;
const stats = { hits: 0, misses: 0 };

const getRedisClient = () => {
  if (redisChecked) return redisClient;
  redisChecked = true;

  if (!process.env.REDIS_URL) {
    return null;
  }

  try {
    const Redis = require('ioredis');
    redisClient = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    redisClient.on('error', () => {
      // Fallback transparently to in-memory cache if Redis is unavailable
    });
    return redisClient;
  } catch {
    redisClient = null;
    return null;
  }
};

const get = async (key) => {
  const client = getRedisClient();
  if (client) {
    try {
      const raw = await client.get(key);
      if (raw !== null) {
        stats.hits += 1;
        return JSON.parse(raw);
      }
    } catch {
      // Fall back to local memory store
    }
  }

  const cached = memoryStore.get(key);
  if (cached !== null) {
    stats.hits += 1;
    return cached;
  }

  stats.misses += 1;
  return null;
};

const set = async (key, value, ttlSeconds = DEFAULT_TTL_SECONDS) => {
  memoryStore.set(key, value, ttlSeconds);

  const client = getRedisClient();
  if (client) {
    try {
      await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // Memory store already populated
    }
  }
};

const del = async (key) => {
  memoryStore.del(key);
  const client = getRedisClient();
  if (client) {
    try {
      await client.del(key);
    } catch {
      // Ignore Redis errors
    }
  }
};

const delByPrefix = async (prefix) => {
  memoryStore.delByPrefix(prefix);
  const client = getRedisClient();
  if (client) {
    try {
      const keys = await client.keys(`${prefix}*`);
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } catch {
      // Ignore Redis errors
    }
  }
};

const clear = async () => {
  memoryStore.clear();
  stats.hits = 0;
  stats.misses = 0;
  const client = getRedisClient();
  if (client) {
    try {
      await client.flushdb();
    } catch {
      // Ignore Redis errors
    }
  }
};

const getStats = () => ({
  hits: stats.hits,
  misses: stats.misses,
  backend: process.env.REDIS_URL && redisClient ? 'redis' : 'memory',
});

module.exports = {
  get,
  set,
  del,
  delByPrefix,
  clear,
  getStats,
};
