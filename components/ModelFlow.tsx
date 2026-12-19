"use client";
import { useMemo, useState } from "react";
import { Check, ChevronRight, Plus, Trash2 } from "lucide-react";
import { CATEGORIES, Category, DEFAULT_ADVANCED, Advanced, Field, Product, capitalise, isProductField, productFields, toInputs, toProductLines } from "../lib/model/categories";
import CategoryIcon from "./CategoryIcon";
import Results from "./Results";

const STEPS = ["Business type", "Assumptions", "Results"];
const MAX_PRODUCTS = 12;
const kindOf = (f: Field) => f.kind ?? (f.pctOf ? "pct" : f.group === "volume" || f.group === "capacity" ? "count" : "money");
const newProduct = (): Product => ({ id: `p${Date.now()}${Math.random().toString(36).slice(2, 7)}`, name: "", values: {} });

function NumField({ f, value, onChange, unit }: { f: Field; value: string; onChange: (v: string) => void; unit: string }) {
  const kind = kindOf(f);
  return (
    <label className="block text-sm">
      <span>{f.label}</span>
      <div className="mt-1.5 flex items-center rounded-md border border-line bg-white focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
        {kind === "money" && <span className="pl-3 text-xs text-muted">Rs</span>}
        <input inputMode="decimal" placeholder="0" value={value} onChange={e => onChange(e.target.value)} className="w-full bg-transparent px-3 py-2 text-sm tabular-nums outline-none" />
        {kind === "pct" && <span className="pr-3 text-xs text-muted">%</span>}
        {kind === "count" && <span className="pr-3 text-xs text-muted">{unit}s</span>}
      </div>
      {f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}
    </label>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white p-6">
      <h2 className="text-sm font-medium">{title}</h2><p className="mt-1 text-xs text-muted">{sub}</p>
      <div className="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

export default function ModelFlow() {
  const [cat, setCat] = useState<Category | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<Product[]>([newProduct()]);
  const [adv, setAdv] = useState<Advanced>(DEFAULT_ADVANCED);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const inputs = useMemo(() => (cat ? toInputs(cat, vals, adv, products) : null), [cat, vals, adv, products]);
  const lines = useMemo(() => (cat ? toProductLines(cat, products, vals) : []), [cat, products, vals]);
  const ready = !!inputs && lines.length > 0 && lines.every(l => l.price > 0 && l.units > 0);

  const setProduct = (id: string, patch: Partial<Product>) => setProducts(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)));
  const fillExample = () => {
    if (!cat) return;
    setVals(Object.fromEntries(cat.fields.filter(f => !isProductField(f)).map(f => [f.key, String(f.example)])));
    setProducts(ps => ps.map((p, idx) => ({ ...p, values: Object.fromEntries(productFields(cat).map(f => [f.key, String(Math.round(f.example * (idx === 0 ? 1 : f.group === "volume" ? 1.5 : 0.6)))])) })));
  };
  const group = (gs: string[]) => cat!.fields.filter(f => gs.includes(f.group) && !isProductField(f));
  const businessWide = cat ? [...group(["capacity"]), ...group(["variable"])] : [];
  const setBusiness = (k: string, v: string) => setVals(x => ({ ...x, [k]: v }));

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <ol className="mb-10 flex items-center gap-3 text-sm">
        {STEPS.map((t, k) => {
          const n = k + 1, done = step > n, cur = step === n;
          return (
            <li key={t} className="flex items-center gap-3">
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${done ? "bg-accent text-white" : cur ? "bg-ink text-white" : "border border-line text-muted"}`}>{done ? <Check className="h-3.5 w-3.5" /> : n}</span>
              <span className={cur ? "font-medium" : "text-muted"}>{t}</span>{n < 3 && <ChevronRight className="h-4 w-4 text-line" />}
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">What kind of business are you evaluating?</h1>
          <p className="mt-2 text-sm text-muted">You can add as many products or services as you sell on the next page.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => { setCat(c); setVals({}); setProducts([newProduct()]); setAdv({ ...DEFAULT_ADVANCED, ...c.advanced }); setStep(2); }}
                className="rounded-lg border border-line bg-white p-5 text-left hover:border-ink hover:shadow-sm">
                <span className="grid h-9 w-9 place-items-center rounded-md bg-accent-soft text-accent"><CategoryIcon id={c.id} /></span>
                <div className="mt-4 text-sm font-medium">{c.name}</div><p className="mt-1 text-sm leading-relaxed text-muted">{c.blurb}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && cat && (
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="text-2xl font-semibold tracking-tight">{cat.name}</h1>
              <p className="mt-2 text-sm text-muted">All amounts in PKR. These are your estimates; nothing is pre-filled from market data.</p></div>
            <button className="rounded-md border border-line bg-white px-3 py-1.5 text-sm hover:border-ink" onClick={fillExample}>Fill with illustrative example</button>
          </div>

          <div className="mt-8 space-y-6">
            <div>
              <h2 className="text-sm font-medium">{capitalise(cat.item)}s you sell</h2>
              <p className="mt-1 text-xs text-muted">Give each one a name, a price and its own costs. They share the fixed costs and investment further down.</p>
              <div className="mt-4 space-y-4">
                {products.map((p, idx) => (
                  <section key={p.id} className="rounded-lg border border-line bg-white p-6">
                    <div className="flex items-center gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs text-accent">{idx + 1}</span>
                      <input aria-label={`${cat.item} name`} placeholder={`${capitalise(cat.item)} ${idx + 1} name`} value={p.name} onChange={e => setProduct(p.id, { name: e.target.value })}
                        className="w-full rounded-md border border-transparent px-2 py-1 text-sm font-medium hover:border-line focus:border-accent focus:outline-none" />
                      {products.length > 1 && <button aria-label={`Remove ${cat.item} ${idx + 1}`} onClick={() => setProducts(ps => ps.filter(x => x.id !== p.id))} className="text-muted hover:text-red-700"><Trash2 className="h-4 w-4" /></button>}
                    </div>
                    <div className="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">
                      {productFields(cat).map(f => <NumField key={f.key} f={f} unit={cat.unit} value={p.values[f.key] ?? ""} onChange={v => setProduct(p.id, { values: { ...p.values, [f.key]: v } })} />)}
                    </div>
                  </section>
                ))}
              </div>
              {products.length < MAX_PRODUCTS && (
                <button onClick={() => setProducts(ps => [...ps, newProduct()])} className="mt-4 inline-flex items-center gap-2 rounded-md border border-dashed border-line px-4 py-2.5 text-sm text-muted hover:border-ink hover:text-ink">
                  <Plus className="h-4 w-4" />Add another {cat.item}</button>
              )}
            </div>

            {businessWide.length > 0 && (
              <Section title={`Capacity and rates for every ${cat.item}`} sub={`These apply across all your ${cat.item}s.`}>
                {businessWide.map(f => <NumField key={f.key} f={f} unit={cat.unit} value={vals[f.key] ?? ""} onChange={v => setBusiness(f.key, v)} />)}
              </Section>
            )}
            <Section title="Fixed monthly costs" sub="Costs you pay every month whether you sell a lot or a little, shared by all products.">
              {group(["fixed"]).map(f => <NumField key={f.key} f={f} unit={cat.unit} value={vals[f.key] ?? ""} onChange={v => setBusiness(f.key, v)} />)}
            </Section>
            <Section title="Start-up investment" sub="One-off spending before you open. Stock and unpaid sales are handled by working capital (under advanced assumptions).">
              {group(["investment"]).map(f => <NumField key={f.key} f={f} unit={cat.unit} value={vals[f.key] ?? ""} onChange={v => setBusiness(f.key, v)} />)}
            </Section>

            <details className="rounded-lg border border-line bg-white p-6">
              <summary className="cursor-pointer text-sm font-medium">Advanced assumptions <span className="font-normal text-muted">(sensible defaults are already set)</span></summary>
              <div className="mt-5 grid gap-x-6 gap-y-5 text-sm md:grid-cols-2">
                {([["horizon", "Projection length (months)"], ["ramp", "Months to reach full sales"], ["start", "Month-1 sales as % of full"],
                   ["wc", "Working capital: months of variable cost tied up in stock or unpaid sales"], ["elasticity", "Price elasticity, applied to your average price (optional, negative, e.g. -1.5)"], ["discount", "Monthly discount rate % (optional, for net present value)"]] as const).map(([k, l]) => (
                  <label key={k} className="block"><span>{l}</span>
                    <input inputMode="decimal" value={adv[k]} onChange={e => setAdv({ ...adv, [k]: e.target.value })}
                      className="mt-1.5 w-full rounded-md border border-line bg-white px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" /></label>
                ))}
              </div>
            </details>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <button disabled={!ready} onClick={() => { setStep(3); window.scrollTo({ top: 0 }); }} className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-40">Generate analysis</button>
            <button onClick={() => setStep(1)} className="text-sm text-muted hover:text-ink">Back</button>
            {!ready && <span className="text-xs text-muted">Every {cat.item} needs a price and expected monthly sales.</span>}
          </div>
        </div>
      )}

      {step === 3 && cat && inputs && ready && <Results cat={cat} inputs={inputs} lines={lines} onEdit={() => setStep(2)} onReset={() => setStep(1)} />}
    </div>
  );
}
