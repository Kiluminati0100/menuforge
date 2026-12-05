import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaPromise: Promise<PrismaClient> | undefined
}

async function createPrismaClientAsync(): Promise<PrismaClient> {
  const databaseUrl = process.env.DATABASE_URL || ''

  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http')) {
    try {
      const { PrismaLibSql } = await import('@prisma/adapter-libsql')
      const { createClient } = await import('@libsql/client')
      const libsql = createClient({ url: databaseUrl })
      const adapter = new PrismaLibSql(libsql)
      return new PrismaClient({ adapter: adapter as any })
    } catch (e) {
      console.error('Failed to create libsql adapter:', e)
    }
  }

  return new PrismaClient()
}

// For production: initialize eagerly (DATABASE_URL is available at runtime)
// For build time: skip (DATABASE_URL might be undefined)
let _db: PrismaClient | null = null
let _initPromise: Promise<PrismaClient> | null = null

function getDb(): PrismaClient {
  if (_db) return _db
  if (globalForPrisma.prisma) {
    _db = globalForPrisma.prisma
    return _db
  }

  const databaseUrl = process.env.DATABASE_URL || ''
  if (!databaseUrl) {
    // During build — return a dummy that won't be called
    throw new Error('DATABASE_URL not set')
  }

  // Create synchronously for the common case
  // The adapter packages are bundled by webpack, so we can import them at top level
  try {
    const { PrismaLibSql } = require('@prisma/adapter-libsql')
    const { createClient } = require('@libsql/client')
    const libsql = createClient({ url: databaseUrl })
    const adapter = new PrismaLibSql(libsql)
    _db = new PrismaClient({ adapter: adapter as any })
  } catch {
    _db = new PrismaClient()
  }

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _db
  return _db
}

// Wrap db so that accessing any property triggers lazy init
// Using a simple object with getters that delegate to the real client
const handler: ProxyHandler<PrismaClient> = {
  get(_target, prop: string | symbol, receiver) {
    const client = getDb()
    const value = Reflect.get(client, prop)
    if (typeof value === 'function') {
      return value.bind(client)
    }
    return value
  },
}

export const db = new Proxy({} as PrismaClient, handler)
