export const metadata = { title: "Methodology · MarketLens" };
const rows: [string, string][] = [
  ["Contribution per unit", "price − variable cost per unit. Variable costs include any that scale with price (fees, commissions, bad debt)."],
  ["Several products", "Break-even uses the weighted-average contribution per unit, weighting each product by its share of units sold (your sales mix). Average price = Σ(price × units) ÷ Σ units. The mix is assumed to stay constant."],
  ["Break-even units", "fixed costs ÷ contribution per unit"],
  ["Break-even revenue", "break-even units × price"],
  ["Operating profit", "volume × contribution per unit − fixed costs"],
  ["Margin of safety", "(volume − break-even units) ÷ volume"],
  ["Operating leverage", "(volume × contribution per unit) ÷ operating profit; shown only when profit is positive"],
  ["Monthly volume", "target volume × ramp share. The ramp rises in a straight line from your month-1 share to 100% over the ramp period."],
  ["Working capital", "months of variable cost tied up in stock or unpaid sales. The monthly change in it is a cash outflow."],
  ["Cash flow", "operating profit − change in working capital. Cumulative cash starts at − initial investment."],
  ["Payback", "the first month in which cumulative cash is zero or higher"],
  ["Return on investment", "total operating profit over the projection period ÷ initial investment (profit-based, not cash-based)"],
  ["Net present value", "− investment + Σ monthly cash flow ÷ (1 + monthly rate)^month. Optional."],
  ["Price elasticity", "optional: volume = entered volume × (new price ÷ original price)^elasticity"],
  ["Sensitivity", "one assumption changed at a time by ±10%, ±20% or ±30%, with steady-state monthly operating profit recalculated"],
  ["Scenarios", "multipliers on price, volume, variable cost and fixed cost: pessimistic (0.95, 0.70, 1.10, 1.10) and optimistic (1.05, 1.20, 0.95, 0.95)"],
];
export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-sm leading-relaxed">
      <h1 className="text-2xl font-semibold tracking-tight">Methodology</h1>
      <p className="mt-4 text-muted">MarketLens estimates whether a small-business idea can work financially. It uses standard cost-volume-profit analysis and simple investment appraisal. It does not know your market or forecast demand; every figure comes from the numbers you enter.</p>
      <h2 className="mt-10 font-medium">Formulas</h2>
      <dl className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
        {rows.map(([k, v]) => <div key={k} className="grid gap-1 px-4 py-3 md:grid-cols-[200px_1fr]"><dt className="font-medium">{k}</dt><dd className="text-muted">{v}</dd></div>)}
      </dl>
      <h2 className="mt-10 font-medium">Limitations</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
        <li>Results are only as good as your inputs. Garbage in, garbage out.</li>
        <li>Unless you set a price elasticity, volume does not react to price. Treat price-cut results as optimistic.</li>
        <li>Net present value ignores any recovery of working capital or resale value of equipment at the end of the period.</li>
        <li>Costs are treated as either fixed or proportional to volume. Real costs can step up as a business grows.</li>
        <li>No taxes, loan interest or owner withdrawals are included.</li>
      </ul>
      <p className="mt-8 text-muted">Every result page has a Workings tab that shows each formula with your numbers substituted in.</p>
    </div>
  );
}
