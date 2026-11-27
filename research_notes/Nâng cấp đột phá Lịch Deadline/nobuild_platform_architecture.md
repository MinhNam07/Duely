# No-build web platform features and architecture for "Lịch Deadline" (as of late Nov 2026)

Scope: a vanilla-JS PWA (index.html, styles.css, logic.js, a 3300-line app.js IIFE, sw.js). It must stay no-build, work on iOS Safari, and work when opened via file:// with classic scripts.

Version anchors (verified): Safari 26.0 shipped Sept 2025, 26.2 on Dec 12 2025, then 26.3–26.6 through 2026. Safari 27 is the WWDC26 release and is described as shipped in Sept 2026 by one secondary source. Chrome is about 151, Firefox about 156 (caniuse ranges) — [caniuse customizable select](https://caniuse.com/customizable-select); [Safari 26.2 notes](https://developer.apple.com/documentation/safari-release-notes/safari-26_2-release-notes.md); [WebKit 26.6](https://webkit.org/blog/18178/webkit-features-for-safari-26-6/)

Note on sourcing: claims marked "(not re-verified this session)" come from well-established documentation. They are cited to the canonical page, but I did not fetch that page in this session.

## Module architecture without a build (ES modules, import maps, file://, splitting the controller, libraries, re-render cost)

### Takeaway
Native ES modules and import maps would be the cleanest way to split app.js, but module scripts are fetched with CORS, and a file:// page has a null origin. That breaks the file:// requirement in Chrome and Firefox. The safe no-build path that keeps file:// working is to split app.js into several classic scripts, each an IIFE that registers itself on a shared namespace (the same pattern logic.js already uses with window.DL). Keep ES modules as a future option for when file:// is dropped. A library is optional. A ~3 KB signals core plus keyed/targeted DOM updates fixes the main cost (replaceChildren of whole regions) without a framework.

### Cited Findings
- Chrome rejects module scripts loaded from file:// with "Cross origin requests are only supported for protocol schemes: http, data, chrome, chrome-extension, https". ES modules are always fetched with CORS semantics, and file:// has a null origin — [webnots](https://www.webnots.com/how-to-fix-access-to-script-from-origin-null-blocked-by-cors-error/); [DEV: zero-build 2026](https://dev.to/_7fb6011b57d383122b5a/vanilla-javascript-with-zero-build-tools-in-2026-shipping-es-modules-via--1mg8)
- Mozilla's tracker says "JavaScript module loading requires CORS and file: doesn't support CORS" (open bug 1570629) — [Bugzilla 1570629](https://bugzilla.mozilla.org/show_bug.cgi?id=1570629)
- MDN's guide to modules on the web says modules need to be served over HTTP(S) and that loading them from file:// fails with CORS errors (not re-verified this session) — [MDN: Modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
- Chrome's `--allow-file-access-from-files` flag is a workaround for testing only, because it disables a security protection — [kiwix SO mirror](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/46992592)
- Library sizes, all third-party and conflicting:
  - petite-vue is about 6–7 kB gzipped, and its development has been frozen since January 2022 — [sprae compare](https://sprae.js.org/compare); [markaicode](https://markaicode.com/vs/alpinejs-vs-petite-vue/)
  - Alpine is about 7–20 kB gzipped, depending on the source — [byteiota](https://byteiota.com/lightweight-javascript-frameworks-2026-ditch-react/); [sprae compare](https://sprae.js.org/compare)
  - Lit is about 16 KB minified, not gzipped (2022 figure) — [Smashing](https://smashingmagazine.com/2022/01/web-frameworks-guide-part1)
  - @preact/signals-core is about 3 KB min+gzip per blog posts, and Preact plus signals is about 6 KB — [kubaik](https://kubaik.github.io/signals-the-state-trick-everyone-copied-without/); [kerf](https://brianwestphal.github.io/kerf/migrating/preact/)
- Lit, Preact+htm and petite-vue all publish UMD/IIFE or "global" builds that can load with a classic `<script src>`, and Lit/Preact also ship ESM builds for import maps. Vendor them locally, not from a CDN, so the app keeps working offline and on file:// (not re-verified this session) — [Lit docs: getting started](https://lit.dev/docs/getting-started/); [htm README](https://github.com/developit/htm)
- Custom elements (`customElements.define`) are Baseline across all engines. Safari supports autonomous custom elements but has never supported customized built-ins (`is="..."`), so stick to autonomous elements (not re-verified this session) — [MDN: Using custom elements](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements)
- The TC39 Signals proposal is still Stage 1. No browser ships it natively, so a polyfill or library is needed (not re-verified this session) — [tc39/proposal-signals](https://github.com/tc39/proposal-signals)

### Inferences
- Recommended split, which keeps file:// working: `app.js` becomes about 8–12 classic files loaded in order with `defer`, for example `state.js`, `render-calendar.js`, `render-agenda.js`, `dialogs.js`, `clock-picker.js`, `month-popover.js`, `sheet.js`, `labels.js`, `settings.js` and `boot.js`. Each one is `(function(DL){ DL.ui.agenda = {...} })(window.DL)`. This costs a few extra HTTP requests (negligible over HTTP/2, and free from the SW cache) and needs no tooling. Migration effort: medium, mostly mechanical moves plus making the shared mutable state explicit.
- Replacing replaceChildren with targeted updates: create one keyed renderer per list (Map from id to element). On change, reuse the existing nodes, update only the fields that changed, and move nodes with `insertBefore`. At about 2000 items, rebuilding everything on every keystroke or toggle is the likely cause of poor INP on low-end iPhones. A roughly 40-line keyed reconcile helper, or wrapping state in `@preact/signals-core` `effect()`s that update individual regions, gets most of the benefit. Measure first with the Performance panel or the web-vitals library.
- A framework such as Lit or Preact is not needed for this size of app. If one is used, Preact+htm (global build) is the smallest JSX-like option that still works on file://. Avoid petite-vue because its development is frozen.

### Gaps
- I could not confirm current Safari (macOS/iOS) behaviour for `<script type="module">` from file:// in 2026. Searches returned only Chrome and Firefox results, so test it on a device. If Safari does allow it, ES modules would still break file:// on desktop Chrome and Firefox.
- No authoritative 2026 min+gzip figures. Measure with bundlephobia or by gzipping the vendored file.

## Type safety without a build (JSDoc + checkJs, // @ts-check, Node type stripping)

### Takeaway
Use `// @ts-check` plus JSDoc types in the .js files and a `jsconfig.json`/`tsconfig.json` with `checkJs`, then run `tsc --noEmit` as a lint step. That gives full type checking with zero runtime change. Node's built-in type stripping is now stable and on by default, so test files (and even logic) could be `.ts` with erasable-only syntax. The browser files must stay `.js` because browsers cannot strip types.

### Cited Findings
- Node type stripping was added in v22.6.0. It is enabled by default from v23.6.0 and v22.18.0, and marked stable in v25.2.0 and v24.12.0. It can be disabled with `--no-strip-types` — [Node docs: TypeScript](https://nodejs.org/api/typescript.html)
- Node only supports erasable syntax, so enums and namespaces with runtime code are out. Type-only imports need the `type` keyword. Node ignores tsconfig (no `paths`) and refuses .ts under node_modules. The docs recommend TS 5.8+ with `erasableSyntaxOnly` and `verbatimModuleSyntax` — [Node docs: TypeScript](https://nodejs.org/api/typescript.md)
- The `--experimental-transform-types` flag is reported removed in v26 per nightly v27 docs. I did not confirm this against stable v26 notes — [Node nightly docs](https://nodejs.org/download/nightly/v27.0.0-nightly202610259b5d938fad/docs/api/typescript.md)
- TypeScript can type-check JS through JSDoc (`@param`, `@typedef`, `@type`, `@import`) with `// @ts-check` per file or `checkJs: true` project-wide (not re-verified this session) — [TS Handbook: JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html); [TS: Type Checking JS Files](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html)

### Inferences
- Start with logic.js. It is pure, so it gives high value at low effort. Add `@typedef {{id:string,title:string,due:string,labels:string[],...}} Deadline` and annotate the exports. Add a `globals.d.ts` declaring `interface Window { DL: typeof import('./logic.js') }` so app.js gets types too. Effort: low to medium, incremental, and it never blocks running the app.
- Keep `node --test` and make the type check a separate `npx tsc -p . --noEmit` script, a dev-only dependency that is not a build step.

### Gaps
- None material.

## UI platform features: browser support (iOS Safari focus) and how they map to the app

### Takeaway
Safe to adopt now (Baseline, and iOS Safari ≥ 17/18):
- Popover API
- `@starting-style`
- CSS nesting
- `:has()`
- container queries
- `light-dark()`/`color-scheme` for dark mode
- same-document View Transitions (Safari 18+)
- invoker commands (Safari 26.2+, so feature-detect)
- anchor positioning (Baseline since Firefox 147, Jan 2026; Safari 26)
- `field-sizing` (Safari 26.2)

Progressive enhancement only:
- scroll-driven animations (Safari 26; Firefox status unclear)
- customizable `<select>` (Chrome 135+, Safari 27 per WebKit; no Firefox)
- `interpolate-size`/`calc-size()` (Chrome only; Safari TP)
- `dialog closedby` (no Safari)

Not usable: Temporal (no Safari).

### Cited Findings
- **Safari 26.0 shipped:**
  - Anchor positioning: `position-area`, `anchor()`, `position-try`
  - Scroll-driven animations: `animation-timeline: view()`, `animation-range`
  - `URLPattern`
  - A `toggle` event on `<dialog>`
  — [WebKit: Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- **Anchor positioning** became Baseline Newly available with Firefox 147 (Jan 13 2026) — [web.dev Jan 2026](https://web.dev/blog/web-platform-01-2026). A spec maintainer still calls it "still in beta", so expect edge-case bugs — [refontelearning](https://www.refontelearning.com/blog/css-anchor-positioning-reaches-baseline). Safari 26.6 fixed a `position-area` fallback bug for fixed elements in scrollable bodies — [WebKit 26.6](https://webkit.org/blog/18178/webkit-features-for-safari-26-6/)
- **Safari 26.2** shipped:
  - `field-sizing`
  - `random()`, `sibling-index()`, `sibling-count()`
  - `aria-colindextext`/`aria-rowindextext`
  - anchor positioning refinements
  — [WebKit: Safari 26.2](https://webkit.org/?p=17640)
- **Invoker commands** (`commandfor` + `command`, built-in `show-modal`/`close`/`toggle-popover`, custom `--foo`): Chrome 135, Firefox 144, Safari 26.2, which makes them Baseline 2025 Newly available since Dec 2025 — [InfoQ](https://www.infoq.com/news/2026/01/html-invoker-commands); [MDN Invoker Commands API](https://developer.mozilla.org/docs/Web/API/Invoker_Commands_API). They work only on `<button>`, not `<input type=button>` — [WebKit bug 286764](https://bugs.webkit.org/show_bug.cgi?id=286764). The web-features explorer still showed Safari as blocking, which is probably a stale snapshot — [web-features explorer](https://web-platform-dx.github.io/web-features-explorer/features/invoker-commands/)
- **`<dialog closedby>`** (light dismiss via `any`/`closerequest`/`none`): Chrome/Edge 134 and Firefox 141 support it. Safari does not, through 26.5 and TP, tracked in WebKit bug 284592 — [caniuse](https://caniuse.com/wf-dialog-closedby); [web-features](https://web-platform-dx.github.io/web-features-explorer/features/dialog-closedby); [WebKit bug 284592](https://bugs.webkit.org/show_bug.cgi?id=284592). Light dismiss on mobile can be risky, because an accidental tap or close request discards input — [Stefan Judis](https://www.stefanjudis.com/blog/risky-mobile-close-requests/)
- **Customizable select** (`appearance: base-select`, `::picker(select)`): Chrome/Edge 135+. WebKit says it is coming in Safari 27, and an AWS article (Sept 2026) says Safari 27.0 shipped it. caniuse still listed Safari as unsupported through 26.5/TP. Firefox does not support it (experimental) — [caniuse](https://caniuse.com/customizable-select); [WebKit: golden rule of customizable select](https://webkit.org/blog/18117/the-golden-rule-of-customizable-select/); [AWS Builder](https://builder.aws.com/content/3Jgb2BOBDM0TjxmaPqjsN32Nxry/customizable-select-the-lessselectgreater-dropdown-finally-catches-up-with-css); [Chrome blog](https://developer.chrome.com/blog/a-customizable-select). WebKit's "golden rule" is that options must still make sense in the native fallback picker — [WebKit](https://webkit.org/blog/18117/the-golden-rule-of-customizable-select/)
- **View Transitions:**
  - Same-document support: Chrome 111, Firefox 144, Safari 18 (Baseline Newly available with Firefox 144) — [Chrome: VT in 2025](https://developer.chrome.com/blog/view-transitions-in-2025)
  - `startViewTransition({update, types})` lands in Safari 18 or 18.2; sources conflict — [Chrome I/O 2024](https://developer.chrome.com/blog/view-transitions-update-io24); [Chrome same-document docs](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
  - `view-transition-name: match-element` arrives in Safari 18.4 — [Chrome: VT in 2025](https://developer.chrome.com/blog/view-transitions-in-2025)
  - Cross-document transitions arrive in Safari 18.2 — [Chrome same-document docs](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- **`interpolate-size` / `calc-size()`:** unsupported in iOS Safari through 26.5/26.6, and added in Safari Technology Preview 254 — [caniuse interpolate-size](https://caniuse.com/wf-interpolate-size); [caniuse calc-size](https://caniuse.com/mdn-css_types_calc-size); [STP 254](https://developer.apple.com/documentation/safari-technology-preview-release-notes/stp-release-254.md); [Chrome: animate to height auto](https://developer.chrome.com/docs/css-ui/animate-to-height-auto)
- **Temporal:**
  - Reached TC39 Stage 4 in March 2026 (ES2026)
  - Ships in Chrome 144+, Firefox 139+ and Node 26+
  - iOS Safari does not support it, through 26.5 — [InfoQ: Chrome Temporal](https://www.infoq.com/news/2026/02/chrome-temporal-date-api); [caniuse Temporal](https://caniuse.com/temporal); [flaviocopes](https://flaviocopes.com/temporal-api.md)
- **Already Baseline, long-standing** (not re-verified this session):
  - Popover API: Safari 17
  - `@starting-style`: Safari 17.5, Baseline 2024
  - `light-dark()`: Safari 17.5, Baseline 2024
  - CSS nesting: Safari 17.2 relaxed syntax
  - `:has()`: Safari 15.4
  - size container queries: Safari 16
  - `content-visibility`: Safari 18, Baseline 2024
  — [MDN light-dark()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark); [MDN @starting-style](https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style); [MDN Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API); [web.dev Baseline](https://web.dev/baseline)
- **`<input type=time>`** on iOS uses the native wheel picker. Its 12h/24h display follows the user's locale or region settings, and the page cannot force it (not re-verified this session) — [MDN input type=time](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/time)

### Inferences
- **Dark mode** (low to medium effort, high delight):
  - Since the tokens already live in CSS, set `:root{color-scheme: light dark}` and redefine each color token as `light-dark(#lightval, #darkval)`.
  - Add a manual toggle with `:root[data-theme=dark]{color-scheme:dark}`.
  - Update `<meta name="theme-color">` with a `media` attribute, one per scheme.
  - No JS is needed except the toggle.
- **Month popover:** replace the custom positioning JS with `popover` plus anchor positioning (`position-anchor`, `position-area: bottom span-right`, `position-try-fallbacks: flip-block`). Keep the JS fallback behind `CSS.supports('anchor-name: --a')` for iOS 18–25 users. Open it with `<button commandfor=monthPop command=toggle-popover>`. Popover gives top layer, light dismiss and Esc for free, even on Safari 17+.
- **Dialogs:**
  - Switch open/close buttons to `commandfor` + `command="show-modal"`/`"close"`, with a tiny polyfill or the existing JS for pre-26.2 Safari.
  - Implement backdrop-click close manually: a click target `=== dialog`, or a click-outside-rect check. `closedby` won't work on Safari.
  - Add enter/exit animation with `@starting-style` + `transition: display allow-discrete, overlay allow-discrete`.
- **Bottom sheet:** a `<dialog>` with `@starting-style` slide-up. Drag-to-dismiss still needs JS pointer handling.
- **View Transitions:** wrap month/week navigation and the agenda add/remove in `document.startViewTransition(() => render())` behind a feature check. Honour `prefers-reduced-motion`. It pairs naturally with targeted DOM updates.
- **Clock picker:** keep the custom 24h picker where the product wants a forced 24h UI. On iOS, `<input type=time>` gives a familiar native wheel at zero maintenance but cannot be forced to 24h. A pragmatic option is native on touch, custom on desktop, or offering native as a setting.
- **Selects / labels:** style `<select>` with `appearance: base-select` as an enhancement only. It will look native on older Safari and on Firefox.
- **Auto-growing textareas:** use `field-sizing: content` for the note/description textareas (Safari 26.2+), falling back to a fixed height.
- **Expanding cards:** `interpolate-size: allow-keywords` for height:auto animations is Chrome-only, so use `grid-template-rows: 0fr→1fr` instead.
- **Date math:** keep the plain Date/ISO-string logic in logic.js, or vendor a Temporal polyfill only if the date math is a real pain point. The polyfill is large (tens of kB, not verified here). Revisit once Safari ships Temporal.

### Gaps
- I could not fetch the WebKit Safari 26.4/26.5 feature posts (HTTP 502). They might include closedby, Temporal or invoker-related items; secondary coverage names only Grid Lanes, WebTransport and the Keyboard Lock API for 26.4 — [9to5mac](https://9to5mac.com/2026/03/24/apple-details-safari-26-4-with-44-new-features-191-bug-fixes-more/)
- No official WebKit confirmation that Safari 27 shipped customizable select, nor of the Safari 27 status of closedby or Temporal. The WWDC26 session exists but was not read — [WWDC26 204](https://developer.apple.com/videos/play/wwdc2026/204/)
- Firefox support for scroll-driven animations was not verified.

## Service worker update strategy without a build

### Takeaway
Manual version bumps can be replaced without a build. One option is `updateViaCache: 'none'` with a version derived at runtime. Another is a stale-while-revalidate cache for assets, a network-first navigation, and a "new version available, reload" prompt that triggers on the `waiting` worker. Workbox can load via `importScripts` from a CDN or from a vendored copy, but for 4–5 files hand-written logic is simpler.

### Cited Findings
- Safari 26.6 now automatically unregisters service worker registrations whose main or imported scripts are missing. This matters if `importScripts` points at a CDN that becomes unreachable at install time — [WebKit 26.6](https://webkit.org/blog/18178/webkit-features-for-safari-26-6/)
- Safari 26.0 fixed navigation preload redirect flags, and Web Inspector can auto-pause new service workers for debugging — [WebKit 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- Lifecycle points (not re-verified this session):
  - The browser byte-compares sw.js on each navigation, checking at least every 24h, so any byte change in sw.js triggers an update.
  - `registration.update()`, the `waiting` state, `skipWaiting()`/`clients.claim()` and the `controllerchange` event are the standard update-prompt hooks.
  - Navigation preload (`registration.navigationPreload.enable()`) speeds up network-first navigations.
  — [web.dev: SW lifecycle](https://web.dev/articles/service-worker-lifecycle); [MDN NavigationPreloadManager](https://developer.mozilla.org/en-US/docs/Web/API/NavigationPreloadManager)
- Workbox recipes (`workbox-sw` via `importScripts`, `StaleWhileRevalidate`, `NetworkFirst`) exist, but `workbox-sw` from a CDN is the legacy path, and precache manifests need a build tool (not re-verified this session) — [Chrome: Workbox modules](https://developer.chrome.com/docs/workbox/modules/workbox-sw)
- Service workers don't run on file:// at all, because registration requires a secure context over http(s)/localhost (not re-verified this session) — [MDN: Using Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)

### Inferences
- **Hash-free auto-versioning:** keep a `const VERSION = '2026-11-27.1'` in sw.js and have a tiny pre-commit `node` script (or `git` hook) write it from `git rev-parse --short HEAD` or a hash of the asset files. This is a dev convenience rather than a build, because the served files are still the source files. Purely at runtime, the SW can fetch each asset with `cache: 'no-cache'`, hash it with `crypto.subtle.digest`, and compare against the cached hash in `install`. This is more complex and usually unnecessary if the strategy is network-first or SWR.
- **Recommended:**
  - Navigations: network-first with navigation preload and a 3s timeout falling back to cache.
  - Static assets: stale-while-revalidate.
  - When a new worker is `waiting`, show a toast "Có phiên bản mới — Tải lại" that posts `SKIP_WAITING`, then reload on `controllerchange`.
  - Effort: low.
- Avoid CDN-loaded Workbox. It adds a third-party dependency to the offline path for no gain at this size, and Safari 26.6 may unregister the worker if the import fails.

### Gaps
- I did not research whether iOS home-screen PWAs in 2026 still evict SW caches after inactivity, which affects how aggressive the update strategy should be.

## Testing (Playwright, Vitest browser mode, node:test + happy-dom/linkedom, visual regression, axe)

### Takeaway
Keep `node:test` for logic.js. Add Playwright for real-browser end-to-end and visual tests, run with WebKit to cover Safari, plus `@axe-core/playwright` for accessibility. Use happy-dom or linkedom with node:test only for small DOM-helper unit tests. Vitest browser mode is an alternative but adds more tooling to a no-build project.

### Cited Findings
- I found no fresh 2026 sources in this session. Established documentation (not re-verified this session) covers:
  - Playwright bundles Chromium, Firefox and WebKit engines, and its WebKit build approximates Safari, though it is not identical to iOS Safari.
  - `expect(page).toHaveScreenshot()` gives built-in visual regression.
  - `@axe-core/playwright` runs axe-core checks in a page.
  - Playwright can load `file://` URLs directly or serve via `webServer`.
  — [Playwright: Browsers](https://playwright.dev/docs/browsers); [Playwright: Visual comparisons](https://playwright.dev/docs/test-snapshots); [Playwright: Accessibility testing](https://playwright.dev/docs/accessibility-testing)
- Vitest Browser Mode runs tests in real browsers through a Playwright or WebdriverIO provider (not re-verified this session) — [Vitest Browser Mode](https://vitest.dev/guide/browser/)

### Inferences
- The app's DOM is generated by a 3300-line IIFE that touches globals. It is cheaper to test it end to end in Playwright, with dev-only deps and `npx playwright test`, than to shim it into happy-dom.
- Suggested suite:
  - Add/edit/delete deadline flows
  - Month navigation
  - Dialogs open/close with Esc
  - Dark-mode screenshot pair
  - Mobile viewport (iPhone device descriptor, WebKit) bottom-sheet screenshot
  - An axe scan per main view
  - Seed localStorage via `page.addInitScript`
  - Run once with ~2000 seeded items as a performance smoke test

### Gaps
- No 2026-specific comparison data (speed or flakiness) between happy-dom, linkedom and Vitest browser mode was gathered.

## Performance and accessibility (INP, content-visibility, virtualization, reduced motion, ARIA grid)

### Takeaway
With about 2000 items, the main wins are to stop full-region re-renders (targeted updates) and add `content-visibility: auto` with `contain-intrinsic-size` on agenda day groups. Virtualize only if the agenda shows all items at once. The month calendar should follow the APG grid pattern with roving tabindex, and Safari 26.2's `aria-rowindextext`/`aria-colindextext` add readable announcements.

### Cited Findings
- Safari 26.2 added `aria-colindextext` and `aria-rowindextext`, human-readable alternatives to `aria-colindex`/`aria-rowindex` — [WebKit 26.2](https://webkit.org/?p=17640)
- Established guidance (not re-verified this session):
  - INP (Interaction to Next Paint) replaced FID as a Core Web Vital in March 2024. "Good" is ≤200 ms. Long tasks after input are the usual cause, and you can yield with `scheduler.yield()` or `setTimeout`. `scheduler.yield` is not in Safari, so feature-detect it.
  - `content-visibility: auto` skips rendering of off-screen subtrees.
  - The ARIA APG "Date Picker Dialog" and "Grid" patterns define roving tabindex, arrow/Home/End/PageUp/PageDown keys, and `aria-selected`/`aria-current="date"` for calendars.
  — [web.dev INP](https://web.dev/articles/inp); [web.dev content-visibility](https://web.dev/articles/content-visibility); [APG Grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/); [APG Date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)

### Inferences
- **Calendar grid:**
  - Use `role="grid"` with `role="row"`/`role="gridcell"`, one focusable cell (tabindex=0) at a time, and arrow-key navigation.
  - Give each cell an accessible name like "Thứ Năm, 27 tháng 11, 3 deadline".
  - Set `aria-current="date"` on today.
  - Announce changes (deadline added or deleted) through a single polite `aria-live` region instead of re-rendering focusable content. Full re-renders currently destroy focus, which targeted updates also fix.
- **Reduced motion:** wrap View Transitions, sheet slides and `@starting-style` transitions in `@media (prefers-reduced-motion: no-preference)`, and skip `startViewTransition` when `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- **Long lists:** `content-visibility:auto` on each day section of the agenda is a one-line CSS win. True virtualization adds complexity and hurts find-in-page and screen readers. Consider it only if profiling shows the DOM size itself (not render work) is the bottleneck.

### Gaps
- No device benchmark of replaceChildren with 2000 nodes on iOS Safari was found. The cost claim is an inference, so measure it in the app.
