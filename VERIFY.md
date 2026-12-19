# How to verify every figure in MarketLens

There are four layers. Use whichever you trust most; they should all agree.

1. **Workings tab** (in the app): every result shows its formula and your numbers substituted in. Reproduce any line with a calculator.
2. **Hand calculation** on the worked example below.
3. **Spreadsheet**: rebuild the model in Excel or Google Sheets (recipe below) and compare with the app using the same inputs.
4. **Automated tests**: `npm test` runs the full test suite, including hand-calculated cases.

## A. Worked example (no ramp-up, no working capital)

Enter these in the app: **Retail / trading**; price 500; units sold 800; purchase cost per unit 300; packaging & delivery 0; rent 100000; all other fixed costs 0; shop set-up 240000; deposits 0.
Advanced: projection length 12; months to reach full sales 1; month-1 sales 100; working capital 0; monthly discount rate 1.

| Figure | Formula | Working | Result |
|---|---|---|---|
| Contribution per unit | price − variable cost | 500 − 300 | Rs 200 |
| Contribution ratio | contribution ÷ price | 200 ÷ 500 | 40.0% |
| Break-even units | fixed ÷ contribution | 100,000 ÷ 200 | 500 |
| Break-even revenue | break-even units × price | 500 × 500 | Rs 250,000 |
| Revenue | price × volume | 500 × 800 | Rs 400,000 |
| Variable costs | variable cost × volume | 300 × 800 | Rs 240,000 |
| Operating profit | revenue − variable − fixed | 400,000 − 240,000 − 100,000 | Rs 60,000 |
| Operating margin | profit ÷ revenue | 60,000 ÷ 400,000 | 15.0% |
| Margin of safety | (volume − break-even) ÷ volume | (800 − 500) ÷ 800 | 37.5% |
| Operating leverage | (volume × contribution) ÷ profit | (800 × 200) ÷ 60,000 | 2.67× |
| Payback | first month cumulative cash ≥ 0 | −240,000 + 60,000 × 4 = 0 | Month 4 |
| Annual ROI | 12 × monthly profit ÷ investment | 12 × 60,000 ÷ 240,000 | 300.0% |
| ROI over the period (12 months) | total profit ÷ investment | 720,000 ÷ 240,000 | 300.0% |
| NPV (1% a month) | −240,000 + 60,000 × 11.2551 | annuity factor = (1 − 1.01^−12) ÷ 0.01 | Rs 435,305 |

**Sensitivity (±20%, monthly operating profit; base Rs 60,000).** Check on the Sensitivity tab:
| Assumption | −20% | +20% | How |
|---|---|---|---|
| Selling price | −20,000 | 140,000 | price 400 or 600: 800 × (P − 300) − 100,000 |
| Sales volume | 28,000 | 92,000 | 640 or 960 units × 200 − 100,000 |
| Variable cost | 108,000 | 12,000 | cost 240 or 360: 800 × (500 − c) − 100,000 |
| Fixed costs | 80,000 | 40,000 | 80,000 or 120,000 fixed: 160,000 − F |

**Scenarios** (Scenarios tab, operating profit per month): pessimistic = price 475, volume 560, variable cost 330, fixed 110,000 → 560 × 145 − 110,000 = **−Rs 28,800**. Optimistic = price 525, volume 960, variable cost 285, fixed 95,000 → 960 × 240 − 95,000 = **Rs 135,400**.

## B. With ramp-up and working capital

Same inputs, but Advanced: months to reach full sales 3; month-1 sales 50; working capital 1; discount rate blank.
- Share of full volume: month 1 = 50%, month 2 = 50% + 50% × (1 ÷ 2) = 75%, month 3 onward = 100%.
- Units: 400, 600, 800, 800, …
- Operating profit = units × 200 − 100,000: −20,000, 20,000, 60,000, …
- Working capital held = 1 month of variable cost = 300 × units: 120,000, 180,000, 240,000, 240,000 … The *change* each month is a cash outflow: 120,000, 60,000, 60,000, 0, …
- Cash flow = profit − change: −140,000, −40,000, 0, 60,000, …
- Cumulative cash from −240,000: −380,000, −420,000, −420,000, −360,000 … and reaches 0 in **month 10** (−420,000 + 7 × 60,000).
- ROI over the 12 months = total profit 600,000 ÷ 240,000 = **250%** (the annual ROI is still 300%, because it uses the established month). (Profit-based, so it does not "see" the working capital.)

## C. Spreadsheet recipe

Put inputs in B1:B8: price, variable cost per unit, fixed costs, volume, investment, ramp months, month-1 share (e.g. 0.5), working-capital months.
- Contribution `=B1-B2`; ratio `=contribution/B1`; break-even units `=B3/contribution`; break-even revenue `=B3/contribution*B1`
- Profit `=B4*contribution-B3`; margin `=profit/(B1*B4)`; margin of safety `=(B4-BEunits)/B4`; leverage `=(B4*contribution)/profit`
- Monthly table, rows for months 1…N in column A:
  - share: `=IF(OR($B$6<=1,A2>=$B$6),1,$B$7+(1-$B$7)*(A2-1)/($B$6-1))`
  - units `=$B$4*share`; profit `=units*contribution-$B$3`; working capital held `=$B$8*$B$2*units`
  - change in working capital: first row = held; later rows `=held-previous held`
  - cash flow `=profit-change`; cumulative: first row `=-$B$5+cashflow`, later rows `=previous+cashflow`
- Payback: first month where cumulative ≥ 0. NPV: `=-B5+NPV(rate, cashflow range)` (Excel's NPV discounts the first cash flow by one period, matching the app).
- Costs that scale with price (e.g. commission 5%): variable cost per unit = fixed part + 5% × price. The app does this too.

## D. Conventions to know when reading the ratios

- **Annual ROI** = 12 × the established monthly operating profit ÷ initial investment. It is before tax, loan interest and owner pay, and it ignores the ramp-up months.
- **ROI over the period** = total *operating profit* over the projection ÷ initial investment. It ignores timing and working capital. Use payback and NPV for timing.
- **NPV** treats each month's cash flow as arriving at month-end, and ignores any recovery of working capital or equipment resale value at the end. It is therefore slightly conservative.
- **Margin of safety, operating leverage and margin** describe the established, steady-state month (after the ramp-up), at your expected volume (after any capacity cap).
- **Break-even** uses the full variable cost per unit, including price-linked costs, so it already accounts for fees and commissions.
- **Sensitivity** bars are mirror images for straight-line effects. They differ when a capacity cap or price elasticity applies.
- **Rounding**: the app shows rounded figures. Reproduce results from the unrounded values (for example 150,000 ÷ 340 × 1,200) and expect differences only in the last decimal.

## E. Several products

With more than one product, the app blends them into averages weighted by units sold (the sales mix), then applies the same formulas as above.

Enter these in **Retail / trading** (two products), rent 100000, all else 0, Advanced as in section A:
- Product A: price 1000, purchase cost 600, units 200. Contribution = 400 per unit.
- Product B: price 500, purchase cost 400, units 600. Contribution = 100 per unit.

| Figure | Working | Result |
|---|---|---|
| Total volume | 200 + 600 | 800 |
| Average price | (1000×200 + 500×600) ÷ 800 | Rs 625 |
| Average variable cost | (600×200 + 400×600) ÷ 800 | Rs 450 |
| Average contribution | 625 − 450 (also (400×200 + 100×600) ÷ 800) | Rs 175 |
| Break-even units | 100,000 ÷ 175 | 571.43 |
| Break-even revenue | 100,000 ÷ 175 × 625 | Rs 357,142.86 |
| Operating profit | 800 × 175 − 100,000 | Rs 40,000 |
| Margin of safety | (800 − 571.43) ÷ 800 | 28.6% |

On the **Products** tab: A is 25% of units and B is 75%. Break-even at this mix is 142.86 units of A and 428.57 of B (571.43 × 25% and × 75%). If you sold only A, break-even is 100,000 ÷ 400 = 250 units; only B, 100,000 ÷ 100 = 1,000 units. Break-even really does depend on the mix.

Notes: costs that are a percentage of price (commission, fees, bad debt) are entered once for the whole business and applied to every product's price. Price elasticity, if you use it, applies to the average price. Capacity applies to total units across all products.

## F. What has and hasn't been checked

- Checked: engine tests including hand-calculated cases; plus an independent re-implementation of the formulas, written separately in Python, compared against the engine on 400 random cases covering price-linked costs, capacity caps, elasticity, ramp-up, working capital, NPV, sensitivity and scenarios: 36,949 comparisons, 0 mismatches.
- Checked for several products: 400 random multi-product cases (with wastage, commission and capacity limits) compared against a direct product-by-product profit calculation, plus the two-product hand example above.
- Not checked: the example values in the "Fill with illustrative example" buttons are placeholders, not Pakistani market data. Screens have not been tested on every device. The model is only as good as your assumptions.
