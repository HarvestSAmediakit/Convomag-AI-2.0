import IORedis from 'ioredis';

export function createTenantRedis(tenantId: string) {
  if (!process.env.REDIS_URL) {
    console.warn("REDIS_URL is not set. Using mock redis.");
    return null; // Handle this in actual app, maybe don't use Redis if not available
  }
  return new IORedis(process.env.REDIS_URL, { keyPrefix: `tenant:${tenantId}:` });
}

let defaultRedis: IORedis | null = null;
export function getRedis() {
  if (!defaultRedis && process.env.REDIS_URL) {
    defaultRedis = new IORedis(process.env.REDIS_URL);
  }
  return defaultRedis;
}
