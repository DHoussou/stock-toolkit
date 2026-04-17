# Stock Valuation Toolkit — working build

This version fixes the two problems in the uploaded files:

1. SEC EDGAR is fetched server-side through `/api/edgar`, so browser CORS does not block it.
2. Anthropic/browser model calls were removed, so the tool no longer depends on model access just to run.

## Deploy on Vercel

1. Go to Vercel.
2. Create a new project.
3. Upload this folder.
4. Deploy.
5. Open the site and use the ticker box.

## How to use

- Enter a supported ticker like `AAPL`, `NVDA`, `TSLA`, or `SOFI`.
- Click **Fetch SEC Data**.
- Then manually enter:
  - current stock price
  - beta
  - comp 1 / comp 2 prices, EPS, and book value per share
- The valuation cards update automatically.

## Notes

- If a ticker is not in the built-in map, pass a CIK in the override box.
- This is an educational valuation tool, not investment advice.
