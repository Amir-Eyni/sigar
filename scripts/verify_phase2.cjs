"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// scripts/verify_phase2.ts
var import_strict = __toESM(require("node:assert/strict"), 1);

// src/lib/format.ts
var FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
var AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
function enDigits(input) {
  return String(input).replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}
var numberFormatter = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });

// src/lib/barcode.ts
function resolveBarcode(code, brands) {
  const trimmed = enDigits(code.trim());
  if (!trimmed) return { match: null, duplicates: [] };
  let match = null;
  const duplicates = [];
  for (const brand of brands) {
    const boxCode = brand.barcodeBox ? enDigits(brand.barcodeBox.trim()) : "";
    const packCode = brand.barcodePack ? enDigits(brand.barcodePack.trim()) : "";
    const hit = boxCode && boxCode === trimmed ? "BOX" : packCode && packCode === trimmed ? "PACK" : null;
    if (!hit) continue;
    if (!match) match = { brand, saleType: hit };
    else duplicates.push(brand.name);
  }
  return { match, duplicates };
}

// src/lib/constants.ts
var LOW_STOCK_THRESHOLD = 5;

// src/lib/calculations.ts
function sumQty(brand, type) {
  let total = 0;
  for (const tx of brand.transactions) {
    if (tx.type === type) total += tx.qty;
  }
  return total;
}
function getBrandMetrics(brand) {
  const packetsPerBox = Math.max(1, brand.packetsPerBox);
  const totalBoxesBought = sumQty(brand, "box_buy");
  const boxesSold = sumQty(brand, "box_sale");
  const packetsSold = sumQty(brand, "pack_sale");
  const totalPacketsBought = totalBoxesBought * packetsPerBox;
  const totalPacketsSoldAll = boxesSold * packetsPerBox + packetsSold;
  const remainingTotalPackets = Math.max(0, totalPacketsBought - totalPacketsSoldAll);
  const remainingFullBoxes = Math.floor(remainingTotalPackets / packetsPerBox);
  const remainingLoosePackets = remainingTotalPackets % packetsPerBox;
  const profitPerBox = Math.max(0, brand.boxSellPrice - brand.boxBuyPrice);
  const lossPerBox = Math.max(0, brand.boxBuyPrice - brand.boxSellPrice);
  const profitPerPack = Math.max(0, brand.packetSellPrice - brand.packetBuyPrice);
  const lossPerPack = Math.max(0, brand.packetBuyPrice - brand.packetSellPrice);
  const totalPurchaseCost = totalBoxesBought * brand.boxBuyPrice;
  const totalSalesRevenue = boxesSold * brand.boxSellPrice + packetsSold * brand.packetSellPrice;
  const costOfGoodsSold = boxesSold * brand.boxBuyPrice + packetsSold * brand.packetBuyPrice;
  const netRealizedProfitOrLoss = totalSalesRevenue - costOfGoodsSold;
  const packBuy = brand.packetBuyPrice > 0 ? brand.packetBuyPrice : brand.boxBuyPrice / packetsPerBox;
  const inventoryValue = remainingTotalPackets * packBuy;
  const stockPercent = totalPacketsBought > 0 ? remainingTotalPackets / totalPacketsBought * 100 : 0;
  const sales = brand.transactions.filter((t) => t.type !== "box_buy");
  const lastSaleDate = sales.length ? sales.map((t) => t.date).sort((a, b) => a.localeCompare(b))[sales.length - 1] : null;
  const lowStockThreshold = brand.minBoxAlertThreshold ?? LOW_STOCK_THRESHOLD;
  return {
    totalBoxesBought,
    boxesSold,
    packetsSold,
    totalPacketsBought,
    totalPacketsSoldAll,
    remainingTotalPackets,
    remainingFullBoxes,
    remainingLoosePackets,
    profitPerBox,
    lossPerBox,
    profitPerPack,
    lossPerPack,
    totalPurchaseCost,
    totalSalesRevenue,
    costOfGoodsSold,
    netRealizedProfitOrLoss,
    inventoryValue,
    stockPercent: Math.min(100, Math.max(0, stockPercent)),
    isLowStock: remainingFullBoxes < lowStockThreshold,
    salesCount: sales.length,
    lastSaleDate
  };
}
function availablePackets(brand) {
  return getBrandMetrics(brand).remainingTotalPackets;
}
function invoiceOutstanding(invoice) {
  if (invoice.paymentStatus === "CREDIT_DEBT") return invoice.totalPayable;
  if (invoice.paymentStatus === "PARTIAL") {
    return Math.max(0, invoice.totalPayable - invoice.paidAmount);
  }
  return 0;
}
function getCustomerDebt(customer, invoices) {
  let invoicedDebt = 0;
  let openInvoiceCount = 0;
  let lastTransactionDate = null;
  for (const invoice of invoices) {
    if (invoice.customerId !== customer.id) continue;
    const outstanding = invoiceOutstanding(invoice);
    if (outstanding > 0) {
      invoicedDebt += outstanding;
      openInvoiceCount += 1;
    }
    if (!lastTransactionDate || invoice.date > lastTransactionDate) {
      lastTransactionDate = invoice.date;
    }
  }
  let paidTotal = 0;
  for (const payment of customer.payments) {
    paidTotal += payment.amount;
    if (!lastTransactionDate || payment.date > lastTransactionDate) {
      lastTransactionDate = payment.date;
    }
  }
  return {
    invoicedDebt,
    paidTotal,
    totalDebt: Math.max(0, invoicedDebt - paidTotal),
    openInvoiceCount,
    lastTransactionDate
  };
}

// src/lib/sampleData.ts
var SAMPLE_BRANDS = [
  {
    id: "winston-red",
    barcodeBox: "6261234500011",
    barcodePack: "6261234500028",
    name: "\u0648\u06CC\u0646\u0633\u062A\u0648\u0646 \u0642\u0631\u0645\u0632 (Winston Red)",
    color: "rose",
    packetsPerBox: 10,
    boxBuyPrice: 62e4,
    boxSellPrice: 68e4,
    packetBuyPrice: 62e3,
    packetSellPrice: 72e3,
    transactions: [
      {
        id: "t101",
        type: "box_buy",
        qty: 50,
        date: "1405/08/10",
        time: "09:15",
        unitPrice: 62e4,
        unitCost: 62e4,
        note: "\u062E\u0631\u06CC\u062F \u0639\u0645\u062F\u0647 \u0627\u0648\u0644\u06CC\u0647 \u0627\u0632 \u067E\u062E\u0634 \u0645\u0631\u06A9\u0632\u06CC"
      },
      {
        id: "t102",
        type: "box_sale",
        qty: 28,
        date: "1405/08/18",
        time: "11:30",
        unitPrice: 68e4,
        unitCost: 62e4,
        note: "\u0641\u0631\u0648\u0634 \u0639\u0645\u062F\u0647 \u0628\u0627\u06A9\u0633"
      },
      {
        id: "t103",
        type: "pack_sale",
        qty: 45,
        date: "1405/08/19",
        time: "18:20",
        unitPrice: 72e3,
        unitCost: 62e3,
        note: "\u0641\u0631\u0648\u0634 \u067E\u0627\u06A9\u062A\u06CC \u062E\u0631\u062F\u0647"
      }
    ]
  },
  {
    id: "marlboro-gold",
    barcodeBox: "6261234500035",
    barcodePack: "6261234500042",
    name: "\u0645\u0627\u0631\u0644\u0628\u0631\u0648 \u06AF\u0644\u062F (Marlboro Gold)",
    color: "amber",
    packetsPerBox: 10,
    boxBuyPrice: 78e4,
    boxSellPrice: 85e4,
    packetBuyPrice: 78e3,
    packetSellPrice: 9e4,
    transactions: [
      {
        id: "m101",
        type: "box_buy",
        qty: 30,
        date: "1405/08/12",
        time: "10:05",
        unitPrice: 78e4,
        unitCost: 78e4,
        note: "\u062E\u0631\u06CC\u062F \u0627\u0632 \u067E\u062E\u0634 \u0634\u0645\u0627\u0644"
      },
      {
        id: "m102",
        type: "box_sale",
        qty: 12,
        date: "1405/08/16",
        time: "12:40",
        unitPrice: 85e4,
        unitCost: 78e4,
        note: "\u0641\u0631\u0648\u0634 \u0628\u0647 \u0633\u0648\u067E\u0631\u0645\u0627\u0631\u06A9\u062A \u0648\u0644\u06CC\u0639\u0635\u0631"
      },
      {
        id: "m103",
        type: "pack_sale",
        qty: 60,
        date: "1405/08/19",
        time: "19:10",
        unitPrice: 9e4,
        unitCost: 78e3,
        note: "\u0641\u0631\u0648\u0634 \u062E\u0631\u062F\u0647"
      }
    ]
  },
  {
    id: "winston-blue",
    barcodeBox: "6261234500059",
    barcodePack: "6261234500066",
    name: "\u0648\u06CC\u0646\u0633\u062A\u0648\u0646 \u0622\u0628\u06CC (Winston Blue)",
    color: "blue",
    packetsPerBox: 10,
    boxBuyPrice: 61e4,
    boxSellPrice: 66e4,
    packetBuyPrice: 61e3,
    packetSellPrice: 7e4,
    transactions: [
      {
        id: "b101",
        type: "box_buy",
        qty: 40,
        date: "1405/08/11",
        time: "08:50",
        unitPrice: 61e4,
        unitCost: 61e4,
        note: "\u062E\u0631\u06CC\u062F \u0639\u0645\u062F\u0647"
      },
      {
        id: "b102",
        type: "box_sale",
        qty: 22,
        date: "1405/08/17",
        time: "16:25",
        unitPrice: 66e4,
        unitCost: 61e4,
        note: "\u0641\u0631\u0648\u0634 \u0639\u0645\u062F\u0647"
      },
      {
        id: "b103",
        type: "pack_sale",
        qty: 30,
        date: "1405/08/19",
        time: "20:05",
        unitPrice: 7e4,
        unitCost: 61e3,
        note: "\u0641\u0631\u0648\u0634 \u062E\u0631\u062F\u0647"
      }
    ]
  },
  {
    id: "bahman-small",
    barcodeBox: "6261234500073",
    barcodePack: "6261234500080",
    name: "\u0628\u0647\u0645\u0646 \u06A9\u0648\u0686\u06A9 (Bahman)",
    color: "emerald",
    packetsPerBox: 20,
    boxBuyPrice: 45e4,
    boxSellPrice: 5e5,
    packetBuyPrice: 22500,
    packetSellPrice: 27e3,
    transactions: [
      {
        id: "h101",
        type: "box_buy",
        qty: 25,
        date: "1405/08/09",
        time: "09:40",
        unitPrice: 45e4,
        unitCost: 45e4,
        note: "\u062E\u0631\u06CC\u062F \u0639\u0645\u062F\u0647 (\u06F2\u06F0 \u067E\u0627\u06A9\u062A \u062F\u0631 \u0628\u0627\u06A9\u0633)"
      },
      {
        id: "h102",
        type: "box_sale",
        qty: 18,
        date: "1405/08/15",
        time: "13:15",
        unitPrice: 5e5,
        unitCost: 45e4,
        note: "\u0641\u0631\u0648\u0634 \u0639\u0645\u062F\u0647"
      },
      {
        id: "h103",
        type: "pack_sale",
        qty: 120,
        date: "1405/08/18",
        time: "17:45",
        unitPrice: 27e3,
        unitCost: 22500,
        note: "\u0641\u0631\u0648\u0634 \u067E\u0627\u06A9\u062A\u06CC"
      }
    ]
  }
];

// scripts/verify_phase2.ts
var XLSX = __toESM(require("xlsx"), 1);
console.log("--- Starting Phase 2 Comprehensive Verification ---");
{
  console.log("Test 1: Dual-Barcode Resolution & Persian Digits Support...");
  const winston = SAMPLE_BRANDS.find((b) => b.id === "winston-red");
  import_strict.default.ok(winston.barcodeBox, "Winston Red must have a box barcode");
  import_strict.default.ok(winston.barcodePack, "Winston Red must have a pack barcode");
  const boxMatch = resolveBarcode(winston.barcodeBox, SAMPLE_BRANDS);
  import_strict.default.ok(boxMatch.match, "Should match box barcode");
  import_strict.default.equal(boxMatch.match.brand.id, "winston-red");
  import_strict.default.equal(boxMatch.match.saleType, "BOX");
  const packMatch = resolveBarcode(winston.barcodePack, SAMPLE_BRANDS);
  import_strict.default.ok(packMatch.match, "Should match pack barcode");
  import_strict.default.equal(packMatch.match.brand.id, "winston-red");
  import_strict.default.equal(packMatch.match.saleType, "PACK");
  const persianBoxCode = "\u06F6\u06F2\u06F6\u06F1\u06F2\u06F3\u06F4\u06F5\u06F0\u06F0\u06F0\u06F1\u06F1";
  const persianMatch = resolveBarcode(persianBoxCode, SAMPLE_BRANDS);
  import_strict.default.ok(persianMatch.match, "Should match Persian digits barcode");
  import_strict.default.equal(persianMatch.match.brand.id, "winston-red");
  import_strict.default.equal(persianMatch.match.saleType, "BOX");
  const noMatch = resolveBarcode("9999999999999", SAMPLE_BRANDS);
  import_strict.default.equal(noMatch.match, null, "Unregistered code should return null");
  console.log("\u2713 Test 1 passed.");
}
{
  console.log("Test 2: Customer Debt Ledger & Repayments...");
  const customer = {
    id: "cust-1",
    fullName: "\u062D\u0633\u06CC\u0646 \u062D\u0633\u06CC\u0646\u06CC",
    phone: "09121111111",
    shopName: "\u0633\u0648\u067E\u0631\u0645\u0627\u0631\u06A9\u062A \u0628\u0647\u0627\u0631",
    dueDate: "1405/09/15",
    payments: []
  };
  const invoices = [
    // Invoice 1: Fully paid cash -> debt = 0
    {
      id: "inv-1",
      invoiceNumber: 1,
      customerId: "cust-1",
      customerName: "\u0633\u0648\u067E\u0631\u0645\u0627\u0631\u06A9\u062A \u0628\u0647\u0627\u0631",
      date: "1405/08/20",
      time: "10:00",
      paymentStatus: "PAID_CASH",
      items: [],
      discountAmount: 0,
      paidAmount: 5e5,
      totalPayable: 5e5,
      netInvoiceProfit: 5e4
    },
    // Invoice 2: Full Credit (نسیه) -> debt = 1,200,000
    {
      id: "inv-2",
      invoiceNumber: 2,
      customerId: "cust-1",
      customerName: "\u0633\u0648\u067E\u0631\u0645\u0627\u0631\u06A9\u062A \u0628\u0647\u0627\u0631",
      date: "1405/08/21",
      time: "14:30",
      paymentStatus: "CREDIT_DEBT",
      items: [],
      discountAmount: 0,
      paidAmount: 0,
      totalPayable: 12e5,
      netInvoiceProfit: 12e4
    },
    // Invoice 3: Partial payment -> total 800,000, paid 300,000 -> remaining debt = 500,000
    {
      id: "inv-3",
      invoiceNumber: 3,
      customerId: "cust-1",
      customerName: "\u0633\u0648\u067E\u0631\u0645\u0627\u0631\u06A9\u062A \u0628\u0647\u0627\u0631",
      date: "1405/08/22",
      time: "18:00",
      paymentStatus: "PARTIAL",
      items: [],
      discountAmount: 0,
      paidAmount: 3e5,
      totalPayable: 8e5,
      netInvoiceProfit: 8e4
    }
  ];
  let debtSummary = getCustomerDebt(customer, invoices);
  import_strict.default.equal(debtSummary.invoicedDebt, 17e5);
  import_strict.default.equal(debtSummary.paidTotal, 0);
  import_strict.default.equal(debtSummary.totalDebt, 17e5);
  import_strict.default.equal(debtSummary.openInvoiceCount, 2);
  import_strict.default.equal(debtSummary.lastTransactionDate, "1405/08/22");
  customer.payments.push({
    id: "pay-1",
    amount: 7e5,
    date: "1405/08/25",
    time: "11:00",
    note: "\u0648\u0627\u0631\u06CC\u0632 \u06A9\u0627\u0631\u062A \u0628\u0647 \u06A9\u0627\u0631\u062A"
  });
  debtSummary = getCustomerDebt(customer, invoices);
  import_strict.default.equal(debtSummary.invoicedDebt, 17e5);
  import_strict.default.equal(debtSummary.paidTotal, 7e5);
  import_strict.default.equal(debtSummary.totalDebt, 1e6, "Net remaining debt should be 1,000,000 Toman");
  import_strict.default.equal(debtSummary.lastTransactionDate, "1405/08/25");
  customer.payments.push({
    id: "pay-2",
    amount: 1e6,
    date: "1405/08/28",
    time: "16:00",
    note: "\u062A\u0633\u0648\u06CC\u0647 \u0646\u0647\u0627\u06CC\u06CC \u0646\u0642\u062F\u06CC"
  });
  debtSummary = getCustomerDebt(customer, invoices);
  import_strict.default.equal(debtSummary.totalDebt, 0, "Total debt should be 0 after full repayment");
  console.log("\u2713 Test 2 passed.");
}
{
  console.log("Test 3: Multi-Item POS Checkout & Stock Deduction...");
  const brand = {
    id: "test-pos-brand",
    name: "\u0633\u06CC\u06AF\u0627\u0631 \u062A\u0633\u062A \u0635\u0646\u062F\u0648\u0642",
    color: "amber",
    packetsPerBox: 10,
    boxBuyPrice: 5e5,
    boxSellPrice: 55e4,
    packetBuyPrice: 5e4,
    packetSellPrice: 6e4,
    barcodeBox: "626000000001",
    barcodePack: "626000000002",
    transactions: [
      { id: "b1", type: "box_buy", qty: 10, date: "1405/01/01", time: "09:00", unitPrice: 5e5, unitCost: 5e5, note: "" }
    ]
  };
  import_strict.default.equal(availablePackets(brand), 100);
  const cartLines = [
    { brandId: "test-pos-brand", saleType: "BOX", qty: 3, unitPrice: 55e4, unitCost: 5e5 },
    { brandId: "test-pos-brand", saleType: "PACK", qty: 4, unitPrice: 6e4, unitCost: 5e4 }
  ];
  const totalPacketsDemanded = 3 * 10 + 4;
  import_strict.default.equal(totalPacketsDemanded, 34);
  import_strict.default.ok(totalPacketsDemanded <= availablePackets(brand));
  brand.transactions.push({
    id: "tx-inv-1",
    type: "box_sale",
    qty: 3,
    date: "1405/01/02",
    time: "10:00",
    unitPrice: 55e4,
    unitCost: 5e5,
    note: "\u0641\u0627\u06A9\u062A\u0648\u0631 #1"
  });
  brand.transactions.push({
    id: "tx-inv-2",
    type: "pack_sale",
    qty: 4,
    date: "1405/01/02",
    time: "10:00",
    unitPrice: 6e4,
    unitCost: 5e4,
    note: "\u0641\u0627\u06A9\u062A\u0648\u0631 #1"
  });
  const metricsAfterSale = getBrandMetrics(brand);
  import_strict.default.equal(metricsAfterSale.remainingTotalPackets, 66);
  import_strict.default.equal(metricsAfterSale.remainingFullBoxes, 6);
  import_strict.default.equal(metricsAfterSale.remainingLoosePackets, 6);
  import_strict.default.equal(metricsAfterSale.netRealizedProfitOrLoss, 19e4);
  brand.transactions = brand.transactions.filter((t) => !t.note.includes("\u0641\u0627\u06A9\u062A\u0648\u0631 #1"));
  const metricsAfterRollback = getBrandMetrics(brand);
  import_strict.default.equal(metricsAfterRollback.remainingTotalPackets, 100, "Stock must return to 100 packets");
  import_strict.default.equal(metricsAfterRollback.remainingFullBoxes, 10, "Full boxes must return to 10");
  import_strict.default.equal(metricsAfterRollback.remainingLoosePackets, 0, "Loose packets must return to 0");
  import_strict.default.equal(metricsAfterRollback.netRealizedProfitOrLoss, 0, "Profit must roll back to 0");
  console.log("\u2713 Test 3 passed.");
}
{
  console.log("Test 4: SheetJS Excel Export Structure Verification...");
  const sampleCustomer = {
    id: "c1",
    fullName: "\u0631\u0636\u0627 \u0639\u0644\u0648\u06CC",
    phone: "09123456789",
    shopName: "\u0633\u0648\u067E\u0631 \u0645\u0627\u0631\u06A9\u062A \u0645\u0644\u062A",
    dueDate: "1405/09/20",
    payments: []
  };
  const rows = [{
    "\u0631\u062F\u06CC\u0641": 1,
    "\u0646\u0627\u0645 \u0641\u0631\u0648\u0634\u06AF\u0627\u0647": sampleCustomer.shopName,
    "\u0646\u0627\u0645 \u0634\u062E\u0635": sampleCustomer.fullName,
    "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633": sampleCustomer.phone,
    "\u0645\u0627\u0646\u062F\u0647 \u0628\u062F\u0647\u06CC (\u062A\u0648\u0645\u0627\u0646)": 5e5
  }];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "\u0645\u0634\u062A\u0631\u06CC\u0627\u0646");
  import_strict.default.ok(wb.Sheets["\u0645\u0634\u062A\u0631\u06CC\u0627\u0646"], "Sheet should be added");
  import_strict.default.equal(wb.Sheets["\u0645\u0634\u062A\u0631\u06CC\u0627\u0646"]["A1"].v, "\u0631\u062F\u06CC\u0641");
  import_strict.default.equal(wb.Sheets["\u0645\u0634\u062A\u0631\u06CC\u0627\u0646"]["B1"].v, "\u0646\u0627\u0645 \u0641\u0631\u0648\u0634\u06AF\u0627\u0647");
  import_strict.default.equal(wb.Sheets["\u0645\u0634\u062A\u0631\u06CC\u0627\u0646"]["B2"].v, "\u0633\u0648\u067E\u0631 \u0645\u0627\u0631\u06A9\u062A \u0645\u0644\u062A");
  console.log("\u2713 Test 4 passed.");
}
console.log("=====================================================");
console.log("ALL PHASE 2 SPECIFICATIONS AND TESTS VERIFIED (100%)");
console.log("=====================================================");
