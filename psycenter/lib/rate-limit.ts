/** Скользящее окно в памяти процесса. Дополняет счётчики на основе БД, где они есть. */
const buckets = new Map<string, number[]>();

export function rateLimitDisabled(): boolean {
  return process.env.RATE_LIMIT_OFF === '1';
}

export function hit(key: string, limit: number, windowMs: number): boolean {
  if (rateLimitDisabled()) return true;
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    buckets.set(key, arr);
    return false;
  }
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return true;
}

export function resetRateLimits(): void {
  buckets.clear();
}
