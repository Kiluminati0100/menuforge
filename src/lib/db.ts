import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL || ''

  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http')) {
    try {
      const { PrismaLibSql } = require('@prisma/adapter-libsql')
      const { createClient } = require('@libsql/client')
      const libsql = createClient({ url: databaseUrl })
      const adapter = new PrismaLibSql(libsql)
      return new PrismaClient({ adapter: adapter })
    } catch (e) {
      console.error('Failed to create libsql adapter, falling back:', e)
    }
  }

  return new PrismaClient()
}

let _db: PrismaClient | null = null

export function getDb(): PrismaClient {
  if (_db) return _db
  if (globalForPrisma.prisma) {
    _db = globalForPrisma.prisma
    return _db
  }
  _db = createPrismaClient()
  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _db
  return _db
}

// Export a getter — use db.user.findFirst() etc
// The Proxy forwards all property access to the actual PrismaClient
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop: string | symbol) {
    const client = getDb()
    const value = Reflect.get(client, prop)
    if (typeof value === 'function') {
      return value.bind(client)
    }
    return value
  },
  has(_target, prop: string | symbol) {
    return Reflect.has(getDb(), prop)
  },
  ownKeys(_target) {
    return Reflect.ownKeys(getDb())
  },
  getOwnPropertyDescriptor(_target, prop: string | symbol) {
    return Reflect.getOwnPropertyDescriptor(getDb(), prop)
  },
})
