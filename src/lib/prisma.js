import { AsyncLocalStorage } from "node:async_hooks";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

const CACHE_TTL = 15 * 60_000;
const READS = new Set(["findMany", "findFirst", "findFirstOrThrow", "count", "aggregate", "groupBy"]);
const WRITES = new Set(["create", "createMany", "createManyAndReturn", "update", "updateMany", "updateManyAndReturn", "upsert", "delete", "deleteMany"]);
const globalCache = globalThis.techTrackerDatabaseCache ??= { values: new Map(), active: new Map() };
const transactionContext = new AsyncLocalStorage();

function serialize(value) {
  if (value instanceof Date) return `date:${value.toISOString()}`;
  if (Array.isArray(value)) return `[${value.map(serialize).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map((key) => `${key}:${serialize(value[key])}`).join(",")}}`;
  return JSON.stringify(value);
}

function clearDatabaseCache() {
  globalCache.values.clear();
}

export function refreshDatabaseCacheOnLogin() {
  clearDatabaseCache();
}

function wrapClient(client) {
  const delegates = new Map();
  return new Proxy(client, {
    get(target, property) {
      if (["$executeRaw", "$executeRawUnsafe", "$queryRaw", "$queryRawUnsafe"].includes(String(property))) {
        const raw = Reflect.get(target, property, target).bind(target);
        return async (...args) => {
          clearDatabaseCache();
          try { return await raw(...args); }
          finally { clearDatabaseCache(); }
        };
      }
      if (property === "$transaction") {
        const transaction = target.$transaction.bind(target);
        return async (...args) => {
          clearDatabaseCache();
          try {
            if (Array.isArray(args[0])) return await transaction(...args);
            const [callback, ...options] = args;
            return await transaction((tx) => transactionContext.run(true, () => callback(wrapClient(tx))), ...options);
          }
          finally { clearDatabaseCache(); }
        };
      }
      const delegate = Reflect.get(target, property, target);
      if (!delegate || typeof delegate !== "object" || String(property).startsWith("$")) {
        return typeof delegate === "function" ? delegate.bind(target) : delegate;
      }
      if (delegates.has(property)) return delegates.get(property);
      const wrapped = new Proxy(delegate, {
        get(model, operation) {
          const fn = Reflect.get(model, operation, model);
          if (typeof fn !== "function") return fn;
          const name = String(operation);
          if (READS.has(name)) return (args = {}) => {
            if (transactionContext.getStore()) return fn.call(model, args);
            const isLiveUserLookup = String(property) === "user" &&
              (["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow"].includes(name) || Boolean(args.select?.passwordHash));
            if (isLiveUserLookup) return fn.call(model, args);
            const key = `${String(property)}:${name}:${serialize(args)}`;
            const cached = globalCache.values.get(key);
            if (cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.value);
            if (globalCache.active.has(key)) return cached ? Promise.resolve(cached.value) : globalCache.active.get(key);
            const refresh = Promise.resolve().then(() => fn.call(model, args)).then((value) => {
              globalCache.values.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
              return value;
            }).finally(() => globalCache.active.delete(key));
            globalCache.active.set(key, refresh);
            return cached ? Promise.resolve(cached.value) : refresh;
          };
          if (WRITES.has(name)) return async (...args) => {
            clearDatabaseCache();
            try { return await fn.apply(model, args); }
            finally { clearDatabaseCache(); }
          };
          return fn.bind(model);
        },
      });
      delegates.set(property, wrapped);
      return wrapped;
    },
  });
}

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  const url = connectionString ? new URL(connectionString) : null;
  const sslMode = url?.searchParams.get("sslmode")?.toLowerCase();

  if (["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: url?.toString() }, { schema: url?.searchParams.get("schema") ?? undefined }),
  });
}

const rawPrisma = globalThis.techTrackerPrismaRaw ?? createPrismaClient();
export const prisma = globalThis.techTrackerCachedPrisma ?? wrapClient(rawPrisma);

if (process.env.NODE_ENV !== "production") {
  globalThis.techTrackerPrismaRaw = rawPrisma;
  globalThis.techTrackerCachedPrisma = prisma;
}
