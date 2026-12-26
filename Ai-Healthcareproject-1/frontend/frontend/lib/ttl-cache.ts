/**
 * Bounded in-memory TTL cache for rarely changing server data
 * (health status, geocoding, hospital directory results, and OSRM routes).
 */

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

export class TTLCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>()
  private readonly maxEntries: number

  constructor(maxEntries = 300) {
    this.maxEntries = Math.max(10, maxEntries)
  }

  get(key: string): T | null {
    const entry = this.store.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }
    // Refresh recency (simple LRU)
    this.store.delete(key)
    this.store.set(key, entry)
    return entry.value
  }

  set(key: string, value: T, ttlMs: number): void {
    if (this.store.has(key)) {
      this.store.delete(key)
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey)
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    })
  }
}
