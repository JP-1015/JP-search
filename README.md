# Canada Price Finder (GitHub Pages)

A static web app you can host on **GitHub Pages** to compare prices across major Canadian retailers and surface compatible alternatives. Includes an optional "AI recommendations" toggle that summarizes pros/cons from reviews.

**Retailers included (extensible):** Best Buy, Canadian Tire, Walmart, Costco, Staples, The Source, London Drugs, Amazon, Visions.

> ⚠️ **Live prices require APIs or a proxy.** This repo ships with mock data so it runs on GitHub Pages with no backend. For production, connect providers to official APIs or deploy the included Cloudflare Worker as a simple CORS proxy. Scraping may violate terms of service—prefer official APIs/affiliate endpoints where available.

## Features

- Search by product name + filter by category
- Merges results from multiple retailers
- Highlights **best price** for identical/near-identical models
- Detects **compatible**/store-only variants using model normalization
- **AI recommendations** toggle (rules-based by rating in the demo; plug in an LLM to summarize reviews)
- **Best sales** toggle to sort by largest % discount (needs MSRP)
- Fully static (HTML/CSS/JS) — perfect for GitHub Pages

## Quick start (mock data)

1. Upload everything in this folder to a new GitHub repo.
2. In repo settings → **Pages**, choose `main` branch and root.
3. Visit your Pages URL. Search for e.g. `Samsung 55" TV` or `WH-1000XM5`.

## Connecting real providers

Each store maps to a provider in `providers/`. Start by replacing the `mockProvider` with real fetchers:

- **Official APIs & affiliate programs** (recommended):
  - Amazon Product Advertising API (PA-API)
  - Affiliate catalog feeds (some retailers)
- **Search APIs**: SerpAPI, Rainforest API, Oxylabs, etc.
- **Your own endpoints**: If your company has product/price feeds, integrate those.

For sites that block cross-origin requests, deploy the included **Cloudflare Worker** and call:

```
/worker?url=https://www.bestbuy.ca/api/foo?bar=baz
```

Be sure to update the **allowlist** in `worker/cloudflare-worker.js`.

## Environment config

Because this runs on GitHub Pages, you can't hide secrets. If you need API keys, put them in a Worker/Netlify Edge/Cloudflare Pages Function and call from the browser.

## AI recommendations

The demo uses simple heuristics:
- Recommended if average rating ≥ 4.0
- Show top 2 pros/cons from provider data

To use real reviews + LLM summaries:
- Fetch top reviews snippets for the product
- Call your LLM endpoint (e.g., OpenAI, with your key stored in the Worker) to summarize pros/cons
- Return `rating`, `review_count`, `pros`, `cons` in the provider response

## Categories

Visible chips are: TVs, Computers, Smart Home, Cameras, Video Games, Speakers, Headphones, Sound. You can edit in `app.js`.

## License

MIT — make it your own.


## Live search (Cloudflare Worker + SerpAPI)

This app is static. To get **live prices** from Canadian retailers without exposing keys:

1. **Deploy the Worker** in `worker/cloudflare-worker-live.js` on Cloudflare.
   - Add env var: `SERPAPI_KEY` (from serpapi.com)
2. Replace `WORKER` URL in each provider file under `providers/*.js` with your Worker URL.
3. The app will call `/fetch?store=<id>&q=<query>` and receive normalized items.

Supported stores in this Worker: Best Buy, Canadian Tire, Walmart, Costco, Staples, The Source, London Drugs, Visions.
