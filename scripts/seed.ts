/**
 * MENUFORGE seed script.
 * Run with: bun run scripts/seed.ts
 *
 * Creates a demo owner + restaurant + full menu + tables.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const db = new PrismaClient();

async function main() {
  console.log("Seeding MENUFORGE...");

  const email = "owner@menuforge.demo";
  const password = "demo1234";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Demo Owner", passwordHash },
  });
  console.log("User:", user.email);

  let restaurant = await db.restaurant.findUnique({ where: { slug: "spice-route" } });
  if (!restaurant) {
    restaurant = await db.restaurant.create({
      data: {
        ownerId: user.id, slug: "spice-route", name: "Spice Route",
        description: "Authentic Indian cuisine in the heart of the city. From tandoor to curry, every plate tells a story.",
        address: "12 MG Road, Bengaluru, KA 560001", phone: "+91 80 1234 5678", whatsapp: "919876543210",
        email: "hello@spiceroute.example", website: "https://spiceroute.example",
        currency: "INR", currencySymbol: "₹", isOpen: true,
        enableDineIn: true, enableTakeaway: true, enableDelivery: true, enableWhatsapp: true, enableWebKitchen: true,
        taxConfig: JSON.stringify({ gstRate: "5", gstInclusive: false, cgst: "2.5", sgst: "2.5", igst: "5", useIgst: false, serviceCharge: "0", serviceChargeFlat: "0", packagingCharge: "10", deliveryCharge: "30", rounding: "NEAREST", roundingTo: "0.05" }),
        branding: JSON.stringify({ template: "indian-restaurant", primaryColor: "#B91C1C", secondaryColor: "#F59E0B", bgColor: "#FFFBEB", font: "Poppins" }),
        socials: JSON.stringify({ instagram: "https://instagram.com/spiceroute", facebook: "https://facebook.com/spiceroute" }),
        hours: JSON.stringify({ mon: "11:00-23:00", tue: "11:00-23:00", wed: "11:00-23:00", thu: "11:00-23:00", fri: "11:00-23:30", sat: "11:00-23:30", sun: "12:00-22:30" }),
      },
    });
  }
  console.log("Restaurant:", restaurant.slug);

  let menu = await db.menu.findFirst({ where: { restaurantId: restaurant.id, name: "Main Menu" } });
  if (!menu) { menu = await db.menu.create({ data: { restaurantId: restaurant.id, name: "Main Menu", active: true, displayOrder: 0 } }); }

  type ItemSeed = { name: string; description?: string; price: number; discounted?: number; veg: boolean; spice: number; allergens?: string; featured?: boolean; variants?: { name: string; price: number }[]; addons?: { name: string; price: number }[]; };
  type CategorySeed = { name: string; items: ItemSeed[] };

  const seed: CategorySeed[] = [
    { name: "Starters", items: [
      { name: "Paneer Tikka", description: "Cottage cheese marinated in spiced yogurt and char-grilled in the tandoor.", price: 220, veg: true, spice: 2, allergens: "Dairy", featured: true, addons: [{ name: "Extra Cheese", price: 30 }, { name: "Extra Mint Chutney", price: 15 }] },
      { name: "Chicken 65", description: "Deep-fried chicken bites tossed in curry leaves and red chillies.", price: 260, veg: false, spice: 3, allergens: "Gluten" },
      { name: "Crispy Corn", description: "Golden fried sweet corn tossed with peppers and spices.", price: 180, veg: true, spice: 1 },
    ]},
    { name: "Main Course", items: [
      { name: "Butter Chicken", description: "Tandoori chicken simmered in a rich tomato, butter and cream gravy.", price: 320, veg: false, spice: 2, allergens: "Dairy", featured: true, variants: [{ name: "Half", price: 220 }, { name: "Full", price: 320 }], addons: [{ name: "Extra Butter", price: 25 }, { name: "Extra Cream", price: 20 }] },
      { name: "Paneer Butter Masala", description: "Cottage cheese cubes in a silky makhani gravy.", price: 280, veg: true, spice: 1, allergens: "Dairy", variants: [{ name: "Half", price: 200 }, { name: "Full", price: 280 }] },
      { name: "Dal Makhani", description: "Black lentils slow-cooked overnight with butter and cream.", price: 240, veg: true, spice: 1, allergens: "Dairy" },
    ]},
    { name: "Breads", items: [
      { name: "Butter Naan", description: "Soft tandoor-baked bread brushed with butter.", price: 40, veg: true, spice: 0, allergens: "Gluten, Dairy" },
      { name: "Garlic Naan", description: "Naan topped with garlic and coriander.", price: 60, veg: true, spice: 0, allergens: "Gluten, Dairy" },
      { name: "Tandoori Roti", description: "Whole-wheat bread baked in the tandoor.", price: 30, veg: true, spice: 0, allergens: "Gluten" },
    ]},
    { name: "Biryani & Rice", items: [
      { name: "Chicken Dum Biryani", description: "Long-grain basmati layered with marinated chicken and slow-cooked on dum.", price: 280, veg: false, spice: 2, featured: true, addons: [{ name: "Extra Salan", price: 30 }, { name: "Extra Raita", price: 25 }] },
      { name: "Veg Biryani", description: "Fragrant basmati with garden vegetables and biryani spices.", price: 220, veg: true, spice: 2 },
      { name: "Steamed Rice", description: "Fluffy steamed basmati rice.", price: 90, veg: true, spice: 0 },
    ]},
    { name: "Beverages", items: [
      { name: "Sweet Lassi", description: "Chilled yogurt drink whipped with sugar and cardamom.", price: 90, veg: true, spice: 0, allergens: "Dairy" },
      { name: "Masala Chai", description: "Indian spiced tea with milk.", price: 40, veg: true, spice: 0, allergens: "Dairy" },
      { name: "Fresh Lime Soda", description: "Sparkling lime soda, sweet or salted.", price: 70, veg: true, spice: 0 },
    ]},
    { name: "Desserts", items: [
      { name: "Gulab Jamun", description: "Warm milk-solid dumplings soaked in rose-cardamom syrup.", price: 110, veg: true, spice: 0, allergens: "Dairy" },
      { name: "Rasmalai", description: "Soft cheese patties in saffron-pistachio milk.", price: 130, veg: true, spice: 0, allergens: "Dairy" },
    ]},
  ];

  await db.menuItem.deleteMany({ where: { restaurantId: restaurant.id } });
  await db.category.deleteMany({ where: { restaurantId: restaurant.id } });

  let orderCounter = 0;
  for (let ci = 0; ci < seed.length; ci++) {
    const c = seed[ci];
    const cat = await db.category.create({ data: { menuId: menu.id, restaurantId: restaurant.id, name: c.name, displayOrder: ci } });
    for (let ii = 0; ii < c.items.length; ii++) {
      const it = c.items[ii];
      await db.menuItem.create({ data: { categoryId: cat.id, restaurantId: restaurant.id, name: it.name, description: it.description || null, basePrice: it.price, discountedPrice: it.discounted ?? null, isVeg: it.veg, spiceLevel: it.spice, allergens: it.allergens || null, available: true, featured: it.featured ?? false, displayOrder: orderCounter++, variants: JSON.stringify(it.variants || []), addons: JSON.stringify(it.addons || []) } });
    }
  }

  const existingTables = await db.table.count({ where: { restaurantId: restaurant.id } });
  if (existingTables === 0) {
    for (let i = 1; i <= 6; i++) { await db.table.create({ data: { restaurantId: restaurant.id, name: `Table ${String(i).padStart(2, "0")}`, publicId: randomBytes(8).toString("hex"), active: true } }); }
  }

  const existingOrders = await db.order.count({ where: { restaurantId: restaurant.id } });
  if (existingOrders === 0) {
    const firstTable = await db.table.findFirst({ where: { restaurantId: restaurant.id } });
    const items = [{ itemId: "seed-1", name: "Paneer Tikka", qty: 2, unitPrice: 220, addons: [{ name: "Extra Cheese", price: 30 }], instructions: null }, { itemId: "seed-2", name: "Butter Naan", qty: 3, unitPrice: 40, addons: [], instructions: null }];
    const totals = { subtotal: "590.00", discount: "0.00", taxableAmount: "590.00", cgst: "14.75", sgst: "14.75", igst: "0.00", serviceCharge: "0.00", packagingCharge: "10.00", deliveryCharge: "0.00", roundOff: "0.00", total: "629.50", itemCount: 5, lines: [] };
    await db.order.create({ data: { restaurantId: restaurant.id, tableId: firstTable?.id || null, orderNumber: "MF-1001", orderType: "DINE_IN", status: "NEW", channel: "WEB", items: JSON.stringify(items), totals: JSON.stringify(totals), customerName: "Rahul", customerPhone: "+91 90000 12345", instructions: "Less spicy.", finalTotal: 629.5 } });
    await db.restaurant.update({ where: { id: restaurant.id }, data: { orderCounter: 1001 } });
  }

  console.log("Seed complete!");
  console.log("Login: owner@menuforge.demo / demo1234");
  console.log("Public menu: /#/r/spice-route");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });