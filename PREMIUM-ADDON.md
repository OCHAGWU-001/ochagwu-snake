# OCHAGWU Snake — Premium add-on spec (approved 23 Dec 2026)
- Partner Center: Apps → OCHAGWU Snake (9PLC2J6NTM3C) → Add-ons → Create → **Durable**
- Product ID: `premium` · Price: **$0.99 one-time** (nearest tier to Isaac's $1) (game fee 12% → ~$0.87 net)
- Title: "OCHAGWU Snake Premium" · Description: "Remove ads and unlock all levels and skins. One payment, yours forever."
- Code shipped: `premium.js` (house promo live in code, Buy disabled until helper+add-on live, MG Ads unitId empty = no ad SDK loads), `windows/store-helper/StoreEntitlement.cs` (source, compile on Windows).
- Before ads ever enable: MG Ads acceptance + Isaac-signed agreement, real unitId, privacy policy naming MG Ads + data/opt-out, consent prompt, IARC ads=Yes, listing "contains ads", 14-day pilot measure fill/eCPM/ratings. Never click own ads.
- What's new when shipped: "Premium unlock and house recommendations added."

## MG Ads integration (23 Dec 2026, code only — NOT submitted)
- Isaac agreed MG terms; Snake+Unit registered, 6 ad spaces Enabled, settlement minimum $100 (MG pays separately from Microsoft; Premium paid via Microsoft).
- `premium.js`: MG H5 SDK (`ad.mguwp.net/js/h5adsdk.js`, ShowAd types 3/4/6) lazy-loaded only after consent; banner bottom once/session after 4s; interstitial natural-break only, after 3 breaks, 90s warmup, max 1/5min; rewarded user-chosen, reward only on AdCloseEvent completeStatus=1, then ReportAdRewardFulfillment. Premium/Pro Pass/first-launch/no-consent = no banner/interstitial. No fake reward if SDK/fill unavailable.
- Rewarded benefit: Golden Boost: next game starts with a golden fruit (+50), stored locally, consumed on start.
- Free vs Premium listed separately in-app and in PRIVACY.md. Same pattern for all free apps except Bible and Premium versions (Isaac 23 Dec).
- BEFORE Store submission: verify MG H5 bridge/fill in packaged UWP/MSIX build (MG requires H5→UWP porting; plain browser may lack ShowAd), IARC ads=Yes, listing "contains ads" + free/premium wording, privacy URL live, What's new plain, never click own ads. Unit Premium/ads ship with/after v1.2 live-rates.

## Wiring fix 23 Dec 2026 (ASAP run)
- Helper fixed: productId `premium`, correct add-on Store ID, $0.99;
  full console program `check|buy` -> JSON {premium,status}; purchase
  dialog parented to app window. Compiled on Linux (dotnet 8,
  EnableWindowsTargeting, self-contained win-x64 single-file ~89MB,
  MSIX ~36MB) to builds/StoreEntitlement.exe; csproj+build-helper.sh in
  windows/store-helper/. Runtime buy/restore test still needs Windows +
  add-on live — NOT yet verified on Windows.
- premium.js: Neutralino bridge (os.execCommand StoreEntitlement.exe),
  auto-restore check on load (silent fail), honest no-charge status on
  failure. index.html loads neutralino.js (packaged only).
- build-windows.sh copies premium.js; build-msix.py packages helper exe
  (warns if missing). Snake MSIX 1.4.0.0, Unit MSIX 1.1.1.0 rebuilt with
  new EXEs + helper, contents verified. NOT submitted.
- PRIVACY.md/STORE-LISTING.md corrected: free=reasonable consent-gated
  MG ads, Premium $0.99 removes ads; IARC ads/IAP Yes.
- Remaining blockers: MG ad fill in packaged build unverified (UWP
  bridge question), Windows buy/restore test, add-ons live, Unit v1.2
  live-rates timing, Partner Center submission (parent browser).
