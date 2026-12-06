import { createClient, type Client } from '@libsql/client'

let _client: Client | null = null

function getClient(): Client {
  if (_client) return _client
  const url = process.env.DATABASE_URL || ''
  if (!url) throw new Error('DATABASE_URL not set')
  _client = createClient({ url })
  return _client
}

// Simple query helpers that work with Turso/libsql directly
export const db = {
  user: {
    async findUnique({ where }: { where: { email?: string; id?: string } }) {
      const c = getClient()
      if (where.email) {
        const r = await c.execute({ sql: 'SELECT * FROM User WHERE email = ?', args: [where.email.toLowerCase()] })
        return r.rows[0] || null
      }
      if (where.id) {
        const r = await c.execute({ sql: 'SELECT * FROM User WHERE id = ?', args: [where.id] })
        return r.rows[0] || null
      }
      return null
    },
    async findFirst({ where }: { where?: { verificationToken?: string } }) {
      const c = getClient()
      if (where?.verificationToken) {
        const r = await c.execute({ sql: 'SELECT * FROM User WHERE otpCode = ?', args: [where.verificationToken] })
        return r.rows[0] || null
      }
      const r = await c.execute('SELECT * FROM User LIMIT 1')
      return r.rows[0] || null
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = data.id || 'usr_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({
        sql: 'INSERT INTO User (id, email, name, passwordHash, emailVerified, otpCode, otpExpiry, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        args: [id, data.email?.toLowerCase() || '', data.name || null, data.passwordHash || '', data.emailVerified || null, data.otpCode || null, data.otpExpiry || null, new Date().toISOString(), new Date().toISOString()]
      })
      return { id, ...data }
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const sets: string[] = []
      const args: any[] = []
      if (data.emailVerified !== undefined) { sets.push('emailVerified = ?'); args.push(data.emailVerified ? new Date().toISOString() : null) }
      if (data.otpCode !== undefined) { sets.push('otpCode = ?'); args.push(data.otpCode) }
      if (data.otpExpiry !== undefined) { sets.push('otpExpiry = ?'); args.push(data.otpExpiry) }
      if (data.name !== undefined) { sets.push('name = ?'); args.push(data.name) }
      if (data.passwordHash !== undefined) { sets.push('passwordHash = ?'); args.push(data.passwordHash) }
      sets.push('updatedAt = ?'); args.push(new Date().toISOString())
      args.push(where.id)
      await c.execute({ sql: `UPDATE User SET ${sets.join(', ')} WHERE id = ?`, args })
      return { id: where.id, ...data }
    },
    async count() {
      const c = getClient()
      const r = await c.execute('SELECT COUNT(*) as count FROM User')
      return Number(r.rows[0].count)
    },
  },
  restaurant: {
    async findMany({ where, select, orderBy }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM Restaurant'
      const args: any[] = []
      if (where?.ownerId) { sql += ' WHERE ownerId = ?'; args.push(where.ownerId) }
      if (orderBy?.createdAt === 'desc') sql += ' ORDER BY createdAt DESC'
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async findUnique({ where }: { where: { id?: string; slug?: string } }) {
      const c = getClient()
      if (where.id) {
        const r = await c.execute({ sql: 'SELECT * FROM Restaurant WHERE id = ?', args: [where.id] })
        return r.rows[0] || null
      }
      if (where.slug) {
        const r = await c.execute({ sql: 'SELECT * FROM Restaurant WHERE slug = ?', args: [where.slug] })
        return r.rows[0] || null
      }
      return null
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = data.id || 'rest_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({
        sql: `INSERT INTO Restaurant (id, slug, ownerId, name, description, isOpen, currency, currencySymbol, taxConfig, branding, enableDineIn, enableTakeaway, enableDelivery, enableWhatsapp, enableWebKitchen, orderCounter, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [id, data.slug, data.ownerId, data.name, data.description || null, data.isOpen ?? 1, data.currency || 'INR', data.currencySymbol || '\u20B9', data.taxConfig || '{}', data.branding || '{}', data.enableDineIn ?? 1, data.enableTakeaway ?? 1, data.enableDelivery ?? 0, data.enableWhatsapp ?? 1, data.enableWebKitchen ?? 0, data.orderCounter || 1000, new Date().toISOString(), new Date().toISOString()]
      })
      return { id, ...data }
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const allowed = ['name','description','logoUrl','coverUrl','address','phone','whatsapp','email','website','isOpen','currency','currencySymbol','enableDineIn','enableTakeaway','enableDelivery','enableWhatsapp','enableWebKitchen','whatsappApiEnabled','whatsappApiToken','whatsappPhoneNumberId','taxConfig','branding','socials','hours','orderCounter']
      const sets: string[] = []
      const args: any[] = []
      for (const k of allowed) {
        if (data[k] !== undefined) { sets.push(`${k} = ?`); args.push(data[k]) }
      }
      sets.push('updatedAt = ?'); args.push(new Date().toISOString())
      args.push(where.id)
      await c.execute({ sql: `UPDATE Restaurant SET ${sets.join(', ')} WHERE id = ?`, args })
      const r = await c.execute({ sql: 'SELECT * FROM Restaurant WHERE id = ?', args: [where.id] })
      return r.rows[0] || null
    },
    async delete({ where }: { where: { id: string } }) {
      const c = getClient()
      await c.execute({ sql: 'DELETE FROM Restaurant WHERE id = ?', args: [where.id] })
    },
  },
  menu: {
    async findMany({ where, orderBy }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM Menu'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      if (where?.active !== undefined) { sql += args.length ? ' AND' : ' WHERE'; sql += ' active = ?'; args.push(where.active ? 1 : 0) }
      sql += ' ORDER BY displayOrder ASC'
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async findUnique({ where }: { where: { id?: string; restaurantId?: string } }) {
      const c = getClient()
      if (where.id) {
        const r = await c.execute({ sql: 'SELECT * FROM Menu WHERE id = ?', args: [where.id] })
        return r.rows[0] || null
      }
      if (where.restaurantId) {
        const r = await c.execute({ sql: 'SELECT * FROM Menu WHERE restaurantId = ? ORDER BY displayOrder ASC LIMIT 1', args: [where.restaurantId] })
        return r.rows[0] || null
      }
      return null
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = 'menu_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({ sql: 'INSERT INTO Menu (id, restaurantId, name, active, displayOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)', args: [id, data.restaurantId, data.name, data.active ?? 1, data.displayOrder || 0, new Date().toISOString(), new Date().toISOString()] })
      return { id, ...data }
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const sets: string[] = []
      const args: any[] = []
      if (data.name !== undefined) { sets.push('name = ?'); args.push(data.name) }
      if (data.active !== undefined) { sets.push('active = ?'); args.push(data.active ? 1 : 0) }
      if (data.displayOrder !== undefined) { sets.push('displayOrder = ?'); args.push(data.displayOrder) }
      sets.push('updatedAt = ?'); args.push(new Date().toISOString())
      args.push(where.id)
      await c.execute({ sql: `UPDATE Menu SET ${sets.join(', ')} WHERE id = ?`, args })
    },
    async delete({ where }: { where: { id: string } }) {
      const c = getClient()
      await c.execute({ sql: 'DELETE FROM Menu WHERE id = ?', args: [where.id] })
    },
    async count({ where }: any) {
      const c = getClient()
      let sql = 'SELECT COUNT(*) as count FROM Menu'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      const r = await c.execute({ sql, args })
      return Number(r.rows[0].count)
    },
  },
  category: {
    async findMany({ where, orderBy }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM Category'
      const args: any[] = []
      if (where?.menuId) { sql += ' WHERE menuId = ?'; args.push(where.menuId) }
      sql += ' ORDER BY displayOrder ASC'
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = 'cat_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({ sql: 'INSERT INTO Category (id, menuId, restaurantId, name, displayOrder, createdAt) VALUES (?, ?, ?, ?, ?, ?)', args: [id, data.menuId, data.restaurantId, data.name, data.displayOrder || 0, new Date().toISOString()] })
      return { id, ...data }
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const sets: string[] = []
      const args: any[] = []
      if (data.name !== undefined) { sets.push('name = ?'); args.push(data.name) }
      if (data.displayOrder !== undefined) { sets.push('displayOrder = ?'); args.push(data.displayOrder) }
      args.push(where.id)
      await c.execute({ sql: `UPDATE Category SET ${sets.join(', ')} WHERE id = ?`, args })
    },
    async delete({ where }: { where: { id: string } }) {
      const c = getClient()
      await c.execute({ sql: 'DELETE FROM Category WHERE id = ?', args: [where.id] })
    },
    async count({ where }: any) {
      const c = getClient()
      let sql = 'SELECT COUNT(*) as count FROM Category'
      const args: any[] = []
      if (where?.menuId) { sql += ' WHERE menuId = ?'; args.push(where.menuId) }
      if (where?.restaurantId) { sql += args.length ? ' AND' : ' WHERE'; sql += ' restaurantId = ?'; args.push(where.restaurantId) }
      const r = await c.execute({ sql, args })
      return Number(r.rows[0].count)
    },
    async findUnique({ where }: { where: { id: string } }) {
      const c = getClient()
      const r = await c.execute({ sql: 'SELECT * FROM Category WHERE id = ?', args: [where.id] })
      return r.rows[0] || null
    },
  },
  menuItem: {
    async findMany({ where, orderBy }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM MenuItem'
      const args: any[] = []
      if (where?.categoryId) { sql += ' WHERE categoryId = ?'; args.push(where.categoryId) }
      if (where?.restaurantId) { sql += args.length ? ' AND' : ' WHERE'; sql += ' restaurantId = ?'; args.push(where.restaurantId) }
      if (where?.available !== undefined) { sql += args.length ? ' AND' : ' WHERE'; sql += ' available = ?'; args.push(where.available ? 1 : 0) }
      sql += ' ORDER BY displayOrder ASC'
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = 'item_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({
        sql: 'INSERT INTO MenuItem (id, categoryId, restaurantId, name, description, basePrice, discountedPrice, imageUrl, isVeg, isVegan, spiceLevel, allergens, available, featured, displayOrder, customLabels, variants, addons, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        args: [id, data.categoryId, data.restaurantId, data.name, data.description || null, data.basePrice || 0, data.discountedPrice || null, data.imageUrl || null, data.isVeg ?? 1, data.isVegan ?? 0, data.spiceLevel ?? 0, data.allergens || null, data.available ?? 1, data.featured ?? 0, data.displayOrder ?? 0, data.customLabels || null, data.variants || '[]', data.addons || '[]', new Date().toISOString(), new Date().toISOString()]
      })
      return { id, ...data }
    },
    async findUnique({ where }: { where: { id: string } }) {
      const c = getClient()
      const r = await c.execute({ sql: 'SELECT * FROM MenuItem WHERE id = ?', args: [where.id] })
      return r.rows[0] || null
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const allowed = ['name','description','basePrice','discountedPrice','imageUrl','isVeg','isVegan','spiceLevel','allergens','available','featured','displayOrder','customLabels','categoryId','variants','addons']
      const sets: string[] = []
      const args: any[] = []
      for (const k of allowed) {
        if (data[k] !== undefined) { sets.push(`${k} = ?`); args.push(data[k]) }
      }
      sets.push('updatedAt = ?'); args.push(new Date().toISOString())
      args.push(where.id)
      await c.execute({ sql: `UPDATE MenuItem SET ${sets.join(', ')} WHERE id = ?`, args })
    },
    async delete({ where }: { where: { id: string } }) {
      const c = getClient()
      await c.execute({ sql: 'DELETE FROM MenuItem WHERE id = ?', args: [where.id] })
    },
    async count({ where }: any) {
      const c = getClient()
      let sql = 'SELECT COUNT(*) as count FROM MenuItem'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      const r = await c.execute({ sql, args })
      return Number(r.rows[0].count)
    },
    async deleteMany({ where }: any) {
      const c = getClient()
      if (where?.restaurantId) { await c.execute({ sql: 'DELETE FROM MenuItem WHERE restaurantId = ?', args: [where.restaurantId] }) }
    },
  },
  table: {
    async findMany({ where, orderBy }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM "Table"'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      sql += ' ORDER BY name ASC'
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = 'tbl_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({ sql: 'INSERT INTO "Table" (id, restaurantId, name, publicId, active, createdAt) VALUES (?, ?, ?, ?, ?, ?)', args: [id, data.restaurantId, data.name, data.publicId, data.active ?? 1, new Date().toISOString()] })
      return { id, ...data }
    },
    async findUnique({ where }: { where: { id: string } }) {
      const c = getClient()
      const r = await c.execute({ sql: 'SELECT * FROM "Table" WHERE id = ?', args: [where.id] })
      return r.rows[0] || null
    },
    async findFirst({ where }: any) {
      const c = getClient()
      let sql = 'SELECT * FROM "Table"'
      const args: any[] = []
      if (where?.publicId) { sql += ' WHERE publicId = ?'; args.push(where.publicId) }
      if (where?.restaurantId) { sql += args.length ? ' AND' : ' WHERE'; sql += ' restaurantId = ?'; args.push(where.restaurantId) }
      if (where?.active !== undefined) { sql += args.length ? ' AND' : ' WHERE'; sql += ' active = ?'; args.push(where.active ? 1 : 0) }
      sql += ' LIMIT 1'
      const r = await c.execute({ sql, args })
      return r.rows[0] || null
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const sets: string[] = []
      const args: any[] = []
      if (data.name !== undefined) { sets.push('name = ?'); args.push(data.name) }
      if (data.active !== undefined) { sets.push('active = ?'); args.push(data.active ? 1 : 0) }
      args.push(where.id)
      await c.execute({ sql: `UPDATE "Table" SET ${sets.join(', ')} WHERE id = ?`, args })
    },
    async delete({ where }: { where: { id: string } }) {
      const c = getClient()
      await c.execute({ sql: 'DELETE FROM "Table" WHERE id = ?', args: [where.id] })
    },
    async count({ where }: any) {
      const c = getClient()
      let sql = 'SELECT COUNT(*) as count FROM "Table"'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      const r = await c.execute({ sql, args })
      return Number(r.rows[0].count)
    },
  },
  order: {
    async findMany({ where, orderBy, take, include }: any) {
      const c = getClient()
      let sql = 'SELECT o.*, t.name as tableName FROM "Order" o LEFT JOIN "Table" t ON o.tableId = t.id'
      const args: any[] = []
      const conditions: string[] = []
      if (where?.restaurantId) conditions.push('o.restaurantId = ?'); if (where?.restaurantId) args.push(where.restaurantId)
      if (where?.status) conditions.push('o.status = ?'); if (where?.status) args.push(where.status)
      if (where?.channel) conditions.push('o.channel = ?'); if (where?.channel) args.push(where.channel)
      if (where?.createdAt?.gte) conditions.push('o.createdAt >= ?'); if (where?.createdAt?.gte) args.push(where.createdAt.gte)
      if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
      sql += ' ORDER BY o.createdAt DESC'
      if (take) sql += ` LIMIT ${take}`
      const r = await c.execute({ sql, args })
      return r.rows
    },
    async create({ data }: { data: any }) {
      const c = getClient()
      const id = 'ord_' + Date.now() + Math.random().toString(36).slice(2, 8)
      await c.execute({
        sql: 'INSERT INTO "Order" (id, restaurantId, tableId, orderNumber, orderType, status, channel, items, totals, customerName, customerPhone, address, instructions, finalTotal, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        args: [id, data.restaurantId, data.tableId || null, data.orderNumber, data.orderType, data.status || 'NEW', data.channel || 'WEB', data.items, data.totals, data.customerName || null, data.customerPhone || null, data.address || null, data.instructions || null, data.finalTotal, new Date().toISOString(), new Date().toISOString()]
      })
      return { id, ...data }
    },
    async findUnique({ where }: { where: { id: string } }) {
      const c = getClient()
      const r = await c.execute({ sql: 'SELECT * FROM "Order" WHERE id = ?', args: [where.id] })
      return r.rows[0] || null
    },
    async update({ where, data }: { where: { id: string }, data: any }) {
      const c = getClient()
      const sets: string[] = []
      const args: any[] = []
      if (data.status) { sets.push('status = ?'); args.push(data.status) }
      sets.push('updatedAt = ?'); args.push(new Date().toISOString())
      args.push(where.id)
      await c.execute({ sql: `UPDATE "Order" SET ${sets.join(', ')} WHERE id = ?`, args })
    },
    async count({ where }: any) {
      const c = getClient()
      let sql = 'SELECT COUNT(*) as count FROM "Order"'
      const args: any[] = []
      if (where?.restaurantId) { sql += ' WHERE restaurantId = ?'; args.push(where.restaurantId) }
      const r = await c.execute({ sql, args })
      return Number(r.rows[0].count)
    },
  },
}
