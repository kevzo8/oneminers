# API source registry

This is the list of approved data sources for MinerPicks. Use official APIs or documented exports. Do not scrape HTML from a source just because a feed is missing.

Consent from a site owner must be recorded with date, scope and contact, but consent does not create an API key or change a licence. If a source has no official API, ask for an export, contract or API access before integrating it.

## Integrated now

| Source | Endpoint / access | Data | Licence / terms | Status |
| --- | --- | --- | --- | --- |
| BackPoW | `hardwareIndex.json`, `coins-data/{id}.json` | ASIC specs, per-coin hashrate/power, market ranges, network stats, 30-day history | CC BY 4.0; cite BackPoW | Primary source in `convex/backpow.ts` |
| CoinGecko | `https://api.coingecko.com/api/v3/simple/price` | Live coin prices | CoinGecko attribution required | Used by `lib/market.ts` |
| Frankfurter | `https://api.frankfurter.app/latest?from=USD&to=...` | ECB FX rates | ECB open data | Used by `/api/fx` |
| CoinGecko fallback | `/simple/price` for PHP and AED | FX rates not covered by Frankfurter | CoinGecko terms | Used by `/api/fx` |
| mempool.space | `https://mempool.space/api/...` | BTC height, fees, difficulty, network stats | Free API | Used by `/api/network` |
| AsicProfit | First-party sitemap + Product JSON-LD + `/img/c/miners/` + `#buy` offers | Product images, vendor listings, offers, price aggregates | First-party MinerPicks source | Used by `convex/asicprofit.ts` |
| YouTube Data API v3 | `https://www.googleapis.com/youtube/v3/search`, `/videos` | Official and influencer video metadata | YouTube API Terms; embed only | Used by `convex/youtube.ts` with `YOUTUBE_API_KEY` |
| WhatToMine | `https://whattomine.com/asic.json`, `/coins.json` or API v1 with token | ASIC list, coin network stats, profitability | Consent documented by site owner; use official endpoints only | Stored by `convex/externalSources.ts` |
| MiningNow | `MININGNOW_API_URL`, optional `MININGNOW_API_KEY` | Miner prices/profitability | Consent documented by site owner; private API endpoint required | Connector ready; needs API URL/key |
| ASIC Miner Value | `ASICMINERVALUE_API_URL`, optional `ASICMINERVALUE_API_KEY` | Miner specs/rankings/offers | Consent documented by site owner; business API contract required | Connector ready; needs API URL/key |

## Keyless sources approved to add

| Source | Endpoint / access | Data | Licence / terms | Notes |
| --- | --- | --- | --- | --- |
| CoinSpectrum | `https://coin-spectrum.com/api/v1/mining.json` | Per-coin mining profitability, network stats, reference machines | CC BY 4.0 | Rebuilt every six hours; no key on free tier |
| CoinSpectrum | `https://coin-spectrum.com/api/v1/mining-hardware.json` | ASIC/GPU/CPU specs, list prices, source URLs | CC BY 4.0 | Use for cross-checking specs, not overriding primary without review |
| CoinSpectrum | `https://coin-spectrum.com/api/v1/mining-hardware/{slug}.json` | One machine, modes, earnings, breakeven, payback | CC BY 4.0 | Useful for per-model cross-check |
| CoinSpectrum | `https://coin-spectrum.com/api/v1/live.json` | Aggregated USD prices from exchange panel | CC BY 4.0 | Cross-check only |
| CoinPaprika | `https://api.coinpaprika.com/v1/tickers` | Prices, volume, market cap | Free API terms | Cross-check only |
| Blockchair | `https://api.blockchair.com/bitcoin/stats` | Chain stats | Free tier | Cross-check only |
| CoinMetrics community | CoinMetrics community API | BTC network hashrate history | Free community licence | Cross-check only |

## Keyed sources ready when keys are supplied

| Source | Endpoint / access | Data | Licence / terms | Env var |
| --- | --- | --- | --- | --- |
| WhatToMine | `https://whattomine.com/api/v1/asics`, `/coins`, `/algorithms`, `/calculate` | ASIC catalog, release dates, coins, profitability | API token; ToS forbids apps replacing the WhatToMine experience | `WHATTOMINE_API_KEY` |
| Hashrate.no | `https://hashrate.no/api/v2/asicEstimates?apiKey=...`, `/v2/coins`, `/v2/benchmarks` | ASIC/GPU/CPU estimates and benchmarks | API key; commercial use requires commercial plan | `HASHRATE_NO_API_KEY` |
| Hashrate Index / Luxor | `X-Hi-Api-Key` | Dimensions, weight, voltage, release dates, price history | Luxor API terms | `HASHRATE_INDEX_API_KEY` |
| MiningNow | Widgets are public; raw API by request | Miner profitability and prices | Keep widget credit; API access by request | `MININGNOW_API_KEY` |
| ASIC Miner Value | Business use by contract | Miner specs, rankings, marketplace data | Terms explicitly require contract for business use | `ASICMINERVALUE_API_KEY` |
| OneMiners Shopify | `https://oneminers.com/products.json` or official app API | Live OneMiners prices and stock | Ask OneMiners for API access | `ONEMINERS_SHOPIFY_TOKEN` |
| D-Central | `https://d-centr.al/wp-json/dc/v1/miners` | ASIC specs and static exports | CC BY 4.0, attribution required | none |

## Data category map

| Need | Primary | Cross-check / fallback |
| --- | --- | --- |
| Miner specs | Manufacturer datasheet, AsicProfit first-party, BackPoW | CoinSpectrum hardware, D-Central, WhatToMine |
| Hashrate / power / efficiency | Manufacturer, BackPoW | CoinSpectrum, WhatToMine, D-Central |
| Release date | Manufacturer press release, WhatToMine | CoinSpectrum hardware |
| Coin network stats | BackPoW | CoinSpectrum mining, CoinMetrics, Blockchair |
| Live coin prices | CoinGecko | CoinSpectrum live, CoinPaprika |
| FX rates | Frankfurter/ECB | CoinGecko fallback |
| ASIC prices and offers | AsicProfit first-party, seller portal | OneMiners Shopify API |
| Hosting rates | AsicProfit first-party, seller portal | OneMiners direct API |
| Product images | AsicProfit first-party, seller uploads | Licensed manufacturer press kits |
| Videos | YouTube Data API | Admin-added YouTube URLs |
| Company logos | Seller uploads, AsicProfit first-party | Official press kits with permission |

## Rules

- Store keys server-side only. Convex actions use `npx convex env set KEY value`; Next.js route handlers use standard server env vars.
- Never expose a key through `NEXT_PUBLIC_*`.
- Record retrieval time and source URL for every imported data point.
- Cross-check conflicting specs before publishing; do not silently average.
- If a source has no official API or licensed export, leave it out.
