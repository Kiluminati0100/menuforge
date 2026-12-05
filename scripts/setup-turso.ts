import { createClient } from '@libsql/client';

const client = createClient({
  url: 'libsql://menuforge-killuminati0100.aws-ap-south-1.turso.io?authToken=eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJnaWQiOiI2ZjU3ZWUxOC02YjJmLTQ0ZGYtYmZhZS1iZmI2MDExMWZlM2YiLCJpYXQiOjE3OTYyOTIzMTQsImtpZCI6Im5KLWpRX01NZHFOSTFCak9hdHlKbTRhUzBEOE1TOVpYUGxKUGRjTzIxdXciLCJyaWQiOiJjYTg2MTM4Ny1lNzE0LTRhMDItODM2MC0xYzRlOTE2Mzk1OGMifQ.gXoC58w2tkTMAihcGOm9OY3sP85z58qPTYrpEgJXm287Gsj7ksE0XGiO1cAsieJ_MYSPLB-DyVKvCxF-SIO0CA'
});

async function main() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS User (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT,
      passwordHash TEXT NOT NULL,
      emailVerified DATETIME,
      otpCode TEXT,
      otpExpiry DATETIME,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS Restaurant (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      ownerId TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      logoUrl TEXT,
      coverUrl TEXT,
      address TEXT,
      phone TEXT,
      whatsapp TEXT,
      email TEXT,
      website TEXT,
      socials TEXT,
      hours TEXT,
      isOpen BOOLEAN NOT NULL DEFAULT 1,
      currency TEXT NOT NULL DEFAULT 'INR',
      currencySymbol TEXT NOT NULL DEFAULT '\u20B9',
      taxConfig TEXT NOT NULL DEFAULT '{}',
      branding TEXT NOT NULL DEFAULT '{}',
      enableDineIn BOOLEAN NOT NULL DEFAULT 1,
      enableTakeaway BOOLEAN NOT NULL DEFAULT 1,
      enableDelivery BOOLEAN NOT NULL DEFAULT 0,
      enableWhatsapp BOOLEAN NOT NULL DEFAULT 1,
      enableWebKitchen BOOLEAN NOT NULL DEFAULT 0,
      whatsappApiEnabled BOOLEAN NOT NULL DEFAULT 0,
      whatsappApiToken TEXT,
      whatsappPhoneNumberId TEXT,
      orderCounter INTEGER NOT NULL DEFAULT 1000,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ownerId) REFERENCES User(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS Menu (
      id TEXT PRIMARY KEY,
      restaurantId TEXT NOT NULL,
      name TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT 1,
      displayOrder INTEGER NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (restaurantId) REFERENCES Restaurant(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS Category (
      id TEXT PRIMARY KEY,
      menuId TEXT NOT NULL,
      restaurantId TEXT NOT NULL,
      name TEXT NOT NULL,
      displayOrder INTEGER NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (menuId) REFERENCES Menu(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS MenuItem (
      id TEXT PRIMARY KEY,
      categoryId TEXT NOT NULL,
      restaurantId TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      basePrice REAL NOT NULL,
      discountedPrice REAL,
      imageUrl TEXT,
      isVeg BOOLEAN NOT NULL DEFAULT 1,
      isVegan BOOLEAN NOT NULL DEFAULT 0,
      spiceLevel INTEGER NOT NULL DEFAULT 0,
      allergens TEXT,
      available BOOLEAN NOT NULL DEFAULT 1,
      featured BOOLEAN NOT NULL DEFAULT 0,
      displayOrder INTEGER NOT NULL DEFAULT 0,
      customLabels TEXT,
      variants TEXT NOT NULL DEFAULT '[]',
      addons TEXT NOT NULL DEFAULT '[]',
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (categoryId) REFERENCES Category(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS "Table" (
      id TEXT PRIMARY KEY,
      restaurantId TEXT NOT NULL,
      name TEXT NOT NULL,
      publicId TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT 1,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (restaurantId) REFERENCES Restaurant(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS "Order" (
      id TEXT PRIMARY KEY,
      restaurantId TEXT NOT NULL,
      tableId TEXT,
      orderNumber TEXT NOT NULL,
      orderType TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      channel TEXT NOT NULL DEFAULT 'WEB',
      items TEXT NOT NULL,
      totals TEXT NOT NULL,
      customerName TEXT,
      customerPhone TEXT,
      address TEXT,
      instructions TEXT,
      finalTotal REAL NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (restaurantId) REFERENCES Restaurant(id) ON DELETE CASCADE,
      FOREIGN KEY (tableId) REFERENCES "Table"(id) ON DELETE SET NULL
    )`,
  ];

  for (const sql of statements) {
    try {
      await client.execute(sql);
      const name = sql.match(/CREATE TABLE IF NOT EXISTS\s+("?[\w]+"?)/)?.[1] || 'unknown';
      console.log('Created:', name);
    } catch (e: any) {
      console.log('Error:', e.message);
    }
  }

  const result = await client.execute('SELECT name FROM sqlite_master WHERE type="table"');
  console.log('\nTables in database:', result.rows.map((r: any) => r.name).join(', '));
}

main().catch(console.error);
