import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL || ''

  // If it's a Turso/libSQL URL, use the libsql adapter
  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http://') || databaseUrl.startsWith('https://')) {
    // Dynamic import to avoid loading during build when DATABASE_URL is undefined
    const { PrismaLibSql } = require('@prisma/adapter-libsql')
    const { createClient } = require('@libsql/client')
    const libsql = createClient({ url: databaseUrl })
    const adapter = new PrismaLibSql(libsql)
    return new PrismaClient({ adapter: adapter, log: ['error'] })
  }

  // Local SQLite — use file: URL
  return new PrismaClient({ log: ['error'] })
}

// Lazy initialization — only create the client when db is first accessed
// This prevents errors during build/static generation when DATABASE_URL might not be set
let _db: PrismaClient | null = null

function getDb(): PrismaClient {
  if (_db) return _db
  _db = globalForPrisma.prisma ?? createPrismaClient()
  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _db
  return _db
}

// Use a Proxy to lazily initialize on first property access
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getDb()
    const value = (client as any)[prop]
    if (typeof value === 'function') {
      return value.bind(client)
    }
    return value
  }
})
