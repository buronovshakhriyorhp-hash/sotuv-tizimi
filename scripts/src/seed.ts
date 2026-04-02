import { db, usersTable, categoriesTable, productsTable, inventoryBatchesTable, customersTable, expensesTable, salesTable, saleItemsTable, inventoryMovementsTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Starting seed...");

  // Check if already seeded
  const existingUsers = await db.select().from(usersTable);
  if (existingUsers.length > 0) {
    console.log("Already seeded, skipping...");
    return;
  }

  // Create users
  const passwordHash = await bcrypt.hash("admin123", 10);
  const cashierHash = await bcrypt.hash("kassir123", 10);
  const warehouseHash = await bcrypt.hash("ombor123", 10);
  const courierHash = await bcrypt.hash("kuryer123", 10);

  const [admin] = await db.insert(usersTable).values({
    username: "admin",
    passwordHash,
    fullName: "Dilshod Karimov",
    role: "admin",
  }).returning();

  const [cashier] = await db.insert(usersTable).values({
    username: "kassir",
    passwordHash: cashierHash,
    fullName: "Aziz Toshmatov",
    role: "cashier",
  }).returning();

  await db.insert(usersTable).values({
    username: "ombor",
    passwordHash: warehouseHash,
    fullName: "Bobur Yusupov",
    role: "warehouse",
  });

  await db.insert(usersTable).values({
    username: "kuryer",
    passwordHash: courierHash,
    fullName: "Jahongir Rahimov",
    role: "courier",
  });

  // Create categories
  const [oziq] = await db.insert(categoriesTable).values({ name: "Oziq-ovqat", description: "Kundalik oziq-ovqat mahsulotlari" }).returning();
  const [ichimlik] = await db.insert(categoriesTable).values({ name: "Ichimliklar", description: "Suv va ichimliklar" }).returning();
  const [maishiy] = await db.insert(categoriesTable).values({ name: "Maishiy", description: "Maishiy ehtiyoj mollari" }).returning();
  const [kanselyariya] = await db.insert(categoriesTable).values({ name: "Kanselyariya", description: "Kanselyariya mahsulotlari" }).returning();

  // Create products
  const [non] = await db.insert(productsTable).values({
    name: "Non (1 dona)",
    barcode: "8600001000001",
    unit: "dona",
    categoryId: oziq.id,
    salePrice: "5000",
    minStockLevel: 20,
  }).returning();

  const [sut] = await db.insert(productsTable).values({
    name: "Sut (1 litr)",
    barcode: "8600001000002",
    unit: "litr",
    categoryId: oziq.id,
    salePrice: "12000",
    minStockLevel: 10,
  }).returning();

  const [suv] = await db.insert(productsTable).values({
    name: "Ichimlik suv (1.5L)",
    barcode: "8600001000003",
    unit: "shisha",
    categoryId: ichimlik.id,
    salePrice: "8000",
    minStockLevel: 30,
  }).returning();

  const [kolaPet] = await db.insert(productsTable).values({
    name: "Kola 2L",
    barcode: "8600001000004",
    unit: "shisha",
    categoryId: ichimlik.id,
    salePrice: "22000",
    minStockLevel: 15,
  }).returning();

  const [sabun] = await db.insert(productsTable).values({
    name: "Qo'l sabuni (500ml)",
    barcode: "8600001000005",
    unit: "dona",
    categoryId: maishiy.id,
    salePrice: "18000",
    minStockLevel: 10,
  }).returning();

  const [daftar] = await db.insert(productsTable).values({
    name: "Daftar (96 varaq)",
    barcode: "8600001000006",
    unit: "dona",
    categoryId: kanselyariya.id,
    salePrice: "15000",
    minStockLevel: 20,
  }).returning();

  const [qalam] = await db.insert(productsTable).values({
    name: "Qalam (ko'k)",
    barcode: "8600001000007",
    unit: "dona",
    categoryId: kanselyariya.id,
    salePrice: "3000",
    minStockLevel: 50,
  }).returning();

  // Create inventory batches (FIFO)
  const batch1 = await db.insert(inventoryBatchesTable).values({
    productId: non.id, costPrice: "3500", quantity: 100, remainingQuantity: 85,
    supplierName: "Novvoy №1",
  }).returning();
  
  const batch2 = await db.insert(inventoryBatchesTable).values({
    productId: sut.id, costPrice: "9000", quantity: 50, remainingQuantity: 45,
    supplierName: "Sut zavodi",
  }).returning();

  const batch3 = await db.insert(inventoryBatchesTable).values({
    productId: suv.id, costPrice: "5500", quantity: 120, remainingQuantity: 110,
    supplierName: "Aqua",
  }).returning();

  const batch4 = await db.insert(inventoryBatchesTable).values({
    productId: kolaPet.id, costPrice: "16000", quantity: 60, remainingQuantity: 52,
    supplierName: "Pepsi distribyutor",
  }).returning();

  const batch5 = await db.insert(inventoryBatchesTable).values({
    productId: sabun.id, costPrice: "12000", quantity: 40, remainingQuantity: 38,
    supplierName: "Kimyo zavodi",
  }).returning();

  const batch6 = await db.insert(inventoryBatchesTable).values({
    productId: daftar.id, costPrice: "10000", quantity: 80, remainingQuantity: 75,
    supplierName: "Yozuv zavodi",
  }).returning();

  const batch7 = await db.insert(inventoryBatchesTable).values({
    productId: qalam.id, costPrice: "1500", quantity: 200, remainingQuantity: 185,
    supplierName: "Qalam zavodi",
  }).returning();

  // Record movements for batches
  for (const [batch, productId] of [
    [batch1[0], non.id],
    [batch2[0], sut.id],
    [batch3[0], suv.id],
    [batch4[0], kolaPet.id],
    [batch5[0], sabun.id],
    [batch6[0], daftar.id],
    [batch7[0], qalam.id],
  ] as const) {
    await db.insert(inventoryMovementsTable).values({
      productId,
      batchId: batch.id,
      type: "in",
      quantity: batch.quantity,
      costPrice: batch.costPrice,
      notes: "Dastlabki qabul",
    });
  }

  // Create customers
  const [ahmadjon] = await db.insert(customersTable).values({
    name: "Ahmadjon Toshev",
    phone: "+998901234567",
    address: "Toshkent, Yunusobod",
    totalDebt: "150000",
    totalPurchases: "850000",
  }).returning();

  const [malika] = await db.insert(customersTable).values({
    name: "Malika Xasanova",
    phone: "+998901234568",
    address: "Toshkent, Chilonzor",
    totalDebt: "0",
    totalPurchases: "1200000",
  }).returning();

  const [jasur] = await db.insert(customersTable).values({
    name: "Jasur Mirzayev",
    phone: "+998901234569",
    address: "Toshkent, Sergeli",
    totalDebt: "300000",
    totalPurchases: "2100000",
  }).returning();

  // Create some sample sales
  const now = new Date();
  
  const [sale1] = await db.insert(salesTable).values({
    invoiceNumber: "INV-20260401-1001",
    customerId: malika.id,
    cashierId: cashier.id,
    status: "delivered",
    paymentType: "cash",
    cashAmount: "75000",
    cardAmount: "0",
    debtAmount: "0",
    totalAmount: "75000",
    totalDiscount: "0",
    totalProfit: "25000",
    isDelivery: false,
  }).returning();

  await db.insert(saleItemsTable).values([
    { saleId: sale1.id, productId: suv.id, quantity: 5, salePrice: "8000", costPrice: "5500", discount: "0", totalAmount: "40000", profit: "12500" },
    { saleId: sale1.id, productId: kolaPet.id, quantity: 1, salePrice: "22000", costPrice: "16000", discount: "0", totalAmount: "22000", profit: "6000" },
    { saleId: sale1.id, productId: non.id, quantity: 2, salePrice: "5000", costPrice: "3500", discount: "0", totalAmount: "10000", profit: "3000" },
    { saleId: sale1.id, productId: qalam.id, quantity: 1, salePrice: "3000", costPrice: "1500", discount: "0", totalAmount: "3000", profit: "1500" },
  ]);

  const [sale2] = await db.insert(salesTable).values({
    invoiceNumber: "INV-20260401-1002",
    customerId: ahmadjon.id,
    cashierId: cashier.id,
    status: "pending",
    paymentType: "mixed",
    cashAmount: "100000",
    cardAmount: "0",
    debtAmount: "150000",
    totalAmount: "250000",
    totalDiscount: "10000",
    totalProfit: "80000",
    isDelivery: true,
    customerAddress: "Toshkent, Yunusobod 7-kv",
    notes: "Uyga yetkazish kerak",
  }).returning();

  await db.insert(saleItemsTable).values([
    { saleId: sale2.id, productId: sut.id, quantity: 10, salePrice: "12000", costPrice: "9000", discount: "10000", totalAmount: "110000", profit: "40000" },
    { saleId: sale2.id, productId: sabun.id, quantity: 5, salePrice: "18000", costPrice: "12000", discount: "0", totalAmount: "90000", profit: "30000" },
    { saleId: sale2.id, productId: daftar.id, quantity: 3, salePrice: "15000", costPrice: "10000", discount: "0", totalAmount: "45000", profit: "15000" },
  ]);

  const [sale3] = await db.insert(salesTable).values({
    invoiceNumber: "INV-20260401-1003",
    customerId: jasur.id,
    cashierId: admin.id,
    status: "prepared",
    paymentType: "card",
    cashAmount: "0",
    cardAmount: "180000",
    debtAmount: "0",
    totalAmount: "180000",
    totalDiscount: "0",
    totalProfit: "60000",
    isDelivery: true,
    customerAddress: "Toshkent, Sergeli 12-kv",
  }).returning();

  await db.insert(saleItemsTable).values([
    { saleId: sale3.id, productId: kolaPet.id, quantity: 5, salePrice: "22000", costPrice: "16000", discount: "0", totalAmount: "110000", profit: "30000" },
    { saleId: sale3.id, productId: suv.id, quantity: 4, salePrice: "8000", costPrice: "5500", discount: "0", totalAmount: "32000", profit: "10000" },
    { saleId: sale3.id, productId: non.id, quantity: 8, salePrice: "5000", costPrice: "3500", discount: "0", totalAmount: "40000", profit: "12000" },
  ]);

  // Add some expenses
  await db.insert(expensesTable).values([
    { category: "Ofis ijarasi", description: "Aprel oyi ijarasi", amount: "2000000" },
    { category: "Ishchi oyligi", description: "Kassir oyligi (Aziz)", amount: "1500000" },
    { category: "Transport", description: "Kuryer transport xarajati", amount: "300000" },
    { category: "Kommunal", description: "Elektr va suv", amount: "250000" },
    { category: "Boshqa", description: "Ofis ehtiyojlari", amount: "150000" },
  ]);

  console.log("Seed completed successfully!");
  console.log("Login credentials:");
  console.log("  Admin: admin / admin123");
  console.log("  Kassir: kassir / kassir123");
  console.log("  Omborchi: ombor / ombor123");
  console.log("  Kuryer: kuryer / kuryer123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
