import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let _db: PrismaClient | null = null

export function getDB(): PrismaClient {
  if (_db) return _db
  if (globalForPrisma.prisma) {
    _db = globalForPrisma.prisma
    return _db
  }

  const databaseUrl = process.env.DATABASE_URL || ''

  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http')) {
    // Dynamic require works at runtime on Vercel
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { PrismaLibSql } = require('@prisma/adapter-libsql')
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createClient } = require('@libsql/client')
    const libsql = createClient({ url: databaseUrl })
    const adapter = new PrismaLibSql(libsql)
    _db = new PrismaClient({ adapter: adapter })
  } else {
    _db = new PrismaClient()
  }

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _db
  return _db
}

// For backward compatibility — but this should NOT be used at module load time
// API routes should call getDB() inside the handler function
export const db = {
  get user() { return getDB().user },
  get restaurant() { return getDB().restaurant },
  get menu() { return getDB().menu },
  get category() { return getDB().category },
  get menuItem() { return getDB().menuItem },
  get table() { return getDB().table },
  get order() { return getDB().order },
}
