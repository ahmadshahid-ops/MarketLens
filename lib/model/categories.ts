import { ModelInputs } from "./engine";

export type Group = "price" | "volume" | "capacity" | "variable" | "fixed" | "investment";
export interface Field {
  key: string; label: string; hint?: string; example: number; group: Group;
  pctOf?: string;        // percentage field: % of another field's value ("price" = % of selling price)
  kind?: "money" | "pct" | "count"; // how the input is displayed; inferred when omitted
  derivedOnly?: boolean; // used only by the category's derive() function, not summed
}
export interface Category {
  id: string; name: string; item: string; blurb: string; unit: string; fields: Field[];
  advanced?: Partial<Advanced>;
  derive?: (n: (key: string) => number) => number; // extra fixed-rupee variable cost per unit
}

const common = (extra: Field[]): Field[] => extra;
const fixedCosts = (rent = 0, staff = 0, util = 0, mkt = 0, other = 0): Field[] => [
  { key: "rent", group: "fixed", label: "Rent per month", example: rent },
  { key: "staff", group: "fixed", label: "Staff salaries per month", example: staff },
  { key: "util", group: "fixed", label: "Utilities per month", example: util },
  { key: "mkt", group: "fixed", label: "Marketing per month", example: mkt },
  { key: "other", group: "fixed", label: "Other fixed costs per month", example: other },
];

export const CATEGORIES: Category[] = [
  {
    id: "retail", name: "Retail / trading", item: "product", unit: "unit", advanced: { wc: "1" },
    blurb: "Buying finished goods and reselling them, in a shop or online.",
    fields: common([
      { key: "price", group: "price", label: "Selling price per unit", example: 1200 },
      { key: "units", group: "volume", label: "Units sold per month (once established)", example: 300 },
      { key: "purchase", group: "variable", label: "Purchase cost per unit", hint: "What you pay your supplier, including inbound transport.", example: 800 },
      { key: "pack", group: "variable", label: "Packaging & delivery per unit", example: 60 },
      ...fixedCosts(60000, 50000, 15000, 15000, 10000),
      { key: "setup", group: "investment", label: "Shop set-up & fit-out", example: 300000 },
      { key: "deposit", group: "investment", label: "Deposits, licences & equipment", hint: "Stock is handled separately, under working capital.", example: 100000 },
    ]),
  },
  {
    id: "garment", name: "Garment manufacturing", item: "product", unit: "piece", advanced: { wc: "1", ramp: "4" },
    blurb: "Producing clothing in-house or through a small unit, with a capacity limit.",
    fields: common([
      { key: "price", group: "price", label: "Selling price per piece", example: 1800 },
      { key: "units", group: "volume", label: "Pieces sold per month (once established)", example: 600 },
      { key: "cap", group: "capacity", label: "Maximum production capacity per month", example: 1000 },
      { key: "fabric", group: "variable", label: "Fabric per piece", example: 700 },
      { key: "trims", group: "variable", label: "Trims & packaging per piece", example: 80 },
      { key: "labour", group: "variable", label: "Direct labour per piece (piece-rate)", example: 300 },
      { key: "ovar", group: "variable", label: "Other per-piece costs", example: 40 },
      ...fixedCosts(80000, 100000, 40000, 20000, 20000),
      { key: "machines", group: "investment", label: "Machinery & equipment", example: 900000 },
      { key: "setup", group: "investment", label: "Set-up, licences & deposits", example: 200000 },
    ]),
  },
  {
    id: "food", name: "Food business", item: "menu item", unit: "item", advanced: { wc: "0.5", ramp: "3" },
    blurb: "A café, bakery, cloud kitchen or catering business, with ingredient wastage and delivery-app fees.",
    fields: common([
      { key: "price", group: "price", label: "Average selling price per item", example: 600 },
      { key: "units", group: "volume", label: "Items sold per month (once established)", example: 1500 },
      { key: "cap", group: "capacity", label: "Maximum items you can serve per month (optional)", example: 3000 },
      { key: "ingr", group: "variable", label: "Ingredient cost per item", example: 220 },
      { key: "waste", group: "variable", label: "Wastage & spoilage (% of ingredient cost)", pctOf: "ingr", example: 8 },
      { key: "pack", group: "variable", label: "Packaging per item", example: 15 },
      { key: "comm", group: "variable", label: "Delivery-app commission (% of price, blended across all sales)", pctOf: "price", example: 5 },
      ...fixedCosts(120000, 180000, 60000, 25000, 20000),
      { key: "equip", group: "investment", label: "Kitchen equipment", example: 1200000 },
      { key: "fit", group: "investment", label: "Fit-out, deposits & licences", example: 600000 },
    ]),
  },
  {
    id: "service", name: "Service business", item: "service", unit: "hour", advanced: { wc: "0", ramp: "4", start: "40" },
    blurb: "A salon, tutoring, repair or cleaning business, where billable hours are the limit.",
    fields: common([
      { key: "price", group: "price", label: "Price per billable hour", example: 1500 },
      { key: "units", group: "volume", label: "Billable hours sold per month (once established)", example: 240 },
      { key: "cap", group: "capacity", label: "Available hours per month (staff hours you could sell)", example: 320 },
      { key: "cons", group: "variable", label: "Consumables & materials per hour", example: 150 },
      { key: "comm", group: "variable", label: "Practitioner commission (% of price, if paid per job)", pctOf: "price", example: 30 },
      ...fixedCosts(70000, 60000, 20000, 15000, 10000),
      { key: "equip", group: "investment", label: "Equipment & tools", example: 250000 },
      { key: "setup", group: "investment", label: "Set-up, deposits & licences", example: 150000 },
    ]),
  },
  {
    id: "ecommerce", name: "E-commerce store", item: "product", unit: "order", advanced: { wc: "1", ramp: "4", start: "30" },
    blurb: "An online store with ad costs, delivery, payment fees and failed or returned orders.",
    derive: n => { const r = Math.min(0.95, Math.max(0, n("failrate") / 100)); return (n("failcost") * r) / (1 - r); },
    fields: common([
      { key: "price", group: "price", label: "Average order value", example: 3000 },
      { key: "units", group: "volume", label: "Successful (delivered and kept) orders per month", example: 400 },
      { key: "cogs", group: "variable", label: "Product cost per order", example: 1500 },
      { key: "pack", group: "variable", label: "Packaging per order", example: 80 },
      { key: "ship", group: "variable", label: "Courier cost per order", example: 250 },
      { key: "cac", group: "variable", label: "Advertising cost to win one order", hint: "Monthly ad spend ÷ orders it brings in.", example: 400 },
      { key: "fee", group: "variable", label: "Payment & COD handling fees (% of order value)", pctOf: "price", example: 2 },
      { key: "failrate", group: "variable", derivedOnly: true, kind: "pct", label: "Failed / returned / refused orders (% of all orders)", hint: "Assumes returned stock can be resold.", example: 15 },
      { key: "failcost", group: "variable", derivedOnly: true, label: "Cost lost on each failed order (courier both ways, packaging)", example: 300 },
      { key: "staff", group: "fixed", label: "Staff salaries per month", example: 60000 },
      { key: "space", group: "fixed", label: "Workspace / storage rent per month", example: 25000 },
      { key: "tools", group: "fixed", label: "Platform & software subscriptions per month", example: 15000 },
      { key: "brand", group: "fixed", label: "Brand & content marketing per month", example: 20000 },
      { key: "other", group: "fixed", label: "Other fixed costs per month", example: 10000 },
      { key: "web", group: "investment", label: "Website, photography & set-up", example: 100000 },
      { key: "equip", group: "investment", label: "Equipment & other start-up costs", example: 80000 },
    ]),
  },
  {
    id: "wholesale", name: "Wholesale / distribution", item: "product", unit: "unit", advanced: { wc: "2", ramp: "6", start: "30" },
    blurb: "Buying in bulk and selling to retailers on credit, with thin margins and slow-paying customers.",
    fields: common([
      { key: "price", group: "price", label: "Wholesale selling price per unit", example: 1100 },
      { key: "units", group: "volume", label: "Units sold per month (once established)", example: 4500 },
      { key: "purchase", group: "variable", label: "Purchase cost per unit", example: 900 },
      { key: "freightin", group: "variable", label: "Inbound freight per unit", example: 20 },
      { key: "delivery", group: "variable", label: "Delivery to customers per unit", example: 25 },
      { key: "baddebt", group: "variable", label: "Bad debt (% of sales never collected)", pctOf: "price", example: 1 },
      ...fixedCosts(150000, 200000, 30000, 30000, 30000).map(f => (f.key === "rent" ? { ...f, label: "Warehouse rent per month" } : f)),
      { key: "fleet", group: "fixed", label: "Vehicle running costs per month", example: 80000 },
      { key: "setup", group: "investment", label: "Warehouse set-up & racking", example: 500000 },
      { key: "vehicles", group: "investment", label: "Vehicles & equipment", example: 1500000 },
      { key: "lic", group: "investment", label: "Licences & deposits", example: 150000 },
    ]),
  },
];

export interface Advanced { horizon: string; ramp: string; start: string; wc: string; elasticity: string; discount: string }
export const DEFAULT_ADVANCED: Advanced = { horizon: "24", ramp: "3", start: "50", wc: "1", elasticity: "", discount: "" };

const num = (s: string | undefined) => Number((s ?? "").replace(/,/g, "")) || 0;

export interface Product { id: string; name: string; values: Record<string, string> }
/** One product reduced to numbers. unitCost = fixed-rupee variable cost per unit (price-linked costs are added separately). */
export interface ProductLine { name: string; price: number; units: number; unitCost: number }

export const capitalise = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Fields entered separately for each product: price, expected units, and rupee variable costs. */
export const isProductField = (f: Field) => f.group === "price" || f.group === "volume" || (f.group === "variable" && !f.pctOf && !f.derivedOnly);
export const productFields = (cat: Category) => cat.fields.filter(isProductField);

export function toProductLines(cat: Category, products: Product[], vals: Record<string, string>): ProductLine[] {
  const nb = (k: string) => num(vals[k]);
  const rateOnField = cat.fields.filter(f => f.group === "variable" && f.pctOf && f.pctOf !== "price" && !f.derivedOnly);
  const costFields = cat.fields.filter(f => f.group === "variable" && !f.pctOf && !f.derivedOnly);
  const extra = cat.derive ? cat.derive(nb) : 0;
  return products.map((p, idx) => {
    const n = (k: string) => num(p.values[k]);
    let c = costFields.reduce((t, f) => t + n(f.key), 0);
    for (const f of rateOnField) c += (n(f.pctOf!) * nb(f.key)) / 100;
    return { name: p.name.trim() || `${capitalise(cat.item)} ${idx + 1}`, price: n("price"), units: n("units"), unitCost: c + extra };
  });
}

/**
 * Blend all products into one equivalent product for the engine: total units, units-weighted average price and cost.
 * This keeps the sales mix fixed. Calling it without `products` treats `vals` as a single product.
 */
export function toInputs(cat: Category, vals: Record<string, string>, a: Advanced, products?: Product[]): ModelInputs {
  const n = (k: string) => num(vals[k]);
  const total = (g: Group) => cat.fields.filter(f => f.group === g && !f.pctOf && !f.derivedOnly).reduce((t, f) => t + n(f.key), 0);
  const lines = toProductLines(cat, products ?? [{ id: "1", name: "", values: vals }], vals);
  const Q = lines.reduce((t, l) => t + l.units, 0);
  const price = Q > 0 ? lines.reduce((t, l) => t + l.price * l.units, 0) / Q : 0;
  const unitCost = Q > 0 ? lines.reduce((t, l) => t + l.unitCost * l.units, 0) / Q : 0;
  const pctOfPrice = cat.fields.filter(f => f.group === "variable" && f.pctOf === "price").reduce((t, f) => t + n(f.key) / 100, 0);
  const cap = cat.fields.some(f => f.group === "capacity") ? n("cap") : 0;
  const e = num(a.elasticity);
  return {
    price, monthlyUnits: Q, variableCostPerUnit: unitCost, variablePctOfPrice: pctOfPrice || undefined,
    monthlyFixedCosts: total("fixed"), initialInvestment: total("investment"),
    capacityUnits: cap > 0 ? cap : undefined,
    horizonMonths: Math.min(60, Math.max(1, Math.round(num(a.horizon)) || 24)),
    rampMonths: Math.max(1, Math.round(num(a.ramp)) || 1),
    startingVolumeShare: Math.min(1, Math.max(0, num(a.start) / 100)),
    workingCapitalMonths: Math.max(0, num(a.wc)),
    elasticity: e < 0 ? e : undefined,
    monthlyDiscountRate: a.discount ? num(a.discount) / 100 : undefined,
  };
}
