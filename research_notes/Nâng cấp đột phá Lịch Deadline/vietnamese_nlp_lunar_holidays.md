# Vietnamese natural-language quick-add, lunar calendar and VN holidays for a backend-less PWA (as of 27 Nov 2026)

Note on method: besides web sources, several claims were **checked by running code in this session** (Node v25.6.1, ICU-backed Intl; chrono-node 2.10.3 and amlich 0.0.2 from npm). Those are marked "(local test)". They report what was observed, not what the docs say.

## Q1. Chrome Built-in AI (Prompt API / Gemini Nano), Edge (Phi-4-mini / Aion), Apple/Safari: status, hardware, Vietnamese

### Takeaway
The Prompt API is stable on web pages in Chrome 148 (May 2026) and supports JSON-schema structured output. But it is **desktop only**, needs high-end hardware, and officially supports only en/ja/es/de/fr. **Vietnamese is not supported.** Edge's version is still a developer preview, and Safari has no web API for on-device LLMs. For a Vietnamese, phone-heavy audience it can only be an optional fallback, never the main path.

### Cited Findings
- Chrome's official docs list the Prompt API on the **Web from Chrome 148** and in **Extensions from Chrome 138**. Sampling parameters (`topK`, `temperature`) are still in an origin trial on the web. — [Chrome for Developers: Prompt API](https://developer.chrome.com/docs/ai/prompt-api)
- Chrome 148 shipped on 5 May 2026, per secondary write-ups. — [DEV: Chrome's Prompt API is stable](https://dev.to/kenyalba/chromes-prompt-api-is-stable-on-device-ai-for-your-website-no-api-key-and-no-per-token-bill-555e); [WebML: Prompt API on web pages in Chrome 148](https://www.webml.ai/articles/prompt-api-web-pages-chrome-148). One aggregator still calls it "origin trial (138+)", which looks out of date: [Cloud Captains](https://cloud-captains.com/en/article/gemini-in-chrome)
- **Supported input/output languages: "en", "ja", "es", "de", "fr"**, and "support for other languages is in development". Vietnamese is not listed. — [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api). Older secondary sources list only en/ja/es. — [chenguangliang.com guide](https://chenguangliang.com/en/posts/blog082_chrome-built-in-ai-guide/)
- **Hardware:** Windows 10/11, macOS 13+, Linux, or ChromeOS on Chromebook Plus. At least 22 GB free on the profile volume. GPU with "strictly more than 4 GB of VRAM", or CPU with 16 GB RAM and 4+ cores. Unmetered network for the first download. If free space falls below 10 GB, the model is removed. — [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api)
- **Mobile:** "Chrome for Android, iOS, and ChromeOS on non-Chromebook Plus devices are not yet supported." — [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api)
- **Structured output:** pass a JSON Schema as `responseConstraint` to `prompt()` or `promptStreaming()`. The schema uses up context, which `session.measureContextUsage()` can measure, and `omitResponseConstraintInput` leaves it out of the input. Always call `LanguageModel.availability()` with the same options as `prompt()`, and handle the `downloading` state. — [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api)
- The model download size is not published (it is "significantly smaller" than 22 GB; check `chrome://on-device-internals`). A hands-on investigation describes a silent download of about 4 GB in Chrome and Edge. — [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api); [DEV: Inside Chrome's/Edge's silent 4GB AI install](https://dev.to/jacquesgariepy/inside-chromes-edges-silent-4gb-ai-install-a-complete-hands-on-investigation-54g2)
- MDN marks the Prompt API as experimental and not Baseline, and notes that two browser vendors oppose the spec. — [MDN Prompt API](https://developer.mozilla.org/docs/Web/API/Prompt_API)
- **Edge:** the Prompt API is a developer preview in Edge Canary/Dev (from 138.0.3309.2) using Phi-4-mini (about 3.8B parameters). — [Microsoft Learn: Edge Prompt API](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/prompt-api); [TechCrunch](https://techcrunch.com/2025/05/19/devs-can-now-tap-microsoft-edge-to-power-ai-web-apps/). On 2 June 2026 Microsoft added a preview of **Aion-1.0-Instruct**, which is smaller and can run on CPU, so devices without a GPU work. — [Edge blog, 2 Jun 2026](https://blogs.windows.com/msedgedev/2026/06/02/expanding-on-device-ai-in-microsoft-edge-new-models-and-apis-for-the-web/)
- **Apple/Safari:** Apple's on-device model is exposed only through the native Swift **Foundation Models framework**. — [WWDC26 ML guide](https://developer.apple.com/wwdc26/guides/machine-learning/). A developer asked how to reach it from a Safari extension and found no examples. — [Apple Dev Forums](https://developer.apple.com/forums/thread/806160). Safari 26.0's feature list has no LLM web API. — [WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/). TAG review notes record Apple's view that the platform does not guarantee on-device execution. — [W3C TAG #1093](https://tag-github-bot.w3.org/gh/w3ctag/design-reviews/1093)

### Inferences
- Vietnamese users are mostly on phones, and Vietnamese is not a supported language. So Prompt API coverage for this app's users is likely in the single digits (percent). Even where it runs, Vietnamese parsing would be "best effort" outside the documented language set, and `availability()` with `expectedInputs: [{type:'text', languages:['vi']}]` will likely report unavailable.
- If used at all, feature-detect `'LanguageModel' in self`, call `availability()`, and never trigger the multi-GB download without asking the user. Present it as "Phân tích nâng cao (máy tính, tùy chọn)".
- Privacy: inference runs on-device, so no text leaves the browser. This is the strongest privacy story among the AI options.

### Gaps
- No hands-on reports found of Gemini Nano parsing Vietnamese date phrases, or of `availability()` results for `vi`.
- Whether Aion-1.0 supports Vietnamese, and its open-source release (expected July 2026), was not confirmed.
- No WebKit standards-positions entry for the Prompt API was found.

## Q2. In-browser models via WebGPU/WASM from a CDN (WebLLM, transformers.js, Wllama)

### Takeaway
It is feasible from a CDN with no build step (ES module import). But even the smallest useful instruct models are hundreds of MB to download and need about 1.4 GB of VRAM, which is too heavy for a quick-add box on mid-range Android or iPhone. Use them as an opt-in "advanced" mode at most.

### Cited Findings
- WebLLM 0.2.84 is published on npm/unpkg (importable as an ESM module from a CDN). — [unpkg: @mlc-ai/web-llm@0.2.84 README](https://unpkg.com/@mlc-ai/web-llm@0.2.84/README.md); WebLLM paper: [arXiv 2412.15803](https://arxiv.org/html/2412.15803v2)
- Qwen3-0.6B q4f16: about **335 MB download, about 1.4 GB VRAM** (`estimated_vram_in_mb` about 1403). Qwen3-1.7B q4f16: about 2037 MB VRAM. These are secondary or third-party figures. — [DEV: Qwen3 in the browser, WebLLM 0.2.83](https://dev.to/creeta/qwen3-in-the-browser-zero-keys-webllm-0283-hands-on-3ai2); [BrowserAI commit](https://www.github.com/sauravpanda/BrowserAI/commit/dc17c910c72951e1c725f99bc61dce757bec89ee)
- On low-VRAM GPUs, some Chrome builds may fail silently to load the model, so a try/catch fallback to a smaller model is advised. — [Pinggy: Run an LLM in a browser tab, 2026](https://pinggy.io/blog/run_llm_in_browser_webgpu/)
- An ONNX build of Qwen3-0.6B exists for transformers.js. — [HF onnx-community/Qwen3-0.6B-ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX)

### Inferences
- For a 2–3 KB rules parser problem, a model download of 300+ MB is out of proportion. The only case for it is the long tail of phrasing, and that tail is small for a short deadline input.
- Privacy is fine (local inference). The cost is bandwidth, storage (Cache Storage/OPFS, which the browser may evict) and battery.

### Gaps
- No measured Vietnamese date-extraction accuracy was found for Qwen3-0.6B/1.7B, Gemma or Phi-class small models.
- Not researched in this pass: Wllama (llama.cpp WASM, CPU-only) sizes and speed on phones, transformers.js v3/v4 WebGPU status on iOS Safari, and the iOS WebGPU memory limits.

## Q3. Rule-based parsing: chrono-node Vietnamese and other options; expressions to cover; hybrid design

### Takeaway
chrono-node **does have a `vi` locale**, but it breaks on exactly the app's target phrases. It reads "thứ 6 tuần sau" as "6 weeks later" and misses "5h chiều", "17h30", "lúc 9h", "mai", "cuối tháng" and "rằm". It is also 3.4 MB of ESM and has no no-build single-file build documented. **Recommendation:** write a small custom Vietnamese tokenizer and rules (likely under 10 KB, no dependencies) that fits the app's plain-JS, no-library style. Use chrono's vi parsers only as a reference.

### Cited Findings
- chrono's README lists `vi` among fully supported locales (alongside ar, fi, fr, id, it, ja, nl, ru, uk). Custom parsers (`pattern` + `extract`) and refiners can be added to a `chrono.casual.clone()`. — [GitHub wanasit/chrono](https://github.com/wanasit/chrono)
- The vi locale has these parsers: VICasualDateParser, VICasualTimeParser, VIMonthYearParser, VIStandardParser, VITimeExpressionParser, VITimeUnitAgo/CasualRelative/Later/Within, VIWeekdayParser, VIYearParser. Refiners: MergeDateRange, MergeDateTime, MergeWeekdayComponent. — [GitHub API: src/locales/vi/parsers](https://github.com/wanasit/chrono/tree/master/src/locales/vi)
- The latest npm version is chrono-node 2.10.3. — [npm registry](https://registry.npmjs.org/chrono-node/latest)
- **(local test, chrono-node 2.10.3, ref = Fri 27/11/2026 10:00 ICT, `chrono.vi.parse`, forwardDate):** [chrono-node](https://github.com/wanasit/chrono)
  - "nộp báo cáo thứ 6 tuần sau 5h chiều …" → matched "[6 tuần sau]" = **8/1/2027** (wrong: read as 6 weeks later), and "[chiều]" separately = 15:00 today. "5h" was ignored.
  - "thứ 2 tuần sau" → "[2 tuần sau]" = 11/12/2026 (**wrong**: should be Mon 7/12).
  - "họp 15/12 lúc 9h" → 15/12 with **no time** ("lúc 9h" not parsed).
  - "ngày mai 8 giờ sáng" → 28/11 08:00 ✔. "ngày kia" → 29/11 ✔. "3 ngày nữa" ✔. "15 tháng 12" ✔. "9 giờ tối" → 21:00 ✔. "chủ nhật" → 29/11 ✔.
  - "mai", "17h30", "cuối tháng", "rằm", "2 tiếng nữa" → **nothing**. "trưa mai" → 12:00 **today** (wrong). "mùng 1 tháng giêng" → solar 1/1/2027 (no lunar awareness).
  - Size: `dist/esm` is 3.4 MB on disk (all locales). The vi locale alone is smaller, but there is no documented single-file browser build.

### Inferences — expression inventory to cover (custom rules)
- **Relative days:** hôm nay/nay, mai/ngày mai/sáng mai/trưa mai/chiều mai/tối mai, ngày kia/ngày mốt/mốt, kia (after mốt), hôm qua, N ngày nữa/sau N ngày, N tuần nữa, tuần sau/tuần tới (= same weekday +7, or Monday of next week; pick one and show the preview), tháng sau/tháng tới.
- **Weekdays:** thứ 2..thứ 7, thứ hai..thứ bảy, T2..T7, CN/chủ nhật, plus modifiers "này" (this week), "tuần sau/tới" (next week), "tuần trước". **Tokenize "thứ N" as one unit before any "N tuần" rule.** This is the exact bug chrono has.
- **Times:** 5h, 5g, 5 giờ, 17h30, 17:30, 5h30, 5 rưỡi/5h rưỡi (:30), kém (9h kém 15 = 8:45), "lúc", plus day-period words sáng (5–10), trưa (11–13), chiều (13–18; "5h chiều" = 17:00), tối (18–22), đêm (21–24/0–4; "12h đêm" = 00:00 next day). Bare "tối nay" → a default time, e.g. 20:00, editable. "2 tiếng nữa" / "30 phút nữa".
- **Absolute dates:** 15/12, 15/12/2026, 15-12, ngày 15, 15 tháng 12, tháng 12 (→ whole-month or end-of-month prompt). The Vietnamese default is **D/M**. Never read 5/6 as May 6.
- **Fuzzy:** cuối tuần (Sat or Sun?), cuối tháng (last day), đầu tháng (1st), giữa tháng (15th), cuối năm (31/12), trước Tết (lunar), sau Tết.
- **Lunar:** rằm (15 âm, current or next lunar month), mùng 1/mồng 1, "15 âm"/"15 ÂL", "rằm tháng 7", "mùng 3 Tết", "giỗ … 10/3 âm". These need the lunar module (Q5).
- **Non-date tokens:** `#tag` (Unicode letters + hyphen, e.g. `#công-việc`) maps to tag. `gấp`/`!`/`khẩn`/`urgent` map to priority Gấp. Everything left (minus "lúc", "vào", "hạn", "deadline") is the title.
- Normalize first: NFC, lowercase, and accept accent-less input (`thu 6 tuan sau 5h chieu`). Many people type without diacritics on phones, so keep both forms in the regexes or strip diacritics for matching only.

### Inferences — recommended hybrid design
1. **Rules first, always (synchronous, under 1 ms, offline, private):** tokenize, extract tag/priority/date/time spans, and return `{title, date, time, priority, tag, confidence, unparsedSpans}`.
2. **Live preview chip** under the input ("→ Thứ Sáu, 04/12/2026 · 17:00 · #công-việc · Gấp") with highlighted spans. The user can tap to fix. The form stays as the source of truth, so quick-add just fills it.
3. **AI fallback only when** confidence is low or there are unparsed spans that look temporal, **and** `LanguageModel.availability()` is "available" (no auto-download), or an opt-in WebLLM model is already cached. Prompt it with today's date in ISO, weekday, timezone Asia/Ho_Chi_Minh and a strict JSON schema via `responseConstraint`, then **validate the output with the rules engine** (date exists, not in the past unless explicit).
4. Ship a test table of about 100 Vietnamese phrases, using the inventory above plus accent-less variants, in the existing logic.js test file.

### Gaps
- No maintained, standalone Vietnamese-specific date NLP package on npm/GitHub was found in this pass (the search was cursory). chrono's vi locale is the most visible one.
- How chrono-vi handles accent-less input was not tested.

## Q4. Voice input: Web Speech API with vi-VN

### Takeaway
`SpeechRecognition` with `lang='vi-VN'` works in Chrome (server-based Google recognition) and in Safari as `webkitSpeechRecognition`. Cloud processing is a **privacy flag**: audio goes to Google or Apple. The new `processLocally` on-device flag is experimental, Vietnamese on-device support is unconfirmed, and caniuse shows it unsupported on iOS Safari.

### Cited Findings
- `processLocally` (boolean): if true, recognition **must** run on the device. The default `false` lets the user agent choose local or remote. It is marked experimental. The static methods `SpeechRecognition.available()` and `install()` exist for language packs. — [MDN processLocally](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally)
- caniuse lists iOS Safari as **not supporting** `processLocally` (through 26.x/27.0). — [caniuse: processLocally](https://caniuse.com/mdn-api_speechrecognition_processlocally)
- Safari exposes `webkitSpeechRecognition` since Safari 14.1 (macOS) and 14.5 (iOS), and may still use the older SFSpeechRecognizer. — [addpipe: Apple SpeechAnalyzer](https://blog.addpipe.com/apple-speechanalyzer-api/)
- whatpwacando.today claims SpeechRecognition works in iOS Home-Screen PWAs. This conflicts with other reports of PWA limitations. — [whatpwacando.today](https://whatpwacando.today/speech-recognition)
- Chromium has an "Intent to Ship: Web Speech API: On-Device Recognition Quality" thread. — [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/P8P-x7AnC6I); see also the [chrome-ai-dev-preview thread](https://groups.google.com/a/chromium.org/g/chrome-ai-dev-preview-discuss/c/Rlyc2uAsFCY)
- Edge documents its own speech recognition API page. — [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/speech-recognition-api)

### Inferences
- A cheaper path that is just as good: the **OS keyboard dictation** (Gboard/iOS mic key) already types Vietnamese into the quick-add text field with no code, and the rules parser handles the rest. A dedicated mic button is optional. If added, show a privacy note ("giọng nói được gửi tới Google/Apple để nhận dạng") and try `processLocally=true` first where `available({langs:['vi-VN'], processLocally:true})` allows.
- Speech output tends to write numbers as words ("năm giờ chiều") or as "17 giờ". The parser should accept spelled-out numbers một..mười hai, hai mươi…

### Gaps
- Whether Chrome's on-device language packs include vi-VN was not confirmed.
- No measured vi-VN accuracy on iOS Safari was found.

## Q5. Lunar calendar (âm lịch): algorithm, JS size, Intl "chinese" correctness, Can Chi

### Takeaway
Use Hồ Ngọc Đức's algorithm with **timeZone = 7**: the `amlich` npm package is about 7.9 KB raw / about 2.9 KB gzip and has no dependencies, small enough to vendor as one file. **Do not use `Intl.DateTimeFormat` with `calendar:'chinese'`**. It is computed for UTC+8 even when `timeZone:'Asia/Ho_Chi_Minh'` is set, so it gives China's Tết dates and is wrong for Vietnam in 1985 and 2007 (and in other edge years).

### Cited Findings
- The Vietnamese calendar uses the same rules as the Chinese one, but with UTC+7 since 1967 (China uses UTC+8). This causes divergences: Tết 1985 fell on 21/01 in Vietnam vs 20/02 in China, and Tết 2007 on 17/02 vs 18/02. — [Wikipedia: Vietnamese calendar](https://en.wikipedia.org/wiki/Vietnamese_calendar); [Hồ Ngọc Đức: Computing the Vietnamese lunar calendar](https://www.informatik.uni-leipzig.de/~duc/amlich/calrules_en.html)
- **(local test, Node 25.6.1 ICU, `vi-VN-u-ca-chinese`, `timeZone:'Asia/Ho_Chi_Minh'`):** 21/01/1985 → 1/12/1984. 20/02/1985 → 1/1/1985. 17/02/2007 → 30/12/2006. 18/02/2007 → 1/1/2007. So **Intl returns the Chinese dates**: the `timeZone` option changes only which instant is formatted, not the astronomical meridian. 2026 (17/02) and 2027 (06/02) agree with Vietnam. `formatToParts` gives `relatedYear` and the English locale gives a cyclic name like "(bing-wu)". There are no Vietnamese Can Chi names. — [MDN Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
- **(local test, `amlich` 0.0.2):** `convertSolar2Lunar(d,m,y,7)` gives 21/1/1985 → [1,1,1985] ✔, 17/2/2007 → [1,1,2007] ✔, 17/2/2026 → Tết 2026 ✔, 6/2/2027 → Tết 2027 ✔, 26/4/2026 → 10/3 âm (Giỗ Tổ 2026) ✔. With tz=8 it reproduces the Chinese dates. `convertLunar2Solar(10,3,2027,0,7)` → **16/04/2027** (Giỗ Tổ 2027). API: `convertSolar2Lunar`, `convertLunar2Solar(d,m,y,leap,tz)`, `jdFromDate`, `jdToDate`. File `lib/amlich-aa98.js` is 7,895 bytes, about 2.9 KB gzipped. — [npm amlich](https://www.npmjs.com/package/amlich); [GitHub vanng822/amlich](https://github.com/vanng822/amlich)
- Other VN-specific JS packages exist (`lunar-date-vn` with TS types, `@lich-nhu-y/lunar`, `lunardate` built on the Leipzig code), and `chinese-lunar-date` has a `VietnameseDate` class. — [npm lunar-date-vn](https://npmjs.com/package/lunar-date-vn); [npm lunardate](https://npmjs.com/package/lunardate); [chinese-lunar-date VietnameseDate](https://unpkg.com/chinese-lunar-date@1.0.5/docs/api/classes/VietnameseDate.html)
- KDE Plasma added a Vietnamese lunar calendar separately for the same UTC+7 reason. — [KDE MR 1015](https://invent.kde.org/plasma/kdeplasma-addons/-/merge_requests/1015)

### Inferences
- Can Chi naming is trivial to add: year can = `CAN[(y+6)%10]` and chi = `CHI[(y+8)%12]` with CAN = Giáp, Ất, Bính, Đinh, Mậu, Kỷ, Canh, Tân, Nhâm, Quý and CHI = Tý, Sửu, Dần, Mão, Thìn, Tỵ, Ngọ, Mùi, Thân, Dậu, Tuất, Hợi. 2026 → Bính Ngọ and 2027 → Đinh Mùi, which matches the naming in the Bộ Nội vụ notices below. Vietnam uses **Mão (cat)**, not Mẹo/Thỏ, and Sửu = trâu. Day and month Can Chi follow from the Julian day number (the formulas are on Hồ Ngọc Đức's site).
- Vendor the roughly 3 KB algorithm into a `lunar.js` (the app is no-build, so copy the source and keep the attribution and license notice). Precompute lunar dates only for the visible month grid. Show small "1/10" lunar labels, with "Rằm" and "Mùng 1" highlighted.
- Leap months (tháng nhuận) need UI ("tháng 6 nhuận") and a rule for recurrence: a giỗ in a leap month is usually observed in the regular month. Confirm with users.

### Gaps
- The amlich npm package license and maintenance status (version 0.0.2, old) were not checked. Hồ Ngọc Đức's original JS on his site may be the cleaner source to vendor.
- Whether any ICU version or locale tag (e.g. a future `ca-vietnamese`) supports UTC+7 was not checked. None is known.

## Q6. Vietnamese public holidays: legal list, 2026–2027 changes, Tết leave, data sources

### Takeaway
The list **changed in 2026**. Ngày Văn hóa Việt Nam (24/11) became a paid holiday from 2026 (Nghị quyết 28/2026/QH16). A Labor Code amendment passed on 21/11/2026 (effective 1/3/2027) also adds **27/7**, bringing the total to **13 days**. Tết arrangements are decided each year by Bộ Nội vụ notice. **Public APIs are unreliable for VN**: Nager.Date omits Tết and Giỗ Tổ entirely. Compute fixed and lunar holidays locally with amlich, and ship a small hand-maintained JSON of the annual leave and swap decisions.

### Cited Findings
- **Bộ luật Lao động Article 112 after the 21/11/2026 amendment:** Tết Dương lịch 1 day. Tết Âm lịch 5 days. 30/4 1 day. 1/5 1 day. Quốc khánh 2 days (2/9 plus an adjacent day). Giỗ Tổ Hùng Vương (10/3 âm) 1 day. **27/7 (Ngày Tổ quốc tri ân – Thương binh, liệt sĩ) 1 day, new from 2027.** **24/11 (Ngày Văn hóa Việt Nam) 1 day.** Total rises from 11 to 13. The law is the "Luật sửa đổi, bổ sung một số điều của Bộ luật Lao động, Luật Lưu trữ, …", passed 21/11/2026 and **effective 1/3/2027**. — [Dân trí, 21/11/2026](https://dantri.com.vn/lao-dong-viec-lam/them-2-ngay-nghi-le-277-va-2411-ghi-vao-bo-luat-lao-dong-20261121115503550.htm); [VnExpress](https://vnexpress.net/luat-hoa-quy-dinh-nguoi-lao-dong-co-12-ngay-nghi-le-5116421.html)
- 24/11 as a paid holiday rests on **Nghị quyết 28/2026/QH16** (effective 1/7/2026). In 2026 it falls on a Tuesday, gives 1 day off and is not swapped. — [Careerlink](https://www.careerlink.vn/cam-nang-viec-lam/luat-lao-dong/ngay-van-hoa-viet-nam-24-11-co-duoc-nghi-khong); [Dân trí: first 24/11 holiday](https://dantri.com.vn/noi-vu/ky-nghi-lan-dau-ngay-van-hoa-viet-nam-nghi-1-ngay-2411-20261119211139059.htm); [VnEconomy](https://vneconomy.vn/bo-sung-ngay-van-hoa-viet-nam-2411-vao-danh-muc-ngay-nghi-huong-nguyen-luong.htm). Conflict: Thư viện Pháp luật said earlier that the Labor Code itself did not yet require it, but that was before the 21/11 amendment. — [thuvienphapluat](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/cong-van-nghi-le-ngay-2411-ngay-van-hoa-viet-nam-nam-2026-nhu-the-nao-da-quyet-dinh-ngay-nghi-le-24-300245.html). The Vietcetera article ("11 → 12", "under consideration") is **outdated**. — [Vietcetera](https://vietcetera.com/en/vietnam-expands-public-holiday-list-in-2026)
- **Tết 2026 (Bính Ngọ):** civil servants had 9 days off, 14–22/02/2026. — [Vietcetera](https://vietcetera.com/en/vietnam-expands-public-holiday-list-in-2026)
- **Tết 2027 (Đinh Mùi):** Thông báo 11483/TB-BNV (9/10/2026), following Công văn 10065/VPCP-KGVX (2/10/2026). Civil servants get 7 days, **Thu 4/2 to Wed 10/2/2027** (5 Tết days plus 2 compensatory days). Private employers choose one of 3 options, e.g. 5/2–11/2 or 4/2–10/2. Quốc khánh 2027: 4 days, 2/9–5/9 for civil servants. — [Hà Tĩnh portal](https://hatinh.gov.vn/vi/bai-viet/tet-nguyen-dan-2027-cong-chuc-vien-chuc-duoc-nghi-7-ngay-lien-tuc); [chinhphu.vn PDF 10065/VPCP-KGVX](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/10065_vpcp-kgvx_02102026_1-signed.signed.pdf); [CafeF](https://cafef.vn/bo-noi-vu-thong-bao-lich-nghi-tet-nguyen-dan-dinh-mui-2027-188261010092338947.chn); [VietnamPlus](https://www.vietnamplus.vn/chot-lich-nghi-dip-ngay-van-hoa-viet-nam-2026-tet-nguyen-dan-va-quoc-khanh-nam-2027-post1139707.vnp)
- Working on 24/11 earns at least 300% pay, as on other public holidays. — [thuvienphapluat](https://thuvienphapluat.vn/phap-luat/di-lam-ngay-24-11-2026-tinh-luong-nhu-ngay-nghi-hang-tuan-co-dung-khong-quy-dinh-ve-tinh-luong-di-l-303625.html)
- **Nager.Date (queried live, 27/11/2026):** `/api/v3/PublicHolidays/2026/VN` and `/2027/VN` return only **4 entries**: 1/1, 30/4, 1/5, 2/9. There is no Tết, no Giỗ Tổ, no 2/9 second day, no 24/11 and no 27/7. Not usable. — [Nager.Date API 2026/VN](https://date.nager.at/api/v3/PublicHolidays/2026/VN)
- Alternatives: Tallyfy JSON (/national-holidays/api/VN/2026.json, includes Tết eve to day 4), API Ninjas (1980–2050), Calendarific, and the Python `holidays` library (lunar-computed Tết; a 4th Tết day from 2013). All of these are third-party, need keys or a network, or are Python. — [Tallyfy](https://tallyfy.com/national-holidays/VN/); [API Ninjas](https://api-ninjas.com/bank-holidays/vietnam); [Calendarific](https://calendarific.com/holidays/2025/VN); [python-holidays vietnam.py](https://sources.debian.org/src/python-holidays/0.90-1/holidays/countries/vietnam.py); the Rust `amlich-core` also has holidays: [docs.rs](https://docs.rs/amlich-core/0.1.4/src/amlich_core/holidays.rs.html)
- Computed with amlich (local test): Giỗ Tổ 2026 = 26/04/2026 and Giỗ Tổ 2027 = 16/04/2027. — [npm amlich](https://www.npmjs.com/package/amlich)

### Inferences
- Model it in 3 layers:
  1. **Rules computed locally:** fixed solar dates (1/1, 30/4, 1/5, 2/9, 24/11 from 2026, 27/7 from 2027) and lunar ones (Tết 30 or 29/12 to mùng 3–5, Giỗ Tổ 10/3 âm). This works offline forever with no network.
  2. **A static `holidays-vn.json`** in the repo for the annual decisions (actual leave ranges, swapped workdays, "làm bù" Saturdays). It is updated by hand each October to November when Bộ Nội vụ publishes. Label it "Lịch nghỉ cho CBCCVC; doanh nghiệp có thể khác".
  3. **Observances, not days off:** Rằm and Mùng 1 each month (lunar), Rằm tháng Giêng, Tết Hàn thực 3/3 âm, Vu Lan 15/7 âm, Trung thu 15/8 âm, ông Công ông Táo 23/12 âm, 8/3, 20/10, 20/11, 14/2, 22/12, Giáng sinh. Make them toggleable so the calendar doesn't get noisy.
- Privacy: fully local computation means zero holiday-API calls, which is consistent with having no backend.

### Gaps
- The exact nghỉ bù rule when a holiday falls on a weekly rest day (Labor Code Art. 111 and Decree 145/2020) was not fetched in this pass.
- The third private-sector option for Tết 2027 is truncated in the sources.
- The original text of Nghị quyết 28/2026/QH16 and of the 21/11/2026 amending law was not opened. These findings rely on the press.

## Q7. Recurring deadlines: RRULE / rrule.js and lunar recurrence

### Takeaway
Not researched in depth in this pass (the tool budget went to the higher-risk questions). Standard RFC 5545 RRULE cannot express lunar recurrence. The standards answer is RFC 7529 `RSCALE`, but the inference below suggests the practical answer for this app is a tiny custom recurrence model.

### Cited Findings
- No sources were fetched for this question in this session.

### Inferences (from general knowledge, unverified here; treat as leads)
- RFC 7529 ("Non-Gregorian Recurrence Rules in iCalendar") adds `RSCALE=CHINESE` and `SKIP=` for missing dates. Support in Google Calendar and other mainstream clients is thought to be limited. Verify at https://www.rfc-editor.org/rfc/rfc7529 before citing.
- RSCALE=CHINESE would carry the same UTC+8 problem as Intl. So for Vietnam, keep a custom recurrence object, e.g. `{freq:'lunar-monthly', day:15}` or `{freq:'lunar-yearly', month:3, day:10, leapPolicy:'regular'}`, expanded with amlich at render time. Use simple solar rules (daily, weekly by weekday, monthly by day with end-of-month clamping, yearly) instead of pulling in rrule.js. A full rrule.js is unnecessary for a personal deadline app and would mean adding a library to a no-library codebase.
- Quick-add phrases to map: "hàng ngày/mỗi ngày", "thứ 2 hàng tuần", "ngày 5 hàng tháng", "rằm hàng tháng", "mùng 1 và rằm", "giỗ 10/3 âm hàng năm".

### Gaps
- rrule.js size, maintenance status and RFC 7529 support were not verified.
- Competitor handling was not researched: Lịch Vạn Niên apps, Google Calendar (no lunar recurrence natively, as far as known), Apple Calendar (it supports a Chinese lunar calendar overlay and, reportedly, lunar repeat in some locales; whether it handles Vietnamese UTC+7 is unknown), TickTick/Todoist (natural-language recurrence, no Vietnamese).
