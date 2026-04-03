import { db, usersTable, categoriesTable, productsTable, inventoryBatchesTable, customersTable, expensesTable, salesTable, saleItemsTable, inventoryMovementsTable, suppliersTable } from "@workspace/db";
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
    fullName: "Umirzoqov Dilshoq",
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

  // Create plumbing categories
  const [quvurlar] = await db.insert(categoriesTable).values({ name: "Quvurlar", description: "PVC va metall quvurlar" }).returning();
  const [kranlar] = await db.insert(categoriesTable).values({ name: "Kranlar va ventillar", description: "Suv kranlar va to'sib-qo'yuvchilar" }).returning();
  const [fitinglar] = await db.insert(categoriesTable).values({ name: "Fitinglar", description: "Quvur biriktirgichlari va fitinglar" }).returning();
  const [jihozlar] = await db.insert(categoriesTable).values({ name: "Santexnika jihozlari", description: "Dush, vanna, umivol'nik va boshqalar" }).returning();

  // Create plumbing products
  const [p1] = await db.insert(productsTable).values({
    name: "PVC quvur 1/2\" (1 metr)",
    barcode: "8600001000001",
    unit: "m",
    categoryId: quvurlar.id,
    salePrice: "12000",
    minStockLevel: 50,
  }).returning();

  const [p2] = await db.insert(productsTable).values({
    name: "PVC quvur 3/4\" (1 metr)",
    barcode: "8600001000002",
    unit: "m",
    categoryId: quvurlar.id,
    salePrice: "18000",
    minStockLevel: 30,
  }).returning();

  const [p3] = await db.insert(productsTable).values({
    name: "Metal quvur 1/2\" (1 metr)",
    barcode: "8600001000003",
    unit: "m",
    categoryId: quvurlar.id,
    salePrice: "35000",
    minStockLevel: 20,
  }).returning();

  const [p4] = await db.insert(productsTable).values({
    name: "Balonchik kran 1/2\"",
    barcode: "8600001000004",
    unit: "dona",
    categoryId: kranlar.id,
    salePrice: "25000",
    minStockLevel: 15,
  }).returning();

  const [p5] = await db.insert(productsTable).values({
    name: "Balonchik kran 3/4\"",
    barcode: "8600001000005",
    unit: "dona",
    categoryId: kranlar.id,
    salePrice: "35000",
    minStockLevel: 10,
  }).returning();

  const [p6] = await db.insert(productsTable).values({
    name: "Burchak fitingi 1/2\"",
    barcode: "8600001000006",
    unit: "dona",
    categoryId: fitinglar.id,
    salePrice: "8000",
    minStockLevel: 20,
  }).returning();

  const [p7] = await db.insert(productsTable).values({
    name: "Mufta 1/2\"",
    barcode: "8600001000007",
    unit: "dona",
    categoryId: fitinglar.id,
    salePrice: "5000",
    minStockLevel: 30,
  }).returning();

  // Create inventory batches (FIFO)
  const batch1 = await db.insert(inventoryBatchesTable).values({
    productId: p1.id, costPrice: "8000", quantity: 200, remainingQuantity: 175,
    supplierName: "PolyPlast Toshkent",
  }).returning();

  const batch2 = await db.insert(inventoryBatchesTable).values({
    productId: p2.id, costPrice: "12000", quantity: 150, remainingQuantity: 130,
    supplierName: "PolyPlast Toshkent",
  }).returning();

  const batch3 = await db.insert(inventoryBatchesTable).values({
    productId: p3.id, costPrice: "22000", quantity: 80, remainingQuantity: 70,
    supplierName: "MetalTrade",
  }).returning();

  const batch4 = await db.insert(inventoryBatchesTable).values({
    productId: p4.id, costPrice: "16000", quantity: 60, remainingQuantity: 52,
    supplierName: "Santex Servis",
  }).returning();

  const batch5 = await db.insert(inventoryBatchesTable).values({
    productId: p5.id, costPrice: "24000", quantity: 40, remainingQuantity: 35,
    supplierName: "Santex Servis",
  }).returning();

  const batch6 = await db.insert(inventoryBatchesTable).values({
    productId: p6.id, costPrice: "5000", quantity: 100, remainingQuantity: 90,
    supplierName: "Fitinlar zavodi",
  }).returning();

  const batch7 = await db.insert(inventoryBatchesTable).values({
    productId: p7.id, costPrice: "3000", quantity: 200, remainingQuantity: 180,
    supplierName: "Fitinlar zavodi",
  }).returning();

  // Record movements for batches
  for (const [batch, productId] of [
    [batch1[0], p1.id],
    [batch2[0], p2.id],
    [batch3[0], p3.id],
    [batch4[0], p4.id],
    [batch5[0], p5.id],
    [batch6[0], p6.id],
    [batch7[0], p7.id],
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
  const [customer1] = await db.insert(customersTable).values({
    name: "Abdullayev Sherzod",
    phone: "+998901234567",
    address: "Toshkent, Yunusobod",
    totalDebt: "150000",
    totalPurchases: "850000",
  }).returning();

  const [customer2] = await db.insert(customersTable).values({
    name: "Karimov Mansur",
    phone: "+998901234568",
    address: "Toshkent, Chilonzor",
    totalDebt: "0",
    totalPurchases: "1200000",
  }).returning();

  const [customer3] = await db.insert(customersTable).values({
    name: "Toshpulatov Jasur",
    phone: "+998901234569",
    address: "Toshkent, Sergeli",
    totalDebt: "300000",
    totalPurchases: "2100000",
  }).returning();

  // Sample sales
  const [sale1] = await db.insert(salesTable).values({
    invoiceNumber: "INV-20260401-1001",
    customerId: customer2.id,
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
    notes: "Tez yetkazib berildi",
  }).returning();

  await db.insert(saleItemsTable).values([
    { saleId: sale1.id, productId: p1.id, quantity: 5, salePrice: "12000", costPrice: "8000", discount: "0", totalAmount: "60000", profit: "20000" },
    { saleId: sale1.id, productId: p4.id, quantity: 1, salePrice: "25000", costPrice: "16000", discount: "0", totalAmount: "25000", profit: "9000" },
  ]);

  const [sale2] = await db.insert(salesTable).values({
    invoiceNumber: "INV-20260401-1002",
    customerId: customer1.id,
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
    notes: "Uyga yetkazish kerak, 3-qavat",
  }).returning();

  await db.insert(saleItemsTable).values([
    { saleId: sale2.id, productId: p3.id, quantity: 5, salePrice: "35000", costPrice: "22000", discount: "10000", totalAmount: "165000", profit: "55000" },
    { saleId: sale2.id, productId: p5.id, quantity: 2, salePrice: "35000", costPrice: "24000", discount: "0", totalAmount: "70000", profit: "22000" },
  ]);

  // Expenses
  await db.insert(expensesTable).values([
    { category: "Ofis ijarasi", description: "Aprel oyi ijarasi", amount: "2000000" },
    { category: "Ishchi oyligi", description: "Kassir oyligi (Aziz)", amount: "1500000" },
    { category: "Transport", description: "Kuryer transport xarajati", amount: "300000" },
    { category: "Kommunal", description: "Elektr va suv", amount: "250000" },
    { category: "Boshqa", description: "Ofis ehtiyojlari", amount: "150000" },
  ]);

  console.log("Seed completed successfully!");
  console.log("  Admin: admin / admin123  (Umirzoqov Dilshoq)");
  console.log("  Kassir: kassir / kassir123");
  console.log("  Omborchi: ombor / ombor123");
  console.log("  Kuryer: kuryer / kuryer123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
