import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { analyse, ModelInputs, unitVariable } from "../lib/model/engine";
import { CATEGORIES } from "../lib/model/categories";
import CategoryIcon from "../components/CategoryIcon";
import Testimonials from "../components/Testimonials";
import { pkr, pct1 } from "../lib/format";

// Illustrative inputs only; computed live by the same engine users get.
const ex: ModelInputs = { price: 500, variableCostPerUnit: 300, monthlyFixedCosts: 100_000, monthlyUnits: 800, initialInvestment: 240_000,
  horizonMonths: 12, rampMonths: 1, startingVolumeShare: 1, workingCapitalMonths: 0 };

function MiniChart() {
  const s = analyse(ex), be = s.breakEven.breakEvenUnits!;
  const top = Math.max(be * 1.6, s.steadyState.units * 1.3);
  const W = 440, H = 210, l = 8, r = 8, t = 14, b = 22, ymax = ex.price * top;
  const x = (q: number) => l + (q / top) * (W - l - r), y = (v: number) => H - b - (v / ymax) * (H - t - b);
  const v = unitVariable(ex);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Break-even chart: revenue and total cost lines crossing at 500 units">
      {[0.25, 0.5, 0.75].map(g => <line key={g} x1={l} x2={W - r} y1={y(ymax * g)} y2={y(ymax * g)} stroke="#e4e4e7" />)}
      <line x1={l} x2={W - r} y1={H - b} y2={H - b} stroke="#d4d4d8" />
      <line x1={x(be)} x2={x(be)} y1={y(be * ex.price)} y2={H - b} stroke="#0f766e" strokeDasharray="3 3" />
      <line x1={x(0)} y1={y(0)} x2={x(top)} y2={y(ex.price * top)} stroke="#0f766e" strokeWidth="2" />
      <line x1={x(0)} y1={y(ex.monthlyFixedCosts)} x2={x(top)} y2={y(ex.monthlyFixedCosts + v * top)} stroke="#71717a" strokeWidth="2" />
      <circle cx={x(be)} cy={y(be * ex.price)} r="5" fill="#0f766e" stroke="#fff" strokeWidth="2" />
      <text x={x(be) + 10} y={y(be * ex.price) + 18} fontSize="11" fill="#18181b">Break-even: {Math.round(be)} units</text>
      <text x={W - r} y={y(ex.price * top) + 14} fontSize="11" fill="#0f766e" textAnchor="end">Revenue</text>
      <text x={W - r} y={y(ex.monthlyFixedCosts + v * top) + 14} fontSize="11" fill="#71717a" textAnchor="end">Total cost</text>
    </svg>
  );
}

export default function Home() {
  const s = analyse(ex);
  const rows: [string, string][] = [
    ["Break-even volume", `${Math.round(s.breakEven.breakEvenUnits!)} units / month`],
    ["Monthly operating profit", pkr(s.steadyState.operatingProfit)],
    ["Margin of safety", pct1(s.marginOfSafety!)],
    ["Investment recovered", `Month ${s.paybackMonth}`],
  ];
  const features = ["Add several products or services, each with its own price and costs", "Break-even volume and revenue, with the working shown", "Monthly cash flow, payback and return on investment", "Sensitivity: which assumption your profit depends on most", "Optimistic, base and pessimistic scenarios side by side", "Plain-language warnings when the numbers don't work"];
  return (
    <div>
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 grid lg:grid-cols-2 gap-14 items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-accent">Business feasibility modelling</p>
          <h1 className="mt-3 text-3xl md:text-[40px] font-semibold tracking-tight leading-[1.15]">Test a business idea before you spend a rupee.</h1>
          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
            Enter your own costs and expected sales. MarketLens turns them into break-even, cash flow and scenario analysis, explains what the numbers mean, and shows its working so you can check every figure.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/model" className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800">Model a business <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/about" className="rounded-md border border-line bg-white px-4 py-2.5 text-sm hover:border-ink">Read the methodology</Link>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-line px-5 py-3 text-xs text-muted"><span>Worked example</span><span>Illustrative inputs</span></div>
          <div className="px-5 pt-4"><MiniChart /></div>
          <dl className="mt-2 grid grid-cols-2 gap-px border-t border-line bg-line">
            {rows.map(([k, v]) => <div key={k} className="bg-white px-5 py-3"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 text-sm font-medium tabular-nums">{v}</dd></div>)}
          </dl>
          <p className="border-t border-line px-5 py-3 text-xs text-muted">Price Rs 500, variable cost Rs 300, fixed costs Rs 100,000 a month, 800 units. Break-even = 100,000 ÷ (500 − 300).</p>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h2 className="text-xl font-semibold tracking-tight">Six business types, each with its own cost structure</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">The inputs change with the business. A café has wastage and delivery-app commission; a wholesaler has bad debt and slow-paying customers; an online store has ad costs and failed deliveries.</p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CATEGORIES.map(c => (
              <Link key={c.id} href="/model" className="group rounded-lg border border-line p-5 hover:border-ink">
                <span className="grid h-9 w-9 place-items-center rounded-md bg-accent-soft text-accent"><CategoryIcon id={c.id} /></span>
                <h3 className="mt-4 text-sm font-medium">{c.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{c.blurb}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14 grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">What you get</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {features.map(f => <li key={f} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{f}</li>)}
          </ul>
        </div>
        <div className="rounded-lg border border-line bg-white p-6 text-sm">
          <h2 className="font-medium">Built to be checked</h2>
          <p className="mt-2 leading-relaxed text-muted">Every result has a Workings tab showing the formula and your numbers substituted in. Projections never claim a business is viable: they show what follows from your assumptions, and where those assumptions break down.</p>
          <Link href="/about" className="mt-4 inline-flex items-center gap-1 text-accent hover:underline">How the numbers are calculated <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </section>
      <Testimonials />
    </div>
  );
}
