# Local-first storage and cross-device sync for "Lịch Deadline" (static, no-build, offline-first PWA), as of late 2026

Scope reminder: plain HTML/CSS/JS, no build step, no backend, at most 2000 items (a few hundred KB), currently localStorage plus manual JSON export/import plus a read-only share link in the URL hash (deflate-raw + base64url). Main pain points: iOS Safari eviction and no automatic sync.

## 1. Storage durability: IndexedDB vs OPFS vs localStorage; persist() on Safari/iOS, Chrome, Firefox; quotas

### Takeaway
The data size is not the problem: all browsers give gigabytes. The real risk is eviction. Safari, with tracking prevention on, deletes all script-written storage (localStorage, IndexedDB, OPFS, Cache) for a site with no user interaction in the last 7 days of browser use. Home Screen web apps keep their own usage counter, and are the main heuristic WebKit uses to grant `navigator.storage.persist()`. So the best durability fixes are: move to IndexedDB, call `persist()` on every launch, push users on iOS to install to the Home Screen, and keep an off-device copy (sync or automatic backup). No storage API on its own is immune to the user or the OS clearing it.

### Cited Findings
- Storage is managed per origin. Eviction deletes all of an origin's data together (IndexedDB, Cache API, and so on), never part of it. — [MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Best-effort storage (the default) can be evicted when the origin goes over quota, when the device runs low on space (LRU order), or when the user clears data. Persistent storage is evicted only when the user deletes it in settings. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- `persist()` behavior: Firefox shows a permission prompt. Safari and Chromium approve or deny automatically, with no prompt, based on the user's interaction history with the site. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Chrome's research found that data is very rarely deleted, even in best-effort mode, if the user visits regularly. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Quotas:
  - Firefox: best-effort is the smaller of 10% of disk or 10 GiB. Persistent is 50% of disk, capped at 8 TiB.
  - Chrome and Edge: up to 60% of total disk per origin in both modes. The browser as a whole uses at most 80% of disk.
  - Safari: about 60% of disk per origin for browser apps and Home Screen apps, about 15% for WKWebView apps, and an 80% overall cap.
  - Earlier Safari versions started at 1 GiB and then prompted for more.
  - In the EU (iOS 17.4+), alternative browser engines may apply their own policies.
  - Source: [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- localStorage is limited to about 5 MiB per origin (plus 5 MiB for sessionStorage). Going over throws `QuotaExceededError`. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Safari's proactive eviction: with cross-site tracking prevention on, if a site has had no user interaction (click or tap) in the last 7 days of browser use, its script-created data is deleted. Server-set cookies are exempt. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- WebKit's storage policy post (Aug 10, 2023, for Safari 17, iOS 17 and macOS Sonoma):
  - It introduced the quotas above and full Storage API support.
  - Eviction is per origin in LRU order. "Last use" means the last user interaction or storage operation.
  - Origins with an active page, or in persistent mode, may be excluded from eviction.
  - `persist()` is granted by heuristics, such as whether the site is opened as a Home Screen web app.
  - A Home Screen app has the same quotas as the same site in the browser.
  - Source: [WebKit: Updates to Storage Policy](https://webkit.org/?p=14403)
- Home Screen web apps have their own counter of days of use, which tracks actual use of the web app and resets the 7-day timer. This was a statement by Apple's John Wilander, as reported in search results. There are developer reports of Home Screen app data or cookies disappearing after 7 days (WebKit bugs 232302 and 237350). In one of those bugs, WebKit replied that shipping software puts no cap on server-set first-party cookies. — [WebKit Bugzilla 237350](https://bugs.webkit.org/show_bug.cgi?id=237350), [WebKit Bugzilla 232302](https://bugs.webkit.org/show_bug.cgi?id=232302), [Apple Developer Forums thread 710157](https://developer.apple.com/forums/thread/710157)
- One developer on Apple's forums reports that on iOS, `persist()` has to be requested every time the app is opened. This is an anecdote, not documented behavior. — [Apple Developer Forums 710157](https://developer.apple.com/forums/thread/710157)
- OPFS:
  - Introduced in Safari and iOS 15.2. `createSyncAccessHandle` is supported on iOS Safari from 15.2 through 26.5. The `readwrite-unsafe` mode is not supported through iOS 26.6.
  - WebKit says OPFS data lives as long as IndexedDB and localStorage data and follows the same Storage Standard policy. In other words, OPFS is not more durable.
  - Sources: [WebKit OPFS post](https://webkit.org/?p=12257), [caniuse createSyncAccessHandle](https://caniuse.com/mdn-api_filesystemfilehandle_createsyncaccesshandle), [caniuse mode option](https://caniuse.com/mdn-api_filesystemfilehandle_createsyncaccesshandle_mode)
- WebKit lacks concurrent OPFS access, which blocks some multi-worker designs (such as some SQLite-WASM VFS designs). — [WebKit Bugzilla 283959](https://bugs.webkit.org/show_bug.cgi?id=283959)
- Whether ITP clears OPFS was still unresolved in a WebKit bug thread. — [WebKit Bugzilla 276998](https://bugs.webkit.org/show_bug.cgi?id=276998)
- A WebKit bug filed against iOS 26 reports localStorage being blocked for embedded third-party scripts. This does not affect first-party use. — [WebKit Bugzilla 299531](https://bugs.webkit.org/show_bug.cgi?id=299531)

### Inferences
- For 2000 items, IndexedDB is the right primary store. It is asynchronous, has no 5 MiB cap and supports transactions. OPFS adds nothing for a JSON-sized dataset and is not more durable.
  - Migration path: on first load, copy the localStorage blob into IndexedDB, keep localStorage as a mirror and fallback for one or two releases, then drop it.
  - A tiny wrapper (about 30 lines with `indexedDB.open`, or the `idb-keyval` ESM file from a CDN) works without a build step.
- On every launch, call `navigator.storage.persisted()`, then `persist()` if needed, and show the result in the settings UI ("Lưu trữ bền vững: Có / Không"). On iOS, show an "Add to Home Screen" nudge, because that is WebKit's documented heuristic for granting persistence and it decouples the app from the Safari 7-day counter.
- "Eviction-proof" is impossible: users or the OS can still clear data. The only real durability is a second copy, which means automatic sync or an automatic backup file (see the sections below). An "last backup X days ago" indicator plus a reminder is cheap insurance.
- The app should detect eviction: keep a marker such as `installId` and `lastSavedAt`. If the store is empty but the user had data before (for example, a sync account is still linked), offer a restore instead of silently starting empty.

### Gaps
- I found no official WebKit statement specific to iOS 18 or iOS/Safari 26 that changes the 2023 storage policy or the 7-day rule. Assume the Safari 17 policy still applies, and verify against the Safari 26.x release notes.
- The exact `persist()` grant heuristics on Chromium (site engagement, installed PWA, bookmark) are not documented in the sources I read.
- Whether Home Screen web apps on iOS 17+ are fully exempt from 7-day eviction (as opposed to just having a separate counter) is not authoritatively documented. Only an Apple engineer's statement and conflicting bug reports exist.

## 2. CRDT and local-first libraries usable without a build step

### Takeaway
For a single owner syncing a small list across 2 or 3 devices, a full CRDT library is overkill. Per-item last-writer-wins (LWW), with an `updatedAt` timestamp (ideally a hybrid logical clock), a `deviceId` tiebreaker and tombstones for deletes, is enough and needs no dependency. If a library is wanted, Yjs is the only small, pure-JS option that loads cleanly from an ESM CDN. Automerge and Loro are WASM-heavy, and most "sync engines" (Replicache/Zero, PowerSync, ElectricSQL, Triplit, Jazz, Evolu) assume a server.

### Cited Findings
- Bundle sizes (gzipped) from Loro's own benchmark, using older versions (Loro 0.15.2, Yjs 13.6.15, ywasm 0.17.4, Automerge 2.1.10):

  | Library | Gzipped size |
  |---|---|
  | Yjs | about 25 KB |
  | ywasm | about 285 KB |
  | Loro | about 533 KB |
  | Automerge | about 591 KB |

  Source: [Loro: JS/WASM Benchmarks](https://loro.dev/docs/performance)
- Third-party size figures conflict and their methods are unclear. One page lists Yjs at 18 kB, Automerge at 320 kB and Loro at 180 kB. Another lists 27.5 KB, 34.2 KB and 239.5 KB respectively. Treat both as unreliable. — [PkgPulse guide](https://www.pkgpulse.com/guides/yjs-vs-automerge-vs-loro-crdt-libraries-2026), [PkgPulse compare](https://pkgpulse.com/compare/yjs-vs-automerge-vs-loro)
- Automerge documents a `/slim` entry point that loads the WASM separately by URL. That is relevant for CDN or no-bundler use. — [Automerge Anywhere](https://automerge.org/blog/automerge-anywhere/)
- Yjs ecosystem:
  - `y-indexeddb` persists a Yjs document in the browser for offline use.
  - `y-webrtc` syncs peer to peer and is built so public or untrusted signaling servers can be used safely, with man-in-the-middle protection.
  - y-webrtc's default public signaling servers (wss://signaling.yjs.dev and Heroku instances) have been reported down or unreliable. Self-hosting or overriding the list is advised.
  - y-webrtc also syncs between tabs using BroadcastChannel.
  - Sources: [Yjs docs: offline](https://docs.yjs.dev/getting-started/allowing-offline-editing), [y-webrtc README](https://github.com/yjs/y-webrtc/), [Yjs forum: is the public signaling server working?](https://discuss.yjs.dev/t/is-the-public-signaling-server-that-ships-by-default-with-y-webrtc-still-working/1979)
- TinyBase docs: a server is not strictly required, but one may be needed to coordinate sync. — [TinyBase](https://tinybase.org/), [Expo blog on TinyBase sync](https://expo.dev/blog/how-to-synchronize-reactive-local-first-apps-with-tinybase)
- Jazz: open source, self-hostable or hosted on Jazz Cloud, with offline sync. Evolu: its server is a simple encrypted message buffer (it sees only IDs and timestamps), and you can self-host or use theirs. Triplit: a full-stack client plus server design. Its maintenance status was unconfirmed. — [Smashing Magazine, May 2026: Architecture of Local-First Web Development](https://smashingmagazine.com/2026/05/architecture-local-first-web-development/), [Choosing a Sync Engine for Local-First in 2026](https://johnny-sh.pages.dev/blog/choosing-a-sync-engine-in-2026)
- ElectricSQL maintains a comparison of alternatives (Replicache, Zero, PowerSync and others). All of them are built around a server-side Postgres or a sync service. — [Electric: alternatives](https://electric.ax/docs/sync/reference/alternatives)

### Inferences
- Recommended data model (no library):
  - Each item has `{id (UUID), ..., updatedAt (HLC string), deviceId, deleted?: true}`.
  - Merge rule: for each id, keep the record with the greater `(updatedAt, deviceId)`. Tombstones win over older edits and are pruned after N days.
  - Settings, labels and colors are separate LWW records.
  - This merge is commutative and idempotent, so it works with any dumb transport: a file in a cloud folder, a Gist, a WebRTC message, or even the existing manual JSON import, which becomes a merge instead of an overwrite.
  - This also fixes the current "import overwrites" risk.
- Per-item LWW loses concurrent edits to different fields of the same item. For a single user on 2 devices this is rare and acceptable. Per-field LWW (a timestamp per field) costs a little more and removes the problem.
- If real-time collaboration with other people is ever added, then Yjs from esm.sh or jsDelivr becomes worthwhile. Note that Yjs requires a single instance: importing it twice from different CDN URLs causes "Yjs was already imported" bugs.
- cr-sqlite (vlcn) brings SQLite-WASM plus OPFS, is much larger, and hits the WebKit OPFS concurrency limits noted above. It is not a fit here. (My recollection is that the project has been largely inactive since 2024. I did not verify this.)
- Replicache/Zero, PowerSync, ElectricSQL, Triplit and InstantDB all need a server or hosted backend, which violates "no own backend". Jazz Cloud and Evolu's hosted relay are third-party hosted options that keep you serverless, but they add a vendor dependency and still assume an npm or bundler workflow.

### Gaps
- Current (2026) gzipped sizes for Yjs 13.x, Automerge 3.x and Loro 1.x via esm.sh are not verified. Measure them directly if needed.
- GitHub stars and last-release dates for each library were not collected.
- I found no reliable 2026 maintenance status for Triplit or cr-sqlite.

## 3. Sync transports without your own server

### Takeaway
The best fits for "the owner's own devices, no backend, works on iOS" are:

| Rank | Option | Why |
|---|---|---|
| 1 | Google Drive `appDataFolder` via the Google Identity Services token model | Hidden per-app folder, non-sensitive scope, pure browser |
| 2 | Dropbox with OAuth PKCE (app folder) | Refresh tokens are possible client-side |
| 3 | GitHub Gist with a personal token | Simplest to build, but a token-handling risk |
| 4 | remoteStorage | Most principled, but a niche ecosystem |
| 5 | WebRTC P2P (Trystero/Nostr or y-webrtc) | Only syncs while both devices are open at the same time; poor for phone plus PC unless paired live |

All of them should carry end-to-end encrypted payloads (WebCrypto AES-GCM with a key derived from a passphrase, or a random key shared by QR code) so that the provider sees only ciphertext.

### Cited Findings
- **Google Drive appDataFolder:**
  - Needs the `https://www.googleapis.com/auth/drive.appdata` scope, which Google classes as non-sensitive.
  - List files with `spaces=appDataFolder`. Create files with `parents=['appDataFolder']`.
  - The folder is hidden from the Drive UI and from other apps, only the creating app can access it, and it is deleted when the user uninstalls the app.
  - Source: [Google Drive API: Store application-specific data](https://developers.google.com/workspace/drive/api/guides/appdata)
- **Google Identity Services token model:**
  - `google.accounts.oauth2.initTokenClient({client_id, scope, callback})` creates a token client, and `requestAccessToken()` is triggered by a user gesture.
  - Access tokens are short-lived by design. When one expires, the app calls `requestAccessToken()` again from a user-driven event.
  - There are no refresh tokens and no backend storage of refresh tokens.
  - Source: [GIS: Using the token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
  - Drive docs note that long-term access needs refresh tokens, which a browser-only app does not get. — [Google Drive about auth](https://developers.google.com/drive/about-auth)
- **Dropbox:**
  - Client-side apps should use `response_type=code` with PKCE. Adding `token_access_type=offline` returns a short-lived access token plus a refresh token.
  - Whether refreshing works with only `client_id` (no secret) is disputed in forum threads: one report got `invalid_request`.
  - Sources: [Dropbox: Using OAuth 2.0 with offline access](https://dropbox.tech/developers/using-oauth-2-0-with-offline-access), [Dropbox forum: refresh token without client secret](https://www.dropboxforum.com/discussions/101000014/using-refresh-token-without-client-secret/584036)
- **GitHub Gist:** reading and writing a user's gists needs a token with the `gist` scope. For fine-grained tokens, the "Gists" user permission must be set to write. — [GitHub REST: gists](https://docs.github.com/en/enterprise-server@3.21/rest/gists/gists), [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)
- **remoteStorage:**
  - The protocol is still an IETF Internet-Draft (revision dated Dec 15, 2025, expiring June 18, 2026).
  - remoteStorage.js has 2.0.0 betas released in Aug 2025, Apr 2026 and Aug 2026.
  - 1.0 added optional Dropbox and Google Drive backends.
  - Sources: [IETF draft-dejong-remotestorage](https://datatracker.ietf.org/doc/html/draft-dejong-remotestorage), [Snyk: remotestoragejs](https://security.snyk.io/package/npm/remotestoragejs), [unhosted group: 1.0 release](https://groups.google.com/g/unhosted/c/8POg78jhKlE)
- **iCloud / CloudKit JS:**
  - Apple's docs still describe CloudKit JS 2.0, embedded from Apple's CDN with a script tag.
  - I found no official deprecation. The forums show 2026-era activity, including a thread on `encryptedValues`.
  - Sources: [Apple: CloudKit JS](https://developer.apple.com/documentation/cloudkitjs), [Apple Forums: CloudKit JS + encryptedValues](https://developer.apple.com/forums/thread/839408)
- **Trystero:**
  - Serverless WebRTC matchmaking. Nostr relays are the default peer-discovery method. BitTorrent trackers, MQTT, Supabase, Firebase, IPFS and a self-hosted WebSocket relay are alternatives.
  - SDP data is visible in plaintext to the signaling medium unless Trystero's encryption option (a shared password) is used.
  - Sources: [Trystero GitHub](https://github.com/dmotz/trystero), [Trystero README v0.25.2](https://unpkg.com/trystero@0.25.2/README.md)
- **y-webrtc:** the public signaling defaults are unreliable. See section 2 for sources.

### Inferences
- Google Drive appDataFolder is the most practical option for a Vietnamese consumer audience, since nearly everyone has a Google account. Notes and caveats:
  - Implementation: about 100 lines of `fetch` against `https://www.googleapis.com/drive/v3` and `upload/drive/v3`, plus the GIS script tag `https://accounts.google.com/gsi/client`. No build step.
  - It needs a Google Cloud project and an OAuth client ID with the site's origin registered. That is static configuration, not a backend. Because the scope is non-sensitive, consent-screen verification should be light. Confirm this in the Cloud Console before launch.
  - Main UX cost: tokens expire after about 1 hour (the commonly documented lifetime; not confirmed on the page I read) with no refresh token. So "automatic" sync means: sync on open or resume while the token is still valid, otherwise show a "Đồng bộ" button that re-requests a token from a user tap. Once consent has been granted, the re-request is usually a quick popup without a consent screen.
  - Popups inside an installed iOS Home Screen web app have historically been fragile. Test the GIS popup in standalone mode on iOS 17, 18 and 26.
- Dropbox PKCE plus offline access is the only mainstream option that may allow truly background, re-auth-free sync from a static site. The refresh token would have to live in IndexedDB, which exposes it to XSS. Verify the client-id-only refresh before committing.
- A GitHub Gist with a user-pasted fine-grained personal token is the fastest to build, and the GitHub API is widely used from browsers. Downsides: asking non-developer users to create and paste a PAT is poor UX and a security footgun, since the token sits in localStorage. Acceptable for a personal or power-user mode only.
- CloudKit JS can reach iCloud from the web, but it needs an Apple Developer Program membership, container setup and Apple ID sign-in. It is iOS-centric and not clearly maintained. It is not worth it compared with Google Drive.
- WebRTC P2P with QR pairing (Trystero over Nostr, encrypted with a pairing secret shown as a QR code) is elegant and truly serverless, but it only syncs when both devices are online and the app is open at the same time. iOS suspends background PWAs. Good as a "sync now: open the app on both devices" feature, not as continuous sync. It also relies on public Nostr relays or trackers (third-party infrastructure) and on STUN, and it can fail behind symmetric NAT without a TURN server.
- Nostr relays as storage (publishing encrypted events) is possible but relays give no retention guarantees, so it is not suitable as the primary durable copy.
- End-to-end encryption: use `crypto.subtle` with PBKDF2 (600k iterations) or a random 256-bit key, then AES-GCM with a random 12-byte IV per write. Store `{v, salt, iv, ciphertext}`. Losing the passphrase means losing the data, so the UX must make that clear. Even without E2E, Drive appData is visible only to the app and the account owner, but E2E removes the provider from the trust set.
- Conflict handling for file-based transports: read the remote file, merge with the per-item LWW from section 2, then write back with a conditional request (Drive: compare `headRevisionId` or `modifiedTime`; Dropbox: `mode: update` with `rev`; Gist: no ETag precondition on PATCH, so re-read and merge). Debounce sync to run on change plus `visibilitychange`.

### Gaps
- The exact GIS access-token lifetime and GIS popup behavior inside iOS standalone PWAs (iOS 17, 18, 26) are not confirmed from primary sources.
- OneDrive (MSAL.js SPA with PKCE, special `approot` folder) was not researched. MSAL's SPA flow is known to issue 24-hour refresh tokens to browser apps, but this is unverified here.
- CORS support for the GitHub Gist API and the status of the PeerJS public cloud broker (0.peerjs.com) were not confirmed by any source.
- WebDAV from a browser needs the server to send CORS headers (Nextcloud does not by default). Not researched in depth.
- Whether Dropbox's `/oauth2/token` refresh succeeds with only `client_id` under PKCE is unresolved: the sources conflict.

## 4. File System Access API (showSaveFilePicker) with a synced folder (iCloud Drive, Google Drive desktop)

### Takeaway
Writing to a user-picked file inside a cloud-synced folder is a neat zero-backend sync for desktop Chrome and Edge only. Safari (including iOS) and Firefox do not support `showSaveFilePicker` or `showOpenFilePicker`, and both vendors oppose the API. So it cannot be the phone-side solution.

### Cited Findings
- `showSaveFilePicker` is supported in Chrome and Edge since 86 and Opera since 72. It is not supported in Firefox (through 151; Mozilla's position is negative) or Safari iOS (through 26.5; WebKit opposes it on security grounds). It is very unlikely to become Baseline. — [caniuse showSaveFilePicker](https://caniuse.com/mdn-api_window_showsavefilepicker), [web-features explorer: file-system-access](https://web-platform-dx.github.io/web-features-explorer/features/file-system-access), [Mozilla bug 1930240](https://bugzilla.mozilla.org/show_bug.cgi?id=1930240)
- Safari 26 added the File System WritableStream API. That applies to OPFS handles, not to the pickers. — [WebKit Bugzilla 231706](https://bugs.webkit.org/show_bug.cgi?id=231706)
- The fallback is the classic `<a download>` (save) and `<input type=file>` (open) pattern. — [web.dev: How to save a file](https://web.dev/articles/files/save-a-file)

### Inferences
- Possible hybrid design:
  - Desktop Chrome or Edge: "Liên kết file đồng bộ" stores a `FileSystemFileHandle` in IndexedDB (handles are serializable) and writes the merged JSON to e.g. `~/Google Drive/LichDeadline.json` on each change. Permission must be re-granted after a restart through `requestPermission` on a user gesture.
  - iPhone: open that file manually from the Files app through `<input type=file>` and merge, then export back with the Web Share API (see section 6) to "Save to Files". This is semi-manual, but it improves on today's flow because the import merges instead of overwriting.
- The File Handling API (`file_handlers` in the manifest, so the installed PWA opens .json or .ics files) is Chromium-desktop-only as far as I know. I did not verify this in this pass.

### Gaps
- Support for the File Handling API (`launchQueue`) and its status on Safari and Firefox was not verified.

## 5. Calendar interoperability: .ics export, subscribable ICS feed, Google Calendar import

### Takeaway
Exporting a .ics file (RFC 5545) from the client is easy and needs no backend. Use VEVENT, not VTODO: VEVENT has a 0-duration or all-day DTSTART at the deadline plus a VALARM. Mainstream calendar apps display VEVENTs, while VTODO support is inconsistent (and was unverified in this research). A subscribable live feed needs a stable public HTTPS URL that the calendar server fetches. That contradicts the no-backend and privacy goals, unless the feed is pushed to a static location such as a secret Gist raw URL, which is then public to anyone holding the link. Google Calendar refreshes subscribed feeds slowly (up to about 12 hours or more).

### Cited Findings
- Google Calendar can take up to 12 hours (and anecdotally longer) to refresh external ICS subscriptions. Users call it unreliable. Workarounds include Apps Script (GAS-ICS-Sync). — [Carly blog: Google Calendar ICS refresh rate](https://usecarly.com/blog/google-calendar-ics-refresh-rate/), [Google Calendar community thread](https://support.google.com/calendar/thread/954580?hl=en), [Simon Willison: GAS-ICS-Sync](https://simonwillison.net/2022/Jul/30/gas-ics-sync/)
- A "subscribe in Google Calendar" link can be built for any public ICS URL (`https://calendar.google.com/calendar/render?cid=webcal://...`). — [Simon Willison TIL](https://til.simonwillison.net/ics/google-calendar-ics-subscribe-link)
- Apple Calendar's refresh interval: one low-quality source says every 15 minutes (configurable). Unverified. — [Carly blog](https://usecarly.com/blog/google-calendar-ics-refresh-rate/)
- Discourse discussions show that putting a secret token in an ICS URL is the common pattern for "private" feeds. — [Discourse meta: authenticated ICS feeds](https://meta.discourse.org/t/authenticated-ics-feeds-for-private-calendar-events/393203/8)

### Inferences
- Export spec for each deadline:
  - `BEGIN:VEVENT`, `UID:<item-id>@lich-deadline`, `DTSTAMP`, `DTSTART` (with TZID=Asia/Ho_Chi_Minh, or UTC "Z"; all-day items use `VALUE=DATE`), `SUMMARY`, `DESCRIPTION`, `CATEGORIES` (labels), and `BEGIN:VALARM ACTION:DISPLAY TRIGGER:-PT1H END:VALARM`.
  - Keep lines CRLF-terminated, folded at 75 octets, and escape `,` `;` `\`.
  - Stable UIDs let re-imports update events instead of duplicating them in most clients. Behavior varies, so test Google and Apple.
- Delivery: on iOS, use the Web Share API with a `File` of type `text/calendar` (see section 6), or a `data:` or blob link. iOS Safari hands a .ics download to Calendar's "Add All" sheet.
- Live feed without your own backend: the app could PUT the ICS to a secret Gist or a Drive file and expose its public URL. However, Google Calendar fetches feeds from Google's servers, so the URL must be publicly reachable with no authentication. Anyone with the URL can read the plan, and Google's slow refresh weakens the "live" benefit. Recommend a one-shot .ics export plus re-export, and mark a subscribable feed as an optional, explicitly public feature.
- Importing from Google Calendar: either parse a user-provided .ics (Google offers export in Settings → Import & export, and a "Secret address in iCal format" per calendar), which is pure client-side parsing, or call the Google Calendar API (`calendar.readonly`, a sensitive scope that needs more verification than `drive.appdata`) with the same GIS token client. Fetching a user's secret iCal URL directly from the browser will probably fail on CORS, so asking the user to download and upload the file is more robust. These points are unverified inferences.

### Gaps
- VTODO support in Google Calendar and Apple Calendar was not confirmed by any source. My understanding is that Google Calendar ignores VTODO in imports and subscriptions, and that Apple Calendar does not show VTODO from subscribed calendars. Verify before relying on this.
- Whether Google Calendar honors VALARM from imported or subscribed ICS was not researched. It reportedly ignores imported alarms and applies the user's defaults (unverified).
- CORS headers on Google's secret iCal URLs were not verified.

## 6. Better share links: URL length limits, QR codes, Web Share API with files, encrypted paste services

### Takeaway
The current hash-encoded share link is a good design: the fragment never reaches a server. Its practical limit is set by Safari (about 80 K characters in commonly cited figures) and by messaging apps and QR codes, not by Chrome (about 2 MB). A QR code holds at most about 2.9 KB of binary data, so QR only works for small plans or as a pointer, for example to a sync pairing code. For large plans, share a file with `navigator.share({files})` (iOS Safari 14+, Chrome Android; not desktop Firefox) or an encrypted blob on a third-party store with the key in the URL fragment (the PrivateBin model).

### Cited Findings
- URL length:
  - Chrome accepts URLs up to about 2 MB (2,097,152 characters). Its omnibox displays only about 32 KB.
  - Safari: about 80,000 characters, according to multiple secondary sources.
  - Firefox: figures conflict (65,536 to 1 MB or more).
  - The HTTP spec defines no maximum.
  - No source gave a fragment-specific limit. All of these are secondary, Q&A-quality sources.
  - Sources: [Baeldung: max URL length](https://www.baeldung.com/cs/max-url-length), [GeeksforGeeks](https://www.geeksforgeeks.org/maximum-length-of-a-url-in-different-browsers), [nuqs docs: limits](https://nuqs.dev/docs/limits), [Microsoft IEInternals: URL Length Limits](https://learn.microsoft.com/en-us/archive/blogs/ieinternals/url-length-limits)
- Web Share API with files:
  - `navigator.canShare({files})` is supported on Safari iOS 14 through 26.6.
  - Firefox desktop: behind a flag. Firefox Android: the `files` parameter is not supported.
  - Chrome: 128 on desktop per web.dev's table. Edge: 93.
  - Requires HTTPS and a user gesture. Feature-detect with `canShare`.
  - Sources: [caniuse canShare data.files](https://caniuse.com/mdn-api_navigator_canshare_data_files_parameter), [web.dev: Web Share](https://web.dev/articles/web-share), [web.dev: How to share files](https://web.dev/patterns/files/share-files)

### Inferences
- Keep the hash link, and add:
  - A size check that warns above about 8 to 16 K characters. Chat apps (Zalo, Messenger) and link previews often truncate or mangle very long URLs. This is a practical estimate, not sourced.
  - A view-filtered share ("chỉ chia sẻ tuần này / nhãn X") to keep links short.
  - Optional AES-GCM encryption with the key in a second fragment part or a PIN, so the plaintext is not readable if the link leaks into chat logs or history.
- A QR code for "pair this phone with this PC" is an excellent use: encode only a short pairing secret or room ID (for Trystero) or nothing sensitive. This avoids sending the whole dataset through the QR. A no-build QR generator is available as small ESM libraries, such as `qrcode-generator` from a CDN.
- `navigator.share({files:[new File([json], 'lich-deadline.json', {type:'application/json'})]})` replaces the download step on iPhone and lets the user AirDrop the file, send it via Zalo, or save it to iCloud Drive. Fall back to `<a download>` on desktop.
- Encrypted pastebin-style sharing (encrypt client-side, upload the ciphertext to a public anonymous store, put the key in `#fragment`) needs a third-party store that allows anonymous CORS uploads. Candidates such as a PrivateBin instance's API, or an anonymous Gist (now probably requiring authentication), were not verified. It adds a dependency and a retention risk, so it is lower priority than file sharing.

### Gaps
- The exact maximum fragment length on Safari iOS 26, and the truncation thresholds in Zalo and Messenger, were not measured or sourced.
- I found no verified anonymous, CORS-enabled encrypted paste service that is suitable and stable in 2026.
