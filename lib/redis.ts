import { Redis } from "@upstash/redis"

export const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
})

// Cache helpers - all wrapped in try/catch to avoid failures when Redis is unavailable
export async function getCached<T>(key: string): Promise<T | null> {
  try {
    return await redis.get<T>(key)
  } catch {
    return null
  }
}

export async function setCache<T>(
  key: string,
  value: T,
  expirationSeconds = 300
): Promise<void> {
  try {
    await redis.set(key, value, { ex: expirationSeconds })
  } catch {
    // Redis unavailable, skip caching
  }
}

export async function invalidateCache(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern)
    if (keys.length > 0) {
      await redis.del(...keys)
    }
  } catch {
    // Redis unavailable, skip invalidation
  }
}
