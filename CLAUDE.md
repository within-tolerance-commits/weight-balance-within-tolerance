# Project notes: Helicopter Weight & Balance web app

Read this before changing anything. The owner is a helicopter pilot, new to coding. Explain changes in plain English.

## What this is
- A single-page, offline-capable web app (PWA) for weight & balance planning: `index.html` (all HTML, CSS and JS, no libraries, no build step), `sw.js` (service worker), `manifest.webmanifest`, `icons/`.
- Hosted on GitHub Pages from `main`, root folder: https://within-tolerance-commits.github.io/weight-balance-within-tolerance/
- The owner uses it on an Android phone, installed to the home screen, often with no signal.
- Supported types: **Robinson R44** (Raven I, 2400 lb), **R44 II** (2500 lb, from v1.3.0). **R22 Beta II** (from v1.3.0).

## Safety rules (non-negotiable)
1. **Never invent or guess aircraft data.** Every limit, arm, capacity and envelope point must come from the POH/RFM pages the owner supplies, or from the owner directly (label it as such). If something is missing, ask for the page.
2. **The built-in self-check must pass.** `selfCheck()` reproduces the POH sample loading (R44 POH p. 6-6: takeoff 2396.5 lb @ 94.1 in, lateral −0.1 in; zero fuel 2117.5 lb @ 92.7 in) and tests the fuel split. Each new type gets its own self-check against its POH sample calculation.
3. Warnings must stay **conservative and visible**: when unsure, warn. Never silently clamp or hide an out-of-limit condition.
4. Keep the "planning aid only, POH is the authority" notice.

## How to work on it
- Work on a branch named for the version (e.g. `v1.3.0`). Never commit straight to `main`. The owner says "merge" after checking.
- On every release: bump `VERSION` in `sw.js` **and** `#appVersion` in `index.html` to the same number. Without the `sw.js` bump, phones keep the old version.
- Add any new file the app needs to `FILES` in `sw.js`, so it works offline.
- Test in Playwright (Chromium is preinstalled) at phone size (412 px wide): self-check passes, a passing and a failing loading behave correctly, the units toggle works, there are no console errors. Test offline by serving over http, loading once, then `context.setOffline(true)` and reloading.
- **Saved data must survive updates.** Airframes and the last load live in `localStorage` under `wb.v1`. If the data shape changes, migrate old data on load (see the v1.1 → v1.2 fuel migration) and never drop airframes.
- Batch the owner's requests into one version where possible (one check, one update).

## Data model (internal units: lb, inches from datum, US gal)
- `TYPES.<code>`: per-type data: limits, the longitudinal envelope as forward/aft boundary lists `[weight, station]`, the lateral envelope `[station, limit]`, stations, removables (doors, controls), fuel tanks, capacities, burn order and fill model, chart ranges, and a source string. Add a new type as a new entry; airframes reference it by `type`.
- Units toggle is display-only: values are converted for display and input. Conversions: lb→kg 0.45359237, in→mm 25.4, US gal→L 3.785411784.

## R44 data sources
- POH RTR 461, revised 26 Jan 2024. Weight and CG limits: Section 2, p. 2-3/2-4 (FAA approved 21 Feb 2014). Loading arms: Section 6, p. 6-4. Fuel capacity: p. 2-7. Fuel 6 lb/US gal.
- CG envelope (p. 2-4), confirmed by the owner. Longitudinal: forward 92.0 in to 2200 lb, then 93.0 in at 2400 lb; aft 102.5 in to 2000 lb, then 98.0 in at 2400 lb; weight 1550–2400 lb. Lateral: ±3.0 in from 92 to 100 in, narrowing to ±1.5 in at 102.5 in.
- Burn (owner, confirmed 14 Dec 2026, applies to R44 and R44 II): the tanks are interconnected, so main and aux drain together until the aux is empty and main is at 48 L, then main alone (reverse of filling; `fuel.burn = "reverseFill"`). The POH 7-10 order (aux empties first, `fuel.burnOrder`) is also computed as a cross-check: a loading out of limits only under that order gives a caution.
- **Fill model (supplied by the owner, not in the POH):** the main tank fills alone to 48 L. Then main and aux fill together through the interconnect, in proportion to the space left in each, so both reach full together. The app takes one total fuel figure and calculates the split. The owner confirmed 48 L is treated as **usable** fuel, and checked the app's split against their own figures (13 Dec 2026).

## R44 II data sources
- R44 II POH. Weight limits p. 2-3 and CG chart p. 2-4 (FAA approved 21 Feb 2014). Max 2500 lb, min 1600 lb, 300 lb per seat incl. baggage, 50 lb per compartment, solo pilot 150 lb note.
- Longitudinal: forward 92.0 in to 2300 lb, then 93.0 in at 2500 lb; aft 102.5 in to 2100 lb, then 98.0 in at 2500 lb.
- Lateral: same shape as the R44 (±3.0 in to 100 in, ±1.5 in at 102.5 in). Confirmed by the owner 14 Dec 2026.
- Vne (p. 2-1): 130 KIAS at or below 2200 lb TOGW, 120 above; 100 KIAS with doors removed.
- Fuel capacity (p. 2-6): same as the R44.
- Loading arms: every row of the R44 II sample loading (p. 6-6, revised 26 Jan 2024) matches the R44 arms, so the R44 station data is reused. Self-check: zero fuel 2217.5 lb @ 92.9 in, lateral 0.2; takeoff 2496.5 lb @ 94.2 in, lateral −0.3; moment 235,270 in-lb.
- Confirmed by the owner 14 Dec 2026: 48 L main-first fill rule, same burn model as the R44, 10 lb accessory bar limit. Operator sheet: MAUW 1134.0 kg, 136 kg per seat, 23 kg per compartment, 68 kg solo, usable main 112 L / aux 64 L / 176 L total, fuel 0.72 kg/L.
- Owner: burn 60 L/h, reserve 20 min.

## R22 Beta II (`TYPES.R22B2`, from v1.3.0)
- Weight limits p. 2-3: max 1370 lb, min 920 lb, 240 lb per seat incl. baggage, 50 lb per compartment; solo pilot + baggage under 135 lb (with both doors): caution, W&B required, ballast may be needed.
- CG chart p. 2-5 (FAA approved 1 Jul 2005), points confirmed from the owner's clear copy of the chart. Longitudinal: forward 95.5 in to 1275 lb, then 96.5 in at 1370 lb; aft 102.0 in to 1175 lb, then 100.0 in at 1370 lb. Lateral (not symmetric): right 1.0R @95.5 → 2.6R @98.0 → 1.2R @102.0; left 0.8L @95.5 → 2.2L @97.0 → 2.2L @98.0 → 0.5L @102.0.
- Loading arms p. 6-4 (revised 22 Feb 2024): seats 78.0 in (right +10.7, left −9.3), baggage under seats uses the seat arm; main fuel 108.6/−11.0, aux 103.8/+11.2; doors 5.2 lb each @77.5/±21.0; removable controls 2.6 lb @66.3/−12.9; accessory mount bars 53.0/±12.0: the owner's R22s have none, so these stations are `hidden` (not shown, ignored in normal loads, used only by the self-check). Seat arm 79.0 in before S/N 0256 with early-style seats: not modelled (owner: ignore).
- Self-check: POH sample p. 6-6: zero fuel 1209.8 lb @ 96.8 in, lateral 0.2; takeoff 1367.6 lb @ 98.0 in, lateral −0.2; moment 133,988 in-lb.
- Fuel p. 2-8: bladder usable main 16.9 gal (64 L), aux 9.4 (36 L), total 26.3 (100 L); no-bladder 19.2 / 10.5 / 29.7. Because the POH litre figures are rounded, fuel up to 0.15 gal over capacity is an info note ("treated as full"), not a stop.
- Owner: burn 36 L/h. Fill: main alone to 33 L, then shared (same proportional rule as the R44). Burn: reverse of fill, with the aux-first cross-check. Reserve 20 min (owner, confirmed 14 Dec 2026).

## Built-in airframes (`BUILTIN` in index.html)
- Always re-added on load, so they survive the owner's browser clearing its data. Unedited copies are refreshed from `BUILTIN`; an edited copy (`edited: true`) is kept; a deleted one is remembered in `S.deletedBuiltins`.
- VH-CLS (R44 II "Raven II", bladder tanks): 714.0 kg, 2,705 mm, lateral −8 mm (operator sheet, index units mm-kg). The sheet's moments (1,930,460 and −5,782) imply 2,703.7 mm and −8.1 mm: owner: use the published arms (confirmed 14 Dec 2026). W&B date not yet supplied.
- The repo is public: built-in airframe figures are visible to anyone.

## Per-type settings
- Burn rate and reserve are stored per type (`S.settings.byType`), defaulting to `TYPES.<code>.defaults`. v1.2 global settings migrate to the R44.

## Owner preferences
- Fuel burn 60 L/h, reserve 20 min (defaults, editable in Settings).
- PDF via the browser's print / Save as PDF.
- Future: other performance calculations (e.g. hover ceilings) as separate sections.

## Preview site (testing before merge)
- Pages only serves `main`. Test builds go to a separate public repo whose name contains "preview" (e.g. `weight-balance-preview`), with Pages on from its `main`. Push the version branch there as `main`.
- Any address containing "preview" switches the app into preview mode: orange "PREVIEW / TEST VERSION" banner, its own storage key `wb.preview` (the live app keeps `wb.v1`), and the service worker only deletes caches tagged with its own scope. Live and preview share the github.io origin, so this separation matters: never remove it.
