# PWA reminders, notifications and OS integration (state as of late 2026) for a backend-less deadline tracker

## Web Push on iOS/desktop: requirements, Declarative Web Push, and whether a push server is needed

### Takeaway
Web Push works on iOS/iPadOS 16.4+ **only for Home Screen web apps**, and the permission request must come from a direct user gesture. Declarative Web Push (iOS/iPadOS 18.4, macOS Safari 18.5) removes the need for a service worker to *display* a push, but **it still needs a server that sends the push**. Push cannot be scheduled from a static site alone. You always need some sender: your own serverless worker, or a third party.

### Cited Findings
- iOS/iPadOS 16.4 added Web Push for web apps added to the Home Screen. Such an app "can request permission to receive push notifications as long as that request is in response to direct user interaction" (for example tapping a subscribe button). — [WebKit blog: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- Apple docs: "When the user completes the gesture, call the push subscription method immediately from the gesture's event handler code." — [Apple Developer: Sending web push notifications in web apps and browsers](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)
- Requests made on page load or after a timer do not count as a gesture, and iOS does not show the dialog. Bookmarks (not opened as a web app) cannot request permission. If the user taps "Don't Allow", iOS does not show the prompt again for that web app. — [OneSignal: Web push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios); also [Pushpad: iOS special requirements](https://pushpad.xyz/blog/ios-special-requirements-for-web-push-notifications)
- firt.dev compatibility table (updated 13 Oct 2026): Web Push ✅ iOS 16.4, installed web apps only, not in Safari tabs or other browsers. Declarative Web Push ✅ iOS 18.4, installed only, no service worker needed. Web Notifications ✅ 16.4. — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- Declarative Web Push: "allows web developers to request a Web Push subscription and display user visible notifications" without an installed service worker. You subscribe via `window.pushManager`. The payload needs top-level `"web_push": 8030` (opts into declarative parsing) and a `"notification"` object with a required non-empty `title`, plus `navigate` (the URL opened on click, required) and optional `body`, `lang`, `dir`, `silent`, `app_badge`. A service worker is optional and can rewrite the notification; if its script fails, the declarative message is used as a fallback. It is backward compatible because older browsers handle the same message in JS. "Sending a push message to that push subscription works exactly as before." — [WebKit: Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/)
- Availability: Declarative Web Push is on iOS and iPadOS 18.4 for Home Screen web apps (Safari 18.4) and on macOS with Safari 18.5 (macOS 15.5). — [WebKit Features in Safari 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/); [WebKit Features in Safari 18.5](https://webkit.org/?p=16923); [WWDC25 session 235](https://developer.apple.com/videos/play/wwdc2025/235/)
- `app_badge` in a declarative payload applies to contexts that support the Badging API, such as Home Screen web apps on iOS. — [WebKit: Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/)
- Serverless sender options: Cloudflare's agents guide shows a pattern that stores push subscriptions in Durable Object state and schedules delayed sends with alarms (`this.schedule(delaySeconds, "sendReminder", …)`), using a VAPID key pair. — [Cloudflare Agents: Push notifications](https://developers.cloudflare.com/agents/guides/push-notifications/)
- The common `web-push` npm package depends on Node `crypto`/`https` and fails on Workers. Web-Crypto alternatives include web-push-neo, @block65/webcrypto-web-push and PushForge. — [web-push-neo](https://github.com/ryoppippi/web-push-neo); [@block65/webcrypto-web-push](https://www.npmjs.com/package/%40block65%2Fwebcrypto-web-push); [PushForge](https://github.com/draphy/pushforge)
- A community write-up describes login-less Web Push on Workers that uses anonymous device subscriptions as the recipient key. — [DEV: Web push without login, anonymous device tokens on Cloudflare Workers](https://dev.to/aulvem/web-push-without-login-anonymous-device-tokens-on-cloudflare-workers-3g48)
- Third-party hosted options: Pushpad documents scheduling web push notifications. — [Pushpad: Scheduling notifications](https://pushpad.xyz/docs/schedule_notifications)
- ntfy.sh is a free, no-signup, best-effort public service. It supports a delayed-delivery parameter (durations, Unix timestamps or natural language; one wrapper reports a default max delay of 3 days). Since v2.11.0 it has its own installable PWA with Web Push (Chrome, Edge, Android, iOS). Notifications then come from the ntfy app or origin, not from your app. — [ntfy docs: PWA](https://docs.ntfy.sh/subscribe/pwa/); [ntfy releases](https://docs.ntfy.sh/releases/); [ntfy FAQ](https://docs.ntfy.sh/faq/); [ntfy-scheduler wrapper](https://github.com/savitojs/ntfy-scheduler)

### Inferences
- For "Lịch Deadline", the realistic push path is a tiny Cloudflare Worker (free tier) plus a Durable Object or KV with a Cron Trigger. The app would send the Worker `{subscription, fireAt, title, url}` for each upcoming deadline, and the Worker would send a declarative-format payload (`web_push: 8030`), which also works on Chrome/Firefox through a normal SW `push` handler. That makes the app no longer strictly backend-less, and deadline titles and times would leave the device. Mitigations: send only a generic title ("Bạn có 1 deadline sắp đến hạn"), or an opaque id that the SW resolves against IndexedDB.
- Third-party SDKs such as OneSignal mean a vendor script, cross-site tracking, and sharing subscription and deadline data. This conflicts with a no-library, privacy-first ethos.
- On iOS, the "Bật nhắc nhở" UI must be a button whose click handler calls `Notification.requestPermission()` / `pushManager.subscribe()` synchronously, and it must be shown only when running standalone (`matchMedia('(display-mode: standalone)')` or `navigator.standalone`). In a Safari tab, show a guide to "Thêm vào MH chính" instead.

### Gaps
- I did not verify current OneSignal free-tier limits or privacy terms for 2026.
- I did not verify Cloudflare Workers free-tier limits for Cron Triggers or Durable Objects in 2026 (Durable Objects on the free plan used to be restricted; check current docs).
- I found no source on whether Safari on macOS 26 supports Declarative Web Push in normal tabs as well as Dock web apps. The WebKit post only names macOS 15.5 beta.

## Local scheduled notifications without a server

### Takeaway
There is **no shipping web API to schedule a local notification for a future time**. Notification Triggers (TimestampTrigger) is **officially abandoned**. Periodic Background Sync is Chromium-only, installed-only, engagement-gated, and imprecise. Background Sync and Periodic Sync are absent on iOS. Without push, the reliable options are (a) in-app checks and timers while the app is open, plus catch-up on launch, and (b) exporting `.ics` with `VALARM` so the OS calendar fires the reminder.

### Cited Findings
- Notification Triggers: "The development of Notification Triggers API, part of Google's capabilities project, has ended." Reason given: "It wasn't clear that we could provide consistent and reliable experiences across platforms." The origin trial ran M80–M83 and launch was never started. The API was `showTrigger: new TimestampTrigger(ts)` on `showNotification`. On desktop it fired only while Chrome ran. — [Chrome Developers: Notification Triggers API](https://developer.chrome.com/docs/web-platform/notification-triggers)
- Periodic Background Sync: installed web apps only (not a regular tab). The event "won't be fired at all unless the engagement score is greater than zero", and the score affects frequency. Syncs run only "on a network that the device has previously connected to". `minInterval` is a minimum, and the browser decides the actual timing. — [Chrome Developers: Periodic Background Sync](https://developer.chrome.com/docs/capabilities/periodic-background-sync)
- iOS: Background Sync ❌, Periodic Background Sync ❌, Background Fetch ❌. — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- Chrome timer throttling: in a page hidden for 5 minutes, wake-ups from timers with timeout ≤ 5 min (nesting level ≥ 5) are aligned to 1-minute intervals. Since Chrome 11 each background timer has run at most once per second. — [Chrome blog: Timer throttling in Chrome 88](https://developer.chrome.com/blog/timer-throttling-in-chrome-88); [blink-dev Intent to Ship: Intensive throttling](https://groups.google.com/a/chromium.org/g/blink-dev/c/8En_5DqV_fU/m/P23eNeUWAgAJ)
- A later Chromium proposal would apply intensive throttling after 10 s hidden for fully loaded pages. Whether it shipped by default is unconfirmed. — [blink-dev: Quick intensive timer throttling](https://groups.google.com/a/chromium.org/g/blink-dev/c/5SZB2CFFGqE)
- iCalendar VALARM is standardized, with extensions in RFC 9074 (acknowledgement and snooze across devices). — [RFC 9074](https://rfc-editor.org/rfc/rfc9074)
- Some calendar clients lose VALARMs on import or on remote-calendar reload (Horde and Mozilla bug reports). — [Horde bug 7470](https://bugs.horde.org/ticket/7470); [Mozilla bug 702206](https://bugzilla.mozilla.org/show_bug.cgi?id=702206)

### Inferences
- Recommended layered design for a static PWA:
  1. **In-app**: on load, `visibilitychange` and `focus`, compute due-soon and overdue items and show an in-app banner, toast or `Notification` (if permission was granted). Use `setTimeout` for the next deadline only while the app is visible. Treat timers as best-effort because they are throttled to about 1 minute in the background on Chrome and suspended on iOS when backgrounded.
  2. **Catch-up**: store `lastNotifiedAt` in localStorage and fire "missed" summaries on next launch.
  3. **Reliable offline reminder**: an "Xuất .ics / Thêm vào Lịch" button that generates `VEVENT` + `VALARM` (`TRIGGER:-PT1H`, `-P1D`, and so on) for each deadline. Deadlines without a time become all-day events (`DTSTART;VALUE=DATE`) with a `TRIGGER` such as `-PT15H` (9 AM the previous day). The OS calendar (iOS Calendar, Google Calendar, Outlook) then reminds the user with no server. Opening a one-off `.ics` download on iOS offers "Add to Calendar". Note that some importers drop alarms (see the cited bugs).
  4. **Optional push**: a serverless Worker, only for users who opt in.
- Periodic Background Sync on Android Chrome could refresh the badge or show a once-a-day "hôm nay có N deadline" digest for installed users, but it is not suitable for time-precise reminders.

### Gaps
- I did not verify whether Google Calendar honours VALARM on `.ics` *import* (anecdotally it applies its own default notifications). I also did not verify whether iOS Calendar keeps alarms on one-off `.ics` import versus subscribed calendars (macOS has a "Remove alerts" option for subscriptions). Test on real devices.
- I found no confirmed current minimum frequency for Periodic Background Sync (often cited as about 12 h, but not stated on the current Chrome page).

## App Badging API (overdue count on the icon)

### Takeaway
`navigator.setAppBadge(n)` / `clearAppBadge()` works in Chrome/Edge 81+ (desktop installed apps), macOS Safari 17+ (Dock web apps) and iOS/iPadOS 16.4+ (Home Screen web apps only, and in practice it needs notification permission). Firefox and Samsung Internet do not support it. It is a good fit for an "overdue count" that is updated on each app open, from the SW on push, or via `app_badge` in a declarative push.

### Cited Findings
- caniuse: Chrome 81+, Edge 81+, Safari macOS 17.0+, Safari iOS 16.4+. Firefox (through 163) and Samsung Internet (through 31) are not supported. The Chrome Android row is unclear (listed as not supported). — [caniuse: navigator.setAppBadge](https://caniuse.com/mdn-api_navigator_setappbadge)
- firt.dev: App Badging ✅ iOS 16.4, installed web apps only. — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- A declarative push payload can carry `app_badge` to set the badge without JS. — [WebKit: Meet Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/)

### Inferences
- Without push, the badge only updates when the app runs (on open, or in a SW event such as Periodic Sync on Chromium). The count becomes stale as deadlines pass while the app is closed. Update it on every load and `visibilitychange`, and in a periodic sync if available. Feature-detect with `'setAppBadge' in navigator`.
- On iOS, the badge is shown only if the user granted notification permission (widely reported developer behaviour). Request permission from a button.

### Gaps
- No primary source in this pass confirmed the iOS rule that a badge requires notification permission, or Chrome Android badging behaviour (Android launchers typically show a notification dot instead).

## Share Target, File Handling, Protocol handlers, Shortcuts, launch_handler, WCO, widgets

### Takeaway
Most "deep OS integration" manifest members are **Chromium-only and unsupported on iOS**. On iOS 26 none of `share_target`, `protocol_handlers` or `shortcuts` works (shortcuts only on macOS Safari 17.4+). On Android Chrome, `share_target` works for installed apps, which makes "share a link or text into Lịch Deadline to create a deadline" feasible on Android only. PWA Widgets exist only in Edge on the Windows 11 Widgets Board, using Adaptive Cards.

### Cited Findings
- `share_target`: experimental, not Baseline. "Your PWA can only act as a web share target if it has been installed." It takes `action` (required), `method` GET/POST, `enctype` (`multipart/form-data` for files) and `params` {title, text, url, files[{name, accept}]}. — [MDN: share_target](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target)
- iOS: `share_target` ❌, `protocol_handlers` ❌, manifest `shortcuts` ❌ (macOS only since Safari 17.4). — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- WebKit bug #194593 (Web Share Target) has been open since Feb 2019. Chrome on Android supports share target. — [plyr.fm research note on Web Share Target for iOS PWAs (Dec 2025)](https://tangled.org/zzstoatzz.io/plyr.fm/blob/main/docs/research/2025-12-19-web-share-target-ios-pwa.md)
- Display modes on iOS: `standalone` ✅. `minimal-ui` ❌ (falls back to browser) and `fullscreen` ❌ (falls back to standalone). — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- PWA widgets: Edge 108 introduced experimental support for PWAs to define widgets for the Windows 11 Widgets Board via the manifest. Widgets must use Adaptive Card templates (`ms_ac_template`), not HTML/JS. They are offered after install and added only when the user chooses. — [Microsoft Learn: Build PWA-driven widgets](https://learn.microsoft.com/microsoft-edge/progressive-web-apps-chromium/how-to/widgets)
- At a W3C PWA Widgets meeting in Nov 2025, the widgets API was reported as implemented in Edge, with the explainer roughly in sync. A manifest-repo issue was opened the same month. — [W3C minutes 13 Nov 2025](https://www.w3.org/2025/11/13-pwa-widgets-minutes.html); [public-webapps-github Nov 2025](https://lists.w3.org/Archives/Public/public-webapps-github/2025Nov/0079.html)

### Inferences
- Worth doing (cheap, and harmless where unsupported):
  - `shortcuts`: "Thêm deadline" (`/?action=new`) and "Hôm nay" (`/?view=today`). They work on Android Chrome (long-press the icon), Windows/macOS Chrome/Edge, and macOS Safari 17.4+.
  - `share_target` with GET (`/?share&title=…&text=…&url=…`) pre-fills the add-deadline form. It needs no SW changes and is Android-only.
  - `file_handlers` for `.json` backup and `.ics` import, plus `launch_handler: {"client_mode": "focus-existing"}` with `window.launchQueue`. Desktop Chromium only. Keep an `<input type=file>` fallback.
- Low value or skip: `protocol_handlers` (`web+deadline:`), Window Controls Overlay (desktop cosmetic), and Windows widgets (Edge-only, Adaptive Cards, and a widget needs a data URL that a static site could serve as JSON but cannot personalize).

### Gaps
- File Handling, launch_handler and protocol_handlers support versions were not confirmed with a primary source in this pass. My general knowledge is that File Handling shipped in desktop Chrome around v102 and launch_handler around v110, but these are unverified here. Check MDN BCD.
- Widgets in stable Edge in 2026: no confirmation that the feature left experimental status.

## Install experience changes (iOS 26, Android/Chrome) and manifest best practices

### Takeaway
iOS/iPadOS 26 made **every site added to the Home Screen open as a web app by default** (user can toggle "Open as Web App" off). Safari has no installability requirements and still uses manifest icons, now including SVG. There is still no `beforeinstallprompt` or install banner on iOS, so users must use Share → Add to Home Screen, and an in-app guide stays necessary. Chrome dropped the SW-fetch install requirement (mobile 108, desktop 112) and is trialling `navigator.install()` and an `<install>` element in 2026.

### Cited Findings
- Safari 26.0: "By default, every website added to the Home Screen opens as a web app". Previously this needed `apple-mobile-web-app-capable` or a manifest `display`. Users can turn off "Open as Web App". Manifest icons are still used. Safari has no installability requirements. SVG icons are supported for Home Screen and Dock web apps. Web Inspector can auto-inspect and pause new Service Workers, which helps debug push. — [WebKit Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- On macOS, web apps have behaved like this since Safari 17 (Sept 2023): adding to the Dock always creates a web app. — [WebKit Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- iOS: `beforeinstallprompt` ❌, install banner ❌, `appinstalled` ❌. Maskable icons are recognized but ignored, monochrome icons ❌, SVG manifest icons ✅ 26.0, and persistent storage ✅ 15.2. — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- Press coverage of the iOS 26 change. — [heise](https://heise.de/-10749652); [iDownloadBlog](https://www.idownloadblog.com/?p=1042117); [MacRumors](https://www.macrumors.com/2025/06/18/safari-changes-on-ios-26/)
- Chrome removed the requirement for a service worker with a `fetch` handler for menu installs (mobile 108, desktop 112). — [Chrome blog: Revisiting Chrome's installability criteria](https://developer.chrome.com/blog/update-install-criteria)
- MDN: Chrome desktop and Android, Safari desktop and Edge desktop let users install any website as an app, with or without a manifest. — [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Installable_PWAs)
- Web Install API (`navigator.install()`) is in origin trial in Chrome and Edge (desktop OT from M143, extended to M153 per an April 2026 thread). The `<install>` HTML element is in OT from 148 to 153 (blog dated 12 May 2026). An "Intent to Ship" thread exists, with conflicting milestone numbers. — [Chrome blog: install element OT](https://developer.chrome.com/blog/install-element-ot); [blink-dev Intent to Extend](https://groups.google.com/a/chromium.org/g/blink-dev/c/jsXI0W8R3Dc); [InfoQ Mar 2026](https://www.infoq.com/news/2026/03/web-install-api-origin-trial); [blink-dev Intent to Ship](https://groups.google.com/a/chromium.org/d/msgid/blink-dev/dc40448e-61c3-468f-929c-b17bfa21771fn%40chromium.org)

### Inferences
- Manifest checklist for Lịch Deadline: `id`, `start_url`, `scope`, `display: standalone`, `theme_color`/`background_color`, `lang: "vi"`, a 192 and 512 PNG with `purpose: "any"`, a separate `purpose: "maskable"` icon (for Android, ignored by iOS), an SVG icon (iOS 26), `apple-touch-icon` 180 PNG (still used, since SVG there is ignored), `screenshots` with `form_factor: "wide"` and `"narrow"` plus `description` (enables the richer install dialog in Chrome), `shortcuts`, and `share_target`.
- Because push and badge on iOS need the installed app, the app should detect "iOS Safari tab, not standalone" and show a short "Thêm vào Màn hình chính để bật nhắc nhở" sheet.

### Gaps
- The source for "screenshots enable the richer install UI in Chrome" was not fetched in this pass (web.dev "richer install UI"). This is well known but uncited here.
- I found no confirmed stable ship date for `navigator.install()`.

## 2025–2026 news: EU DMA and Apple PWAs, Chrome/Edge capabilities

### Takeaway
Apple's Feb 2024 plan to remove Home Screen web apps in the EU (iOS 17.4) was reversed on ~1 Mar 2024. Home Screen web apps keep working in the EU on WebKit. I found no reliable 2025–2026 reports of further changes. Notable 2025–2026 platform news includes Declarative Web Push (iOS 18.4, macOS Safari 18.5), the iOS 26 "every Home Screen site is a web app" change, the Web Install API and `<install>` origin trials, and Edge PWA widgets work in W3C.

### Cited Findings
- iOS 17.4 beta 2 disabled Home Screen web apps in the EU, citing the DMA. Apple reversed this around 1 March 2024 and kept existing capability, built on WebKit. — [MacRumors (Feb 2024)](https://www.macrumors.com/2024/02/15/ios-17-4-web-apps-removed-apple/); [MacRumors (Mar 2024)](https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/); [The Register](https://www.theregister.com/2024/03/02/apple_reverses_pwa_decision/)
- Safari 18.4 also brought Screen Wake Lock for installed apps and the Cookie Store API (iOS 18.4). — [firt.dev iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/)
- Apple Developer Forums thread (2025) asking whether Apple aims to improve PWA support. — [Apple Developer Forums 801602](https://developer.apple.com/forums/thread/801602)

### Inferences
- For a Vietnamese user base, the EU DMA situation is not directly relevant. The practical constraint is that iOS remains WebKit-only for Home Screen apps, so push and badge need the installed app.

### Gaps
- I found no reliable 2025–2026 source on new DMA rulings affecting PWAs or third-party-engine installed web apps in the EU.
- I did not survey Chrome 2025–2026 release notes exhaustively (for example scope_extensions, or Android badging changes).
