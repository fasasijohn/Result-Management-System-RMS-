# Session Handoff — School Results Prototype (Ash Graphite)

> Paste this whole file into a new session to continue exactly where we left off.
> Written 2026-12-20. The user is directing design by screenshot; keep replies short, act first, screenshot-verify inline (no need to save capture files unless asked).

## 1. What this project is

- **Product:** School Results Management System — offline Windows desktop app for Nigerian private primary/secondary schools. Teachers enter scores per subject; app computes totals, grades, averages, class positions; prints report cards in the school's format. Full product spec: `C:\Users\richa\CLionProjects\ResultManagementSystem\docs\PreBuild_Documentation_v0.2.md` (v0.1 original also on Desktop\Documents).
- **UI design doc:** `C:\Users\richa\CLionProjects\ResultManagementSystem\design\UI_DESIGN_DOCUMENTATION_v1.0.md` — NOTE: it predates the ash redesign; needs v1.1 bump (user parked this, "still chill"). Its §12 is the prototype specification (screens P0–P13, fixtures, flows) — still accurate for scope/fixtures.
- **This workspace:** Tempo tutorial repo (`tempo-tutorial-1/mango`) repurposed as the clickable prototype. School Results code lives in `src/App.tsx` (all 14 screens, ~2600 lines), `src/data/school-results.ts` (fixtures), `src/styles/globals.css` (~1900 lines, layered CSS), `src/icons.tsx` (local Solar/Phosphor icon set), `public/fonts/*.woff2`.
- **Tempo canvas:** `tempo/designs/canvases/school-results-prototype/index.canvas.tsx` — 14 RouteStoryboards P0–P13 → `/?screen=foundation|overview|setup|entry&subject=math|locked|results|draft&student=001|final&student=005|students|analytics|packages|backup|entryMode&subject=math|help`. User opens these inside the Tempo desktop app (host on port 56238, prebuilt-launch). Do not break these routes or fixture interactions.

## 2. How to run / verify

```
cd C:\Users\richa\tempo\workspaces\tempo-tutorial-1\mango
npm run build          # tsc -b && vite build  (must exit 0)
npm run dev -- --port 5173 --host 127.0.0.1
```
- Dev server expected on **http://127.0.0.1:5173** (restart with above if down; check port first, kill duplicates on 5174).
- `npm run prebuilt:check` must pass before finishing any session (repo rule in `AGENTS.md`; run `prebuilt:generate` first if deps changed — deps have NOT changed since 2026-12-17, check passes).
- Root `npm ci` and `(cd tempo && npm ci)` both completed 2026-12-15 (sidecar marker `.tempo-install-in-progress` gone). Don't reinstall unless `node_modules/.bin/vite.cmd` missing.
- Known non-issue: `tempo/.tempo/status.json` may still say `dependenciesInstalled: false` (stale Tempo state); host serves from prebuilt regardless. If Tempo UI shows installing spinner, user restarts Tempo app once.
- Server restarts in this environment kill background shells/browser tabs often — re-check port 5173 and rerun interrupted builds; files persist.

## 3. Design system — current truth (Ash Graphite)

Supersedes earlier themes (Calm Precision emerald → blue Metallic Chic → Quiet Dark flat zinc). **Do not resurrect blue/gold.**

- **Palette:** Near-black `#0B0D10`, Graphite `#171A1F`, Ash `#23262C`, Smoke `#8A919C`, Silver `#C9CDD3`, Chrome `#E8EAED`. Text: `#F2F4F7 / #C3C9D4 / #8A94A6`. Success green `#4ADE80` muted `#5FA87E`; danger `#F87171`. **No gold/amber in state elements** (missing, draft, lock-reason, counts all de-golded to silver/ash on 2026-12-18). Amber survives ONLY in: grade D/E letters (muted brass/terracotta), stat "warning" icon tint, priority semantics. Grade spectrum (2026-12-20): A `#4ADE80` green, B `#C9CDD3` ash, C `#67C7DE` steel, D `#C9A86A` muted brass, E `#C97B5A` terracotta, F `#F87171` red — bare letters, 12px/800, no boxes.
- **Fonts (self-hosted woff2 in `public/fonts/`, @font-face at top of globals.css):** **Clash Display** 500/600/700 for headings (`.section-heading h1`, panel titles, stat numerals — via `--font-display`), **Satoshi** 400/500/700/900 for everything else. Tabular nums via `font-feature-settings:"tnum"` on numeric classes. Fontshare license (free commercial). Fallbacks Inter → Segoe UI.
- **Background:** near-black with slow aurora drift — 3 radial steel glows + faint dot field on `body`, `ashDrift 46s` background-position animation, disabled under `prefers-reduced-motion`. Shell surfaces transparent/glass over it.
- **Surfaces:** glass graphite panels `linear-gradient(rgba(255,255,255,.045),rgba(255,255,255,.015)), rgba(19,21,25,.88)`, 1px `rgba(255,255,255,.09)` borders, radius 18px, top light-edge inset highlight, soft deep shadows. Borders over shadows; lines in the score grid deliberately **bolder** (row rules `rgba(255,255,255,.16)`).
- **No-chrome element language (user's core demand):** NO dots beside text, NO filled pills, NO circled badges, NO icon tiles, NO dashed boxes. Status = colored words only (Draft = silver text + pen icon; Saved = check + text; Backed up = cloud + text). Grades = bare colored letters. Missing cell = ash dash placeholder, NO underline/box (removed 2026-12-20; focus ring only when active). Absent = the word "Absent" only (slash icon hidden). Counts = bare numbers. Tags = ghost text, dot span hidden.
- **Buttons:** primary = silver chrome gradient (white→grey) with dark text + glow shadow; radius 12px.
- **Slider (pass-mark):** custom machined range — 3px track, 14px silver ball thumb (webkit + moz), tabular value.

## 4. Sidebar rail behavior (important, hard-won)

- Slim floating pill rail (96px column, rail ~82px wide, radius 28px, margin 14px), logo seal top-center, icons only, user avatar bottom.
- **Hover expands** (React `railOpen` state via onMouseEnter/Leave on `<aside>`, App.tsx ~L95/L228): grid column animates 96→252px (`:has(>.sidebar.expanded)`), so content **pushes** — never covered.
- **Clicking a nav item navigates but rail STAYS expanded** (cursor still there); collapses only when cursor leaves. (User changed this twice — final word: stay-open-on-click.)
- Sticky footer (user insisted sticky stays): `.sidebar-foot{position:sticky;bottom:0;background:#0d0f12}` solid so no ghost text bleeds through; avatar 32px circle, flex-locked, margin-auto centered when slim.
- Slim centering traps (already fixed, don't regress): hidden chevron/three-dot icons and label spans must be `display:none` when slim (not just opacity/max-width) or they shove glyphs left; nav-item `gap:0` when slim.
- Sidebar scrollbar fully hidden (`display:none !important` + `scrollbar-width:none`).
- **Punched badge** (`.nav-count`, missing-score count on Score entry): chrome-silver disc, dark number, dark ring (`0 0 0 2px #101216`) so it looks cut into the button. Slim = top-right corner (`top:6px; right:6px`, clear of icon); expanded = center-right (`top:50%; translateY(-50%); right:11px`). Hidden ≤820px by design.

## 5. Icons

- `src/icons.tsx` — local module, Lucide-compatible props (`size`, `className`, `style`, `color`; `strokeWidth` ignored). **Solar Bold first choice** (via Iconify API), Phosphor Bold fallback, Lucide only if both miss (none needed). Fill-based wrappers: Solar = 24 viewBox fill; Phosphor = 256 viewBox fill (`makeStrokeIcon` is misnamed — it renders fill at 256 scale; keep names as-is or rename carefully).
- App.tsx imports icons from `./icons` (not lucide-react). Other template files still import lucide — untouched, fine.
- Notable mappings: Home→`solar:home-angle-bold`, Score entry (`FileSpreadsheet`)→`solar:pen-new-square-bold`, Students (`Users`)→`solar:users-group-two-rounded-bold`, Draft status→`DraftPen`=`solar:pen-bold`, alerts→`solar:danger-triangle-bold` (not circled), checks→plain `solar:check-bold` (all `CheckCircle2` eliminated), `SpinnerBold`=`ph:spinner-bold` (exported; used in backup pill "Backing up…" state, 900ms, `.spin` keyframe `icospin`). `FileCheck2`—dead name aliased to `FileText` (no glyph exists in either set).
- Sizes (CSS overrides attr): nav 20px, stat 24px, context status 18px, buttons 17px.
- If user wants other glyphs: fetch pattern is in `C:\Users\richa\AppData\Local\Temp\opencode\fetch_icons.py` (candidate lists per component, Solar first). Iconify API: `https://api.iconify.design/{prefix}/{name}.svg`. DNS in this environment is flaky — retry 3–4×, PowerShell `Invoke-WebRequest` fallback works.

## 6. Fixtures (src/data/school-results.ts — do not change casually)

Grace Model School, Primary 5, Term 2 2026/27. 12 students shown of 38. Components CA1/20, CA2/20, Exam/60. Bands A≥70 B≥60 C≥50 D≥45 E≥33 F<33. Pass 50%.
Engineered states: Eze (GM/005) Math Exam = Absent; Okafor (GM/007) Math CA2 = missing; Aliyu (GM/011) Science Exam = missing (exactly 2 missing blocking lock); Math totals tie Okoro = Adebayo = 72.4 (position 2 shared, next is 4; also 71 tie at 5th/6th in some views). Subjects: math/english/science/social/civic.
Support code `GRACE-P5-7K4D`, settings `grace-model v3` approved Mrs. Bello 12 Dec 2026, hash `9f2c…a41d`, licence 10 classes to 30 Jun 2027.

## 7. CSS file anatomy (src/styles/globals.css, ~1900 lines)

Layer order (later wins at equal specificity): base (light, mostly overridden) → Advanced emerald (2026-12-17 AM) → Metallic blue (superseded, mostly overridden) → responsive media → Quiet Dark zinc (2026-12-17 PM, other model) → Ash Graphite → Premium Refinement → No-Chrome → Type+Punched Badge → Floating Rail → Rail Push → Legibility → De-gold/border lines → Grade spectrum/missing. **Always append new overrides in a fresh layer just before `@media print {`** instead of editing old layers (except the small targeted fixes already done in-place). Print block must stay last and intact (report card prints white).

## 8. User preferences (learned the hard way — respect these)

- Hates: blue palettes, gold/yellow accents, plain white backgrounds, dot+text status rows, outlined chips/pills, circled badges/icons, dashed boxes, icon tiles, "vibe-coded" generic templates, tiny icons, dull fonts.
- Wants: ash/black/silver metallic, dynamic-but-simple background, premium crafted details, bold icons, bigger icons, centered everything in the rail, smooth push (not overlay) expansion.
- Process: act first, verify with a live screenshot inline, **do not save capture files unless asked** ("making capture to show me is it necessary? if not, you don't need to").
- Browser for screenshots: whatever works fastest (in-app browser preferred; Edge headless is flaky here, Firefox is a Store stub). Dev server port 5173.
- Screenshots in this chat often show the narrow browser pane (<820px CSS → collapsed rail, hidden badge/labels). Tempo canvas is 1440px — judge full-width behavior there or force-show elements via evaluate when verifying.

## 9. MCP/tooling status

- **Muzli** ✅ (references pulled 2026-12-18: Mining Dashboard layers.to, Ledgerix CRM Behance, Closewise by Buildwithfiq). Free plan: 1 design/week — use sparingly; stop and tell user if limit hit.
- **react-bits/shadcn** ⚠️ no registries configured in project; `ui.shadcn.com` timed out. Hand-crafted CSS used instead.
- **design-inspiration** ❌ needs SERPER_API_KEY + missing dembrandt binary. **godly** = template marketplace, low value. **Awwwards** = marketing sites only, no product dashboards. **pocket-design** appeared briefly (icon sets/palette tools) — recheck availability if needed. **fontpool** appeared briefly.

## 10. Open / deferred

1. **UI Design Doc v1.1** — update `UI_DESIGN_DOCUMENTATION_v1.0.md` to record ash theme, Clash/Satoshi, aurora bg, no-chrome language, rail push behavior, Solar/Phosphor icons. User said "still chill, later."
2. **Login screen** — in pre-build §8.1 but has no P-artboard; add if user asks.
3. Icon glyph approval is ongoing by screenshot feedback — swap any single glyph by editing its export in `src/icons.tsx` (fetch pattern in §5).
4. Nothing committed to git yet (all changes uncommitted in mango workspace). Commit only when user asks.

## 11. Immediate next steps when resuming

1. `npm run build` in mango → confirm exit 0.
2. Ensure dev server on 5173 (restart if down).
3. Ask user what's next, or screenshot `?screen=overview` + `?screen=entry` to show current state.
