// scripts/verify_phase1.ts
import assert from "node:assert/strict";

// src/lib/constants.ts
var LOW_STOCK_THRESHOLD = 5;
var THEME_KEYS = ["amber", "rose", "blue", "emerald", "purple", "slate"];
var TX_TYPE_KEYS = ["box_sale", "pack_sale", "box_buy"];
var PAYMENT_STATUS_KEYS = [
  "PAID_CASH",
  "PAID_POS",
  "CREDIT_DEBT",
  "PARTIAL"
];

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
function getPortfolioMetrics(brands) {
  const result = {
    brandCount: brands.length,
    totalBoxesBought: 0,
    boxesSold: 0,
    packetsSold: 0,
    remainingFullBoxes: 0,
    remainingLoosePackets: 0,
    remainingTotalPackets: 0,
    totalPurchaseCost: 0,
    totalSalesRevenue: 0,
    costOfGoodsSold: 0,
    netRealizedProfitOrLoss: 0,
    totalProfit: 0,
    totalLoss: 0,
    inventoryValue: 0,
    lowStockCount: 0
  };
  for (const brand of brands) {
    const m = getBrandMetrics(brand);
    result.totalBoxesBought += m.totalBoxesBought;
    result.boxesSold += m.boxesSold;
    result.packetsSold += m.packetsSold;
    result.remainingFullBoxes += m.remainingFullBoxes;
    result.remainingLoosePackets += m.remainingLoosePackets;
    result.remainingTotalPackets += m.remainingTotalPackets;
    result.totalPurchaseCost += m.totalPurchaseCost;
    result.totalSalesRevenue += m.totalSalesRevenue;
    result.costOfGoodsSold += m.costOfGoodsSold;
    result.netRealizedProfitOrLoss += m.netRealizedProfitOrLoss;
    result.inventoryValue += m.inventoryValue;
    if (m.netRealizedProfitOrLoss >= 0) result.totalProfit += m.netRealizedProfitOrLoss;
    else result.totalLoss += Math.abs(m.netRealizedProfitOrLoss);
    if (m.isLowStock) result.lowStockCount += 1;
  }
  return result;
}
function salePacketsNeeded(type, qty, packetsPerBox) {
  if (type === "box_sale") return qty * Math.max(1, packetsPerBox);
  if (type === "pack_sale") return qty;
  return 0;
}
function availablePackets(brand) {
  return getBrandMetrics(brand).remainingTotalPackets;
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
function newId(prefix = "id") {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    return `${prefix}_${cryptoObj.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// src/lib/format.ts
var FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
var AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
function faDigits(input) {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}
function enDigits(input) {
  return String(input).replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}
var numberFormatter = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
function safeInt(value, fallback = 0, max = 1e12) {
  const n = typeof value === "number" ? value : Number(enDigits(String(value ?? "")));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(0, Math.round(n)));
}

// src/lib/persianDate.ts
var jalaliFormatter = new Intl.DateTimeFormat("en-u-ca-persian", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
function partsOf(date) {
  const parts = jalaliFormatter.formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    y: get("year").replace(/\D/g, ""),
    m: get("month").padStart(2, "0"),
    d: get("day").padStart(2, "0")
  };
}
function toJalali(date) {
  const { y, m, d } = partsOf(date);
  return `${y}/${m}/${d}`;
}
function todayJalali() {
  return toJalali(/* @__PURE__ */ new Date());
}
function normalizeDate(input) {
  const ascii = enDigits(String(input ?? "")).trim().replace(/[.\-\s]/g, "/").replace(/\/+/g, "/");
  const match = ascii.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1300 || year > 1500) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
}
function formatJalali(date) {
  return faDigits(date);
}
function normalizeTime(input) {
  const ascii = enDigits(String(input ?? "")).trim().replace(/[.\-]/g, ":");
  const match = ascii.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
function dateTimeKey(date, time) {
  return `${date} ${time}`;
}

// src/lib/backup.ts
var BACKUP_SCHEMA_VERSION = "2.0.0";
function buildBackup(brands, customers = [], invoices = [], invoiceSeq = 0) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: "sigar-accounting",
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    brands,
    customers,
    invoices,
    invoiceSeq
  };
}
function asTheme(value) {
  return THEME_KEYS.includes(value) ? value : "slate";
}
function asTxType(value) {
  return TX_TYPE_KEYS.includes(value) ? value : null;
}
function asPaymentStatus(value) {
  return PAYMENT_STATUS_KEYS.includes(value) ? value : "PAID_CASH";
}
function asSaleType(value) {
  return value === "PACK" ? "PACK" : "BOX";
}
function parseBackup(text) {
  let raw;
  if (typeof text === "string") {
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error("\u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u06CC\u06A9 JSON \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A.");
    }
  } else if (text && typeof text === "object") {
    raw = text;
  } else {
    throw new Error("\u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u06CC\u06A9 JSON \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A.");
  }
  const candidate = raw;
  const list = Array.isArray(candidate) ? candidate : candidate && Array.isArray(candidate.brands) ? candidate.brands : null;
  if (!list) {
    throw new Error("\u0633\u0627\u062E\u062A\u0627\u0631 \u0641\u0627\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A: \u0622\u0631\u0627\u06CC\u0647 \xABbrands\xBB \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.");
  }
  if (list.length === 0) {
    throw new Error("\u0641\u0627\u06CC\u0644 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u0647\u06CC\u0686 \u0628\u0631\u0646\u062F\u06CC \u0646\u062F\u0627\u0631\u062F.");
  }
  const warnings = [];
  const brands = [];
  list.forEach((item, index) => {
    const source = item;
    const name = typeof source?.name === "string" ? source.name.trim() : "";
    if (!name) {
      warnings.push(`\u0631\u062F\u06CC\u0641 ${index + 1}: \u0646\u0627\u0645 \u0628\u0631\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0648\u062F \u0648 \u0646\u0627\u062F\u06CC\u062F\u0647 \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F.`);
      return;
    }
    const transactions = [];
    const txList = Array.isArray(source.transactions) ? source.transactions : [];
    txList.forEach((rawTx) => {
      const tx = rawTx;
      const type = asTxType(tx?.type);
      const date = normalizeDate(String(tx?.date ?? ""));
      const time = normalizeTime(String(tx?.time ?? ""));
      const qty = safeInt(tx?.qty, 0, 1e6);
      if (!type || !date || !time || qty <= 0) {
        warnings.push(`\xAB${name}\xBB: \u06CC\u06A9 \u062A\u0631\u0627\u06A9\u0646\u0634 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u062D\u0630\u0641 \u0634\u062F.`);
        return;
      }
      transactions.push({
        id: typeof tx.id === "string" && tx.id ? tx.id : newId("tx"),
        type,
        qty,
        date,
        time,
        unitPrice: safeInt(tx.unitPrice, 0),
        unitCost: safeInt(tx.unitCost, 0),
        note: typeof tx.note === "string" ? tx.note.slice(0, 500) : ""
      });
    });
    brands.push({
      id: typeof source.id === "string" && source.id ? source.id : newId("brand"),
      name,
      color: asTheme(source.color),
      packetsPerBox: Math.min(50, Math.max(1, safeInt(source.packetsPerBox, 10))),
      boxBuyPrice: safeInt(source.boxBuyPrice, 0),
      boxSellPrice: safeInt(source.boxSellPrice, 0),
      packetBuyPrice: safeInt(source.packetBuyPrice, 0),
      packetSellPrice: safeInt(source.packetSellPrice, 0),
      barcodeBox: typeof source.barcodeBox === "string" ? source.barcodeBox.trim().slice(0, 32) : "",
      barcodePack: typeof source.barcodePack === "string" ? source.barcodePack.trim().slice(0, 32) : "",
      minBoxAlertThreshold: typeof source.minBoxAlertThreshold === "number" && source.minBoxAlertThreshold >= 0 ? Math.min(1e3, Math.round(source.minBoxAlertThreshold)) : void 0,
      transactions
    });
  });
  if (brands.length === 0) {
    throw new Error("\u0647\u06CC\u0686 \u0628\u0631\u0646\u062F \u0645\u0639\u062A\u0628\u0631\u06CC \u062F\u0631 \u0641\u0627\u06CC\u0644 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.");
  }
  const customers = [];
  const rawCustomers = !Array.isArray(candidate) && Array.isArray(candidate?.customers) ? candidate.customers : [];
  rawCustomers.forEach((item, index) => {
    const src = item;
    const fullName = typeof src?.fullName === "string" ? src.fullName.trim() : "";
    const shopName = typeof src?.shopName === "string" ? src.shopName.trim() : "";
    const phone = typeof src?.phone === "string" ? src.phone.trim() : "";
    const dueDate = typeof src?.dueDate === "string" ? normalizeDate(src.dueDate) ?? src.dueDate.trim() : "";
    if (!fullName && !shopName) {
      warnings.push(`\u0645\u0634\u062A\u0631\u06CC \u0631\u062F\u06CC\u0641 ${index + 1}: \u0646\u0627\u0645 \u0645\u0634\u062A\u0631\u06CC \u06CC\u0627 \u0641\u0631\u0648\u0634\u06AF\u0627\u0647 \u062E\u0627\u0644\u06CC \u0628\u0648\u062F \u0648 \u0646\u0627\u062F\u06CC\u062F\u0647 \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F.`);
      return;
    }
    const payments = [];
    const rawPayments = Array.isArray(src?.payments) ? src.payments : [];
    rawPayments.forEach((p) => {
      const pay = p;
      const amount = safeInt(pay?.amount, 0);
      const date = normalizeDate(String(pay?.date ?? "")) ?? todayJalali();
      const time = normalizeTime(String(pay?.time ?? "")) ?? "00:00";
      if (amount <= 0) return;
      payments.push({
        id: typeof pay?.id === "string" && pay.id ? pay.id : newId("pay"),
        amount,
        date,
        time,
        note: typeof pay?.note === "string" ? pay.note.slice(0, 500) : ""
      });
    });
    customers.push({
      id: typeof src?.id === "string" && src.id ? src.id : newId("cust"),
      fullName,
      phone,
      shopName,
      dueDate,
      payments
    });
  });
  const invoices = [];
  const rawInvoices = !Array.isArray(candidate) && Array.isArray(candidate?.invoices) ? candidate.invoices : [];
  rawInvoices.forEach((item, index) => {
    const src = item;
    const invoiceNumber = safeInt(src?.invoiceNumber, 0);
    const date = normalizeDate(String(src?.date ?? ""));
    const time = normalizeTime(String(src?.time ?? "")) ?? "00:00";
    if (!date || invoiceNumber <= 0) {
      warnings.push(`\u0641\u0627\u06A9\u062A\u0648\u0631 \u0631\u062F\u06CC\u0641 ${index + 1}: \u062A\u0627\u0631\u06CC\u062E \u06CC\u0627 \u0634\u0645\u0627\u0631\u0647 \u0641\u0627\u06A9\u062A\u0648\u0631 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F \u0648 \u0646\u0627\u062F\u06CC\u062F\u0647 \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F.`);
      return;
    }
    const items = [];
    const rawItems = Array.isArray(src?.items) ? src.items : [];
    rawItems.forEach((it) => {
      const itemSrc = it;
      const brandId = typeof itemSrc?.brandId === "string" ? itemSrc.brandId : "";
      const brandName = typeof itemSrc?.brandName === "string" ? itemSrc.brandName : "";
      const saleType = asSaleType(itemSrc?.saleType);
      const qty = safeInt(itemSrc?.qty, 0);
      const unitPrice = safeInt(itemSrc?.unitPrice, 0);
      const unitCost = safeInt(itemSrc?.unitCost, 0);
      if (!brandId || qty <= 0) return;
      items.push({
        brandId,
        brandName,
        saleType,
        qty,
        unitPrice,
        unitCost
      });
    });
    if (items.length === 0) {
      warnings.push(`\u0641\u0627\u06A9\u062A\u0648\u0631 #${invoiceNumber}: \u0647\u06CC\u0686 \u0631\u062F\u06CC\u0641 \u06A9\u0627\u0644\u0627\u06CC\u06CC \u0646\u062F\u0627\u0634\u062A \u0648 \u0646\u0627\u062F\u06CC\u062F\u0647 \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F.`);
      return;
    }
    const paymentStatus = asPaymentStatus(src?.paymentStatus);
    const discountAmount = safeInt(src?.discountAmount, 0);
    const totalPayable = safeInt(src?.totalPayable, 0);
    const paidAmount = safeInt(src?.paidAmount, 0);
    const netInvoiceProfit = typeof src?.netInvoiceProfit === "number" ? src.netInvoiceProfit : 0;
    const customerId = typeof src?.customerId === "string" && src.customerId ? src.customerId : null;
    const customerName = typeof src?.customerName === "string" ? src.customerName : "";
    invoices.push({
      id: typeof src?.id === "string" && src.id ? src.id : newId("inv"),
      invoiceNumber,
      customerId,
      customerName,
      date,
      time,
      paymentStatus,
      items,
      discountAmount,
      paidAmount,
      totalPayable,
      netInvoiceProfit
    });
  });
  let invoiceSeq = 0;
  if (!Array.isArray(candidate) && typeof candidate?.invoiceSeq === "number") {
    invoiceSeq = safeInt(candidate.invoiceSeq, 0);
  } else if (invoices.length > 0) {
    invoiceSeq = Math.max(...invoices.map((inv) => inv.invoiceNumber), 0);
  }
  return { brands, customers, invoices, invoiceSeq, warnings };
}

// scripts/verify_phase1.ts
console.log("--- Starting Phase 1 Comprehensive Verification ---");
{
  console.log("Test 1: Box-to-Pack Conversion & Winston Red Golden Formulas...");
  const winston = SAMPLE_BRANDS.find((b) => b.id === "winston-red");
  assert.ok(winston, "Winston Red must exist in SAMPLE_BRANDS");
  const metrics = getBrandMetrics(winston);
  assert.equal(metrics.totalBoxesBought, 50, "Total boxes bought should be 50");
  assert.equal(metrics.totalPacketsBought, 500, "Total packets bought should be 500");
  assert.equal(metrics.boxesSold, 28, "Boxes sold should be 28");
  assert.equal(metrics.packetsSold, 45, "Packets sold should be 45");
  assert.equal(metrics.totalPacketsSoldAll, 325, "Total packets sold should be 325");
  assert.equal(metrics.remainingTotalPackets, 175, "Remaining packets should be 175");
  assert.equal(metrics.remainingFullBoxes, 17, "Remaining full boxes should be 17");
  assert.equal(metrics.remainingLoosePackets, 5, "Remaining loose packets should be 5");
  assert.equal(metrics.profitPerBox, 6e4, "Profit per box should be 60,000 Toman");
  assert.equal(metrics.lossPerBox, 0, "Loss per box should be 0");
  assert.equal(metrics.profitPerPack, 1e4, "Profit per pack should be 10,000 Toman");
  assert.equal(metrics.lossPerPack, 0, "Loss per pack should be 0");
  assert.equal(metrics.totalPurchaseCost, 31e6, "Total purchase cost should be 31,000,000 Toman");
  assert.equal(metrics.totalSalesRevenue, 2228e4, "Total sales revenue should be 22,280,000 Toman");
  assert.equal(metrics.costOfGoodsSold, 2015e4, "COGS should be 20,150,000 Toman");
  assert.equal(metrics.netRealizedProfitOrLoss, 213e4, "Net realized profit should be 2,130,000 Toman");
  assert.equal(metrics.inventoryValue, 1085e4, "Inventory valuation should be 10,850,000 Toman");
  assert.equal(metrics.isLowStock, false, "17 boxes is above threshold (5)");
  console.log("\u2713 Test 1 passed.");
}
{
  console.log("Test 2: Automatic Stock Rollback upon Transaction Deletion...");
  const baseWinston = SAMPLE_BRANDS.find((b) => b.id === "winston-red");
  const winstonClone = JSON.parse(JSON.stringify(baseWinston));
  winstonClone.transactions = winstonClone.transactions.filter((t) => t.id !== "t103");
  let metrics = getBrandMetrics(winstonClone);
  assert.equal(metrics.packetsSold, 0, "Packets sold should be 0 after deleting pack_sale");
  assert.equal(metrics.remainingTotalPackets, 220, "Remaining packets should be 220");
  assert.equal(metrics.remainingFullBoxes, 22, "Remaining full boxes should be 22");
  assert.equal(metrics.remainingLoosePackets, 0, "Remaining loose packets should be 0");
  assert.equal(metrics.netRealizedProfitOrLoss, 28 * 6e4, "Net profit should roll back to box sales only");
  winstonClone.transactions = winstonClone.transactions.filter((t) => t.id !== "t102");
  metrics = getBrandMetrics(winstonClone);
  assert.equal(metrics.boxesSold, 0, "Boxes sold should be 0 after deleting box_sale");
  assert.equal(metrics.remainingTotalPackets, 500, "Remaining packets should roll back to 500");
  assert.equal(metrics.remainingFullBoxes, 50, "Remaining full boxes should roll back to 50");
  assert.equal(metrics.remainingLoosePackets, 0, "Remaining loose packets should be 0");
  assert.equal(metrics.netRealizedProfitOrLoss, 0, "Net profit should be 0");
  console.log("\u2713 Test 2 passed.");
}
{
  console.log("Test 3: Low Stock Warning Threshold...");
  const brand = {
    id: "test-low-stock",
    name: "\u062A\u0633\u062A \u06A9\u0645\u0628\u0648\u062F \u0645\u0648\u062C\u0648\u062F\u06CC",
    color: "rose",
    packetsPerBox: 10,
    boxBuyPrice: 1e5,
    boxSellPrice: 12e4,
    packetBuyPrice: 1e4,
    packetSellPrice: 13e3,
    transactions: [
      { id: "b1", type: "box_buy", qty: 10, date: "1405/01/01", time: "10:00", unitPrice: 1e5, unitCost: 1e5, note: "" },
      // Sold 6 boxes -> 4 boxes remain (40 packets)
      { id: "s1", type: "box_sale", qty: 6, date: "1405/01/02", time: "11:00", unitPrice: 12e4, unitCost: 1e5, note: "" }
    ]
  };
  const metrics = getBrandMetrics(brand);
  assert.equal(metrics.remainingFullBoxes, 4);
  assert.equal(metrics.isLowStock, true, "4 boxes should trigger low stock alert (< 5)");
  brand.minBoxAlertThreshold = 3;
  const metricsCustom = getBrandMetrics(brand);
  assert.equal(metricsCustom.isLowStock, false, "4 boxes should not trigger alert when threshold is 3");
  console.log("\u2713 Test 3 passed.");
}
{
  console.log("Test 4: Portfolio Metrics Aggregation...");
  const portfolio = getPortfolioMetrics(SAMPLE_BRANDS);
  assert.equal(portfolio.brandCount, SAMPLE_BRANDS.length);
  assert.ok(portfolio.totalPurchaseCost > 0);
  assert.ok(portfolio.totalSalesRevenue > 0);
  assert.ok(portfolio.inventoryValue > 0);
  console.log("\u2713 Test 4 passed.");
}
{
  console.log("Test 5: Backup & Restore Engine...");
  const backupJson = buildBackup(SAMPLE_BRANDS, [], [], 0);
  const restored = parseBackup(backupJson);
  assert.equal(restored.brands.length, SAMPLE_BRANDS.length);
  assert.equal(restored.brands[0].name, SAMPLE_BRANDS[0].name);
  assert.equal(restored.brands[0].transactions.length, SAMPLE_BRANDS[0].transactions.length);
  const legacyBackupJson = JSON.stringify({ brands: SAMPLE_BRANDS });
  const restoredLegacy = parseBackup(legacyBackupJson);
  assert.equal(restoredLegacy.brands.length, SAMPLE_BRANDS.length);
  assert.deepEqual(restoredLegacy.customers, []);
  assert.deepEqual(restoredLegacy.invoices, []);
  assert.equal(restoredLegacy.invoiceSeq, 0);
  console.log("\u2713 Test 5 passed.");
}
{
  console.log("Test 6: Persian Date Utilities & Canonical Sorting...");
  assert.equal(enDigits("\u06F1\u06F4\u06F0\u06F5/\u06F0\u06F8/\u06F1\u06F0"), "1405/08/10");
  assert.equal(formatJalali("1405/08/10"), "\u06F1\u06F4\u06F0\u06F5/\u06F0\u06F8/\u06F1\u06F0");
  assert.equal(normalizeDate("1405-8-5"), "1405/08/05");
  assert.equal(normalizeTime("9:5"), "09:05");
  const d1 = dateTimeKey("1405/08/10", "09:15");
  const d2 = dateTimeKey("1405/08/18", "11:30");
  const d3 = dateTimeKey("1405/08/18", "18:00");
  assert.ok(d1 < d2);
  assert.ok(d2 < d3);
  console.log("\u2713 Test 6 passed.");
}
{
  console.log("Test 7: Overselling Prevention...");
  const winston = SAMPLE_BRANDS.find((b) => b.id === "winston-red");
  const available = availablePackets(winston);
  assert.equal(available, 175);
  const needed18Boxes = salePacketsNeeded("box_sale", 18, winston.packetsPerBox);
  assert.equal(needed18Boxes, 180);
  assert.ok(needed18Boxes > available, "18 boxes requires 180 packets which exceeds 175 available");
  const needed17Boxes = salePacketsNeeded("box_sale", 17, winston.packetsPerBox);
  assert.equal(needed17Boxes, 170);
  assert.ok(needed17Boxes <= available, "17 boxes requires 170 packets which is within 175 available");
  console.log("\u2713 Test 7 passed.");
}
console.log("=====================================================");
console.log("ALL PHASE 1 SPECIFICATIONS AND TESTS VERIFIED (100%)");
console.log("=====================================================");
