"use client";
import { useMemo, useState, type ReactNode } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell, ReferenceLine, ReferenceDot, Legend } from "recharts";
import { AlertTriangle, OctagonAlert } from "lucide-react";
import { Category, ProductLine } from "../lib/model/categories";
import { ModelInputs, Warning, analyse, scenarios, sensitivity, warnings, DEFAULT_SCENARIOS } from "../lib/model/engine";
import { productBreakdown } from "../lib/model/products";
import { explain, breakEvenSeries, BEPoint } from "../lib/model/explain";
import { workings } from "../lib/model/workings";
import { pkr, pkr2, pct1, signed, num2 } from "../lib/format";

const TABS = ["Overview", "Products", "Break-even", "Cash flow", "Sensitivity", "Scenarios", "Workings"] as const;
type Tab = (typeof TABS)[number];
const C = { accent: "#0f766e", grey: "#a1a1aa", bad: "#c2503d", grid: "#e4e4e7" };
const AXIS = { fontSize: 11, fill: "#6b6b73" };
const k = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1000)}k`);
const DRIVER: Record<string, string> = { price: "Selling price", volume: "Sales volume", variableCost: "Variable cost per unit", fixedCost: "Fixed costs" };

function Card({ title, sub, children }: { title?: string; sub?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5 md:p-6">
      {title && <h2 className="text-sm font-medium">{title}</h2>}
      {sub && <p className="mt-1 text-xs leading-relaxed text-muted">{sub}</p>}
      <div className={title ? "mt-4" : ""}>{children}</div>
    </section>
  );
}
const TipBox = ({ children }: { children: ReactNode }) => <div className="rounded-md border border-line bg-white px-3 py-2 text-xs shadow-md leading-relaxed">{children}</div>;

function BETip({ active, payload, unit }: { active?: boolean; payload?: { payload: BEPoint }[]; unit: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  if (d.isBE) return (
    <TipBox>
      <p className="font-medium text-accent">Break-even point</p>
      <p>Quantity: <b>{num2(d.units)}</b> {unit}s <span className="text-muted">(sell at least {Math.ceil(d.units)})</span></p>
      <p>Revenue: <b>{pkr2(d.revenue)}</b></p>
      <p className="text-muted">Revenue equals total cost, so profit is Rs 0.</p>
    </TipBox>
  );
  return (
    <TipBox>
      <p className="font-medium">{Math.round(d.units)} {unit}s</p>
      <p>Revenue: {pkr(d.revenue)}</p><p>Total cost: {pkr(d.totalCost)}</p>
      <p className="text-muted">Profit: {pkr(d.revenue - d.totalCost)}</p>
    </TipBox>
  );
}

function TorTip({ active, payload }: { active?: boolean; payload?: { payload: TorRow }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <TipBox>
      <p className="font-medium">{r.name}</p>
      <p style={{ color: C.bad }}>{r.badShock}: profit {pkr(r.base + r.bad)} ({signed(r.bad)})</p>
      <p className="text-accent">{r.goodShock}: profit {pkr(r.base + r.good)} ({signed(r.good)})</p>
      <p className="text-muted">Base profit: {pkr(r.base)}</p>
    </TipBox>
  );
}
interface TorRow { name: string; bad: number; good: number; badShock: string; goodShock: string; base: number }

export default function Results({ cat, inputs, lines, onEdit, onReset }: { cat: Category; inputs: ModelInputs; lines: ProductLine[]; onEdit: () => void; onReset: () => void }) {
  const [tab, setTab] = useState<Tab>("Overview");
  const [shock, setShock] = useState(0.2);
  const d = useMemo(() => {
    const s = analyse(inputs), entered = lines.reduce((t, l) => t + l.units, 0);
    const pb = productBreakdown(lines, inputs.variablePctOfPrice ?? 0, inputs.monthlyFixedCosts, entered > 0 ? s.steadyState.units / entered : 1);
    return { s, pb, warn: [...warnings(inputs, s), ...pb.warnings.map((message): Warning => ({ level: "critical", message }))],
      text: explain(inputs, s, cat.unit, lines.length), scen: scenarios(inputs), be: breakEvenSeries(inputs, s), work: workings(inputs, s, lines) };
  }, [inputs, lines, cat.unit]);
  const multi = lines.length > 1, tabs = TABS.filter(t => t !== "Products" || multi);
  const tornado = useMemo(() => sensitivity(inputs, shock), [inputs, shock]);
  const { s, warn, text, scen, be, work, pb } = d;
  const ss = s.steadyState, bu = s.breakEven.breakEvenUnits, unit = cat.unit, p = Math.round(shock * 100);
  const profit = ss.operatingProfit;

  const tor: TorRow[] = tornado.map(t => {
    const dl = t.low - t.base, dh = t.high - t.base, lowIsBad = dl <= dh;
    return { name: DRIVER[t.driver], bad: Math.min(dl, dh), good: Math.max(dl, dh), base: t.base,
      badShock: `${DRIVER[t.driver]} ${lowIsBad ? "−" : "+"}${p}%`, goodShock: `${DRIVER[t.driver]} ${lowIsBad ? "+" : "−"}${p}%` };
  });
  const cash = [{ month: 0, cumulativeCash: -inputs.initialInvestment }, ...s.projection];
  const share = (x: number) => (ss.revenue > 0 ? pct1(x / ss.revenue) : "n/a");
  const secondary: [string, string][] = [
    ["Break-even sales", bu === null ? "None" : pkr(s.breakEven.breakEvenRevenue!)],
    ["Margin of safety", s.marginOfSafety === null ? "n/a" : pct1(s.marginOfSafety)],
    ["Operating margin", ss.revenue > 0 ? pct1(ss.margin) : "n/a"],
    [`ROI over ${inputs.horizonMonths} months`, s.roi === null ? "n/a" : pct1(s.roi)],
    ["Lowest cumulative cash", pkr(s.minCumulativeCash)],
    ["Net present value", s.npv === null ? "Set a rate" : pkr(s.npv)],
  ];
  const kpi = (label: string, value: string, sub?: string) => (
    <div className="rounded-lg border border-line bg-white p-5"><dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>{sub && <p className="mt-1 text-xs text-muted">{sub}</p>}</div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs uppercase tracking-wider text-muted">Analysis</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{cat.name}{multi && <span className="ml-3 align-middle text-xs font-normal text-muted">{lines.length} {cat.item}s</span>}</h1></div>
        <div className="flex gap-3 text-sm"><button onClick={onEdit} className="rounded-md border border-line bg-white px-3 py-1.5 hover:border-ink">Edit assumptions</button>
          <button onClick={onReset} className="px-2 py-1.5 text-muted hover:text-ink">Start over</button></div>
      </div>
      <p className="mt-2 text-xs text-muted">Calculated from the assumptions you entered. These are estimates, not forecasts or guarantees.</p>

      <div role="tablist" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm ${tab === t ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {tab === "Overview" && (<>
          <p className="max-w-3xl text-base leading-relaxed">
            Under your assumptions, this business {profit >= 0 ? "earns" : "loses"} about <b>{pkr(Math.abs(profit))}</b> a month once established
            {bu !== null && <>, with break-even at <b>{Math.ceil(bu)} {unit}s</b> a month against the {Math.round(ss.units)} you expect</>}.
          </p>
          {warn.length > 0 && (
            <ul className="space-y-2">{warn.map(w => (
              <li key={w.message} className={`flex gap-3 rounded-lg border px-4 py-3 text-sm ${w.level === "critical" ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
                {w.level === "critical" ? <OctagonAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}{w.message}</li>
            ))}</ul>
          )}
          <dl className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {kpi("Break-even volume", bu === null ? "None" : `${Math.ceil(bu)} ${unit}s`, bu === null ? undefined : `${num2(bu)} exactly, per month`)}
            {kpi("Operating profit / month", pkr(profit), ss.revenue > 0 ? `${pct1(ss.margin)} of revenue` : undefined)}
            {kpi("Investment payback", s.paybackMonth ? `Month ${s.paybackMonth}` : "Not recovered", s.paybackMonth ? undefined : `within ${inputs.horizonMonths} months`)}
            {kpi("Annual return on investment", s.annualRoi === null ? "n/a" : pct1(s.annualRoi), s.annualRoi === null ? "Enter a start-up investment to see this" : "Established-year profit ÷ investment")}
          </dl>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3 lg:grid-cols-6">
            {secondary.map(([a, b]) => <div key={a} className="bg-white p-4"><dt className="text-xs text-muted">{a}</dt><dd className="mt-1 text-sm font-medium tabular-nums">{b}</dd></div>)}
          </dl>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="What this means"><div className="space-y-3 text-sm leading-relaxed text-muted">{text.map(t => <p key={t}>{t}</p>)}</div></Card>
            <Card title="Where a month's sales go" sub="At your expected volume, once the business is established.">
              {profit >= 0 && ss.revenue > 0 && (
                <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-line">
                  <div style={{ width: `${(ss.variableCosts / ss.revenue) * 100}%`, background: C.grey }} /><div style={{ width: `${(ss.fixedCosts / ss.revenue) * 100}%`, background: "#52525b" }} />
                  <div style={{ width: `${(profit / ss.revenue) * 100}%`, background: C.accent }} /></div>
              )}
              <table className="w-full text-sm"><tbody>
                {([["Revenue", ss.revenue, ""], ["Variable costs", ss.variableCosts, share(ss.variableCosts)], ["Fixed costs", ss.fixedCosts, share(ss.fixedCosts)], ["Operating profit", profit, share(profit)]] as [string, number, string][]).map(([a, v, sh]) => (
                  <tr key={a} className="border-b border-line last:border-0"><td className="py-2 text-muted">{a}</td><td className="py-2 text-right tabular-nums">{pkr(v)}</td><td className="w-20 py-2 text-right tabular-nums text-muted">{sh}</td></tr>))}
              </tbody></table>
            </Card>
          </div>
        </>)}

        {tab === "Products" && (<>
          <Card title={`${cat.item.charAt(0).toUpperCase() + cat.item.slice(1)} mix and contribution`} sub="Contribution is what each unit earns toward fixed costs after its own variable costs. Break-even for the whole business assumes this sales mix stays the same.">
            <div className="overflow-x-auto"><table className="w-full text-sm tabular-nums">
              <thead><tr className="border-b border-line text-right text-xs text-muted">{["Name", "Price", "Variable cost / unit", "Contribution / unit", "Units / month", "Share of units", "Contribution / month", "Share of contribution", "Break-even units at this mix"].map((h, n) => <th key={h} className={`py-2 pl-3 font-normal ${n === 0 ? "text-left" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>{pb.rows.map(r => (<tr key={r.name} className="border-b border-line text-right last:border-0">
                <td className="py-2.5 text-left font-medium">{r.name}</td><td className="py-2.5 pl-3">{pkr(r.price)}</td><td className="py-2.5 pl-3">{pkr(r.unitCost)}</td>
                <td className="py-2.5 pl-3" style={{ color: r.contribution <= 0 ? C.bad : undefined }}>{pkr(r.contribution)} <span className="text-xs text-muted">({pct1(r.contributionRatio)})</span></td>
                <td className="py-2.5 pl-3">{num2(r.units)}</td><td className="py-2.5 pl-3">{pct1(r.unitShare)}</td><td className="py-2.5 pl-3">{pkr(r.monthlyContribution)}</td>
                <td className="py-2.5 pl-3">{pct1(r.contributionShare)}</td><td className="py-2.5 pl-3">{r.breakEvenUnitsAtMix === null ? "n/a" : num2(r.breakEvenUnitsAtMix)}</td></tr>))}</tbody></table></div>
            {pb.best && pb.worst && pb.best !== pb.worst && (
              <p className="mt-4 rounded-md bg-paper p-3 text-xs leading-relaxed text-muted">Break-even depends on what you actually sell. If you sold only <b className="text-ink">{pb.best.name}</b> (the highest contribution per unit), break-even would be{" "}
                <b className="text-ink">{pb.bestOnlyBreakEven === null ? "impossible" : `${num2(pb.bestOnlyBreakEven)} units`}</b>; if you sold only <b className="text-ink">{pb.worst.name}</b> (the lowest), it would be{" "}
                <b className="text-ink">{pb.worstOnlyBreakEven === null ? "impossible" : `${num2(pb.worstOnlyBreakEven)} units`}</b>. The Overview figure uses the mix in this table.</p>)}
          </Card>
          <Card title="Monthly contribution by product" sub={`Added together these cover fixed costs of ${pkr(inputs.monthlyFixedCosts)} a month; what is left is operating profit.`}>
            <ResponsiveContainer width="100%" height={Math.max(160, pb.rows.length * 44 + 40)}>
              <BarChart data={pb.rows} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 6 }}><CartesianGrid stroke={C.grid} horizontal={false} />
                <XAxis type="number" tick={AXIS} tickFormatter={k} tickLine={false} axisLine={{ stroke: C.grid }} /><YAxis type="category" dataKey="name" tick={AXIS} width={120} tickLine={false} axisLine={false} />
                <Tooltip formatter={v => pkr(Number(v))} cursor={{ fill: "#f4f4f5" }} isAnimationActive={false} /><ReferenceLine x={0} stroke="#18181b" />
                <Bar dataKey="monthlyContribution" name="Contribution / month" isAnimationActive={false}>{pb.rows.map(r => <Cell key={r.name} fill={r.monthlyContribution >= 0 ? C.accent : C.bad} />)}</Bar></BarChart>
            </ResponsiveContainer>
          </Card>
        </>)}

        {tab === "Break-even" && (
          <Card title="Break-even chart" sub="Monthly revenue and total cost at different sales volumes. Hover the dot where the lines cross for the exact break-even quantity and revenue.">
            {bu === null ? <p className="text-sm text-muted">There is no break-even point: your price does not exceed your variable cost per {unit}.</p> : (<>
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={be} margin={{ top: 10, right: 16, left: 4, bottom: 10 }}>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis type="number" dataKey="units" domain={[0, "dataMax"]} allowDecimals={false} tickFormatter={v => String(Math.round(v))} tick={AXIS} tickLine={false} axisLine={{ stroke: C.grid }}
                    label={{ value: `${unit}s sold per month`, position: "insideBottom", offset: -4, fontSize: 11, fill: "#6b6b73" }} />
                  <YAxis tick={AXIS} tickFormatter={k} width={50} tickLine={false} axisLine={false} />
                  <Tooltip content={<BETip unit={unit} />} cursor={{ stroke: "#a1a1aa", strokeDasharray: "3 3" }} isAnimationActive={false} />
                  <Legend verticalAlign="top" height={28} />
                  <Line dataKey="revenue" name="Revenue" stroke={C.accent} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                  <Line dataKey="totalCost" name="Total cost" stroke="#71717a" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                  <ReferenceDot x={bu} y={s.breakEven.breakEvenRevenue!} r={6} fill={C.accent} stroke="#fff" strokeWidth={2} ifOverflow="visible" />
                </LineChart>
              </ResponsiveContainer>
              <p className="mt-3 text-sm">Break-even: <b className="tabular-nums">{num2(bu)}</b> {unit}s a month, which is <b className="tabular-nums">{pkr2(s.breakEven.breakEvenRevenue!)}</b> of revenue.
                <span className="text-muted"> ({num2(inputs.monthlyFixedCosts)} ÷ {num2(s.breakEven.contributionPerUnit)} = {num2(bu)}; × {num2(inputs.price)} price)</span></p>
            </>)}
          </Card>
        )}

        {tab === "Cash flow" && (<>
          <Card title="Cumulative cash" sub="Starts at minus your initial investment. It rises as profit comes in, and dips while money is tied up in stock or unpaid sales. Payback is where the line crosses zero.">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={cash} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}><CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="month" tick={AXIS} tickLine={false} axisLine={{ stroke: C.grid }} /><YAxis tick={AXIS} tickFormatter={k} width={56} tickLine={false} axisLine={false} />
                <Tooltip formatter={v => pkr(Number(v))} labelFormatter={l => `Month ${l}`} /><ReferenceLine y={0} stroke="#18181b" />
                <Line dataKey="cumulativeCash" name="Cumulative cash" stroke={C.accent} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Monthly operating profit" sub="Lower in early months while sales ramp up toward your target volume.">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={s.projection} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}><CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="month" tick={AXIS} tickLine={false} axisLine={{ stroke: C.grid }} /><YAxis tick={AXIS} tickFormatter={k} width={56} tickLine={false} axisLine={false} />
                <Tooltip formatter={v => pkr(Number(v))} labelFormatter={l => `Month ${l}`} /><ReferenceLine y={0} stroke="#18181b" />
                <Bar dataKey="operatingProfit" name="Operating profit" isAnimationActive={false}>{s.projection.map(r => <Cell key={r.month} fill={r.operatingProfit >= 0 ? C.accent : C.bad} />)}</Bar></BarChart>
            </ResponsiveContainer>
          </Card>
        </>)}

        {tab === "Sensitivity" && (<>
          <Card title="What your monthly profit depends on most" sub="Each assumption is changed on its own, with everything else held at your inputs. Longer bars mean your profit is more exposed to that assumption.">
            <div className="mb-3 flex items-center gap-2 text-xs text-muted">Change each assumption by
              {[0.1, 0.2, 0.3].map(x => <button key={x} onClick={() => setShock(x)} className={`rounded-md border px-2.5 py-1 ${shock === x ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}>±{x * 100}%</button>)}</div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={tor} layout="vertical" stackOffset="sign" margin={{ top: 6, right: 16, left: 8, bottom: 6 }}><CartesianGrid stroke={C.grid} horizontal={false} />
                <XAxis type="number" tick={AXIS} tickFormatter={k} tickLine={false} axisLine={{ stroke: C.grid }} /><YAxis type="category" dataKey="name" tick={AXIS} width={140} tickLine={false} axisLine={false} />
                <Tooltip content={<TorTip />} cursor={{ fill: "#f4f4f5" }} isAnimationActive={false} /><ReferenceLine x={0} stroke="#18181b" />
                <Bar dataKey="bad" stackId="a" fill={C.bad} isAnimationActive={false} /><Bar dataKey="good" stackId="a" fill={C.accent} isAnimationActive={false} /></BarChart>
            </ResponsiveContainer>
            <div className="mt-2 flex gap-5 text-xs text-muted"><span><i className="mr-1.5 inline-block h-2 w-2 rounded-sm" style={{ background: C.bad }} />Profit falls</span><span><i className="mr-1.5 inline-block h-2 w-2 rounded-sm" style={{ background: C.accent }} />Profit rises</span></div>
            <p className="mt-4 rounded-md bg-paper p-3 text-xs leading-relaxed text-muted">The two sides of each bar are mirror images because each assumption changes profit in a straight line: 20% less price loses exactly as much as 20% more price gains. They differ when a capacity limit or price elasticity bends that relationship, so check the table below when you use either.</p>
          </Card>
          <Card title="The numbers behind the chart" sub="Monthly operating profit when each assumption moves on its own.">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 font-normal">Assumption</th><th className="py-2 text-right font-normal">−{p}%</th><th className="py-2 text-right font-normal">Your input</th><th className="py-2 text-right font-normal">+{p}%</th></tr></thead>
              <tbody>{tornado.map(t => (<tr key={t.driver} className="border-b border-line last:border-0"><td className="py-2">{DRIVER[t.driver]}</td>
                <td className="py-2 text-right tabular-nums">{pkr(t.low)}</td><td className="py-2 text-right tabular-nums text-muted">{pkr(t.base)}</td><td className="py-2 text-right tabular-nums">{pkr(t.high)}</td></tr>))}</tbody></table></div>
          </Card>
        </>)}

        {tab === "Scenarios" && (<>
          <Card title="Three futures, side by side" sub="Pessimistic, base and optimistic change price, volume and costs together. The base case is exactly your inputs.">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 font-normal"></th>{(["pessimistic", "base", "optimistic"] as const).map(x => <th key={x} className="py-2 text-right font-normal capitalize">{x}</th>)}</tr></thead>
              <tbody>{([
                ["Operating profit / month", (x: typeof s) => pkr(x.steadyState.operatingProfit)],
                ["Operating margin", (x: typeof s) => (x.steadyState.revenue > 0 ? pct1(x.steadyState.margin) : "n/a")],
                ["Annual ROI (established year)", (x: typeof s) => (x.annualRoi === null ? "n/a" : pct1(x.annualRoi))],
                ["Break-even volume", (x: typeof s) => (x.breakEven.breakEvenUnits === null ? "None" : num2(x.breakEven.breakEvenUnits))],
                ["Payback", (x: typeof s) => (x.paybackMonth ? `Month ${x.paybackMonth}` : "Not recovered")],
                ["Cash at end of period", (x: typeof s) => pkr(x.projection[x.projection.length - 1].cumulativeCash)],
              ] as [string, (x: typeof s) => string][]).map(([l, f]) => (<tr key={l} className="border-b border-line last:border-0"><td className="py-2.5 text-muted">{l}</td>
                {(["pessimistic", "base", "optimistic"] as const).map(x => <td key={x} className="py-2.5 text-right tabular-nums">{f(scen[x])}</td>)}</tr>))}</tbody></table></div>
          </Card>
          <Card title="What each scenario assumes" sub="Multipliers applied to your inputs.">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 font-normal"></th>{(["pessimistic", "base", "optimistic"] as const).map(x => <th key={x} className="py-2 text-right font-normal capitalize">{x}</th>)}</tr></thead>
              <tbody>{([["Selling price", "price"], ["Sales volume", "volume"], ["Variable cost per unit", "variableCost"], ["Fixed costs", "fixedCost"]] as const).map(([l, key]) => (
                <tr key={key} className="border-b border-line last:border-0"><td className="py-2.5 text-muted">{l}</td>
                  {(["pessimistic", "base", "optimistic"] as const).map(x => { const m = (DEFAULT_SCENARIOS[x][key] - 1) * 100; return <td key={x} className="py-2.5 text-right tabular-nums">{m === 0 ? "as entered" : `${m > 0 ? "+" : "−"}${Math.abs(Math.round(m))}%`}</td>; })}</tr>))}</tbody></table></div>
          </Card>
        </>)}

        {tab === "Workings" && (<>
          <Card title="Every figure, with the working" sub="Each result below can be reproduced with a calculator from the formula and your inputs. Small differences can only come from rounding in the display.">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 pr-4 font-normal">Figure</th><th className="py-2 pr-4 font-normal">Formula</th><th className="py-2 pr-4 font-normal">Your numbers</th><th className="py-2 text-right font-normal">Result</th></tr></thead>
              <tbody>{work.map(r => (<tr key={r.label} className="border-b border-line align-top last:border-0">
                <td className="py-2.5 pr-4 font-medium">{r.label}</td><td className="py-2.5 pr-4 text-muted">{r.formula}</td>
                <td className="py-2.5 pr-4 font-mono text-xs">{r.working}</td><td className="py-2.5 text-right tabular-nums">{r.result}</td></tr>))}</tbody></table></div>
          </Card>
          <Card title="Monthly table" sub="Payback is the first month where the last column is zero or higher. Change in working capital is subtracted from operating profit to get cash flow.">
            <div className="max-h-96 overflow-auto"><table className="w-full text-xs tabular-nums">
              <thead className="sticky top-0 bg-white"><tr className="border-b border-line text-right text-muted">{["Month", `${unit}s`, "Revenue", "Variable costs", "Fixed costs", "Operating profit", "Δ Working capital", "Cash flow", "Cumulative cash"].map((h, n) => <th key={h} className={`py-2 pl-3 font-normal ${n === 0 ? "text-left" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>{s.projection.map(r => (<tr key={r.month} className="border-b border-line text-right last:border-0"><td className="py-1.5 text-left">{r.month}</td>
                {[num2(r.units), pkr(r.revenue), pkr(r.variableCosts), pkr(r.fixedCosts), pkr(r.operatingProfit), pkr(r.workingCapitalChange), pkr(r.cashFlow), pkr(r.cumulativeCash)].map((v, n) => <td key={n} className="py-1.5 pl-3">{v}</td>)}</tr>))}</tbody></table></div>
          </Card>
        </>)}
      </div>
    </div>
  );
}
