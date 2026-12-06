import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { createClient } from '@libsql/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL || ''

  if (!databaseUrl) {
    // During build time — return a stub that won't actually be called
    return new PrismaClient()
  }

  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http')) {
    const libsql = createClient({ url: databaseUrl })
    const adapter = new PrismaLibSql(libsql)
    return new PrismaClient({ adapter: adapter as any })
  }

  // Local SQLite
  return new PrismaClient()
}

export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
