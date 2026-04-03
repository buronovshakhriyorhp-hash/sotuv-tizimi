import { db, usersTable, suppliersTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";

async function addHippo() {
  const hash = await bcrypt.hash("hippo123", 10);

  const existing = await db.select().from(usersTable).where(eq(usersTable.username, "hippo"));
  if (existing.length === 0) {
    await db.insert(usersTable).values({
      username: "hippo",
      passwordHash: hash,
      fullName: "Hippo Super Admin",
      role: "superadmin",
    });
    console.log("hippo user created!");
  } else {
    await db.update(usersTable).set({
      passwordHash: hash,
      fullName: "Hippo Super Admin",
      role: "superadmin",
    }).where(eq(usersTable.username, "hippo"));
    console.log("hippo user updated!");
  }

  const existingSuppliers = await db.select().from(suppliersTable);
  if (existingSuppliers.length === 0) {
    await db.insert(suppliersTable).values([
      { name: "PolyPlast Toshkent", phone: "+998712345001", address: "Toshkent, Yunusobod", contactPerson: "Alisher Nazarov", totalDebt: "0", notes: "PVC quvurlar yetkazuvchi" },
      { name: "MetalTrade", phone: "+998712345002", address: "Toshkent, Chilonzor", contactPerson: "Bobur Rashidov", totalDebt: "500000", notes: "Metall quvurlar va armatura" },
      { name: "Santex Servis", phone: "+998712345003", address: "Toshkent, Sergeli", contactPerson: "Jasur Umarov", totalDebt: "0", notes: "Kranlar va ventillar" },
      { name: "Fitinlar zavodi", phone: "+998712345004", address: "Samarqand", contactPerson: "Mirzo Yusupov", totalDebt: "250000", notes: "Fitinglar va biriktiruvchilar" },
      { name: "Aqua Import", phone: "+998712345005", address: "Toshkent, Yakkasaroy", contactPerson: "Dilnoza Karimova", totalDebt: "0", notes: "Import santexnika jihozlari" },
    ]);
    console.log("Suppliers created!");
  } else {
    console.log("Suppliers already exist, skipping.");
  }

  console.log("Done!");
  process.exit(0);
}

addHippo().catch((err) => {
  console.error(err);
  process.exit(1);
});
