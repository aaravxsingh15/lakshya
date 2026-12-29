# Lakshya · Goal-based money planner

House, child's education, retirement: Lakshya prices each goal in future rupees, simulates 1,500 market and inflation paths, and shows the monthly SIP each goal needs and your chance of reaching it.

- **Model** (`src/lib/plan.ts`): correlated monthly returns for Indian equity, debt and gold (lognormal), a mean-reverting random inflation path, goal-specific inflation premiums (education runs hotter), a per-goal glide path from equity to debt, and yearly SIP step-ups. On each path the corpus is linear in the SIP (`saved × A + SIP × B`), so the SIP needed at any confidence level is an exact quantile with no re-simulation.
- **Budget split**: essential goals first, then important, then nice-to-have, nearest date first.
- **Retirement**: the corpus must fund inflation-rising expenses for the chosen number of years at a modest real return.

Assumptions are illustrative long-run, pre-tax figures and editable in the app. Educational tool, not investment advice. Everything runs in the browser; nothing is stored or sent.

```bash
npm install
npm run dev
```
