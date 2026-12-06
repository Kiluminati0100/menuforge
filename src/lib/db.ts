import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let _db: PrismaClient | null = null

function getDB(): PrismaClient {
  if (_db) return _db
  if (globalForPrisma.prisma) {
    _db = globalForPrisma.prisma
    return _db
  }

  _db = new PrismaClient()

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _db
  return _db
}

export const db = {
  get user() { return getDB().user },
  get restaurant() { return getDB().restaurant },
  get menu() { return getDB().menu },
  get category() { return getDB().category },
  get menuItem() { return getDB().menuItem },
  get table() { return getDB().table },
  get order() { return getDB().order },
}
