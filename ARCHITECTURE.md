# De-Ade Architecture: Where to Find Anything

Static single-page PWA for UniAbuja campus market, Pulse events, Study Hub and campus map.
No build step. Native ES modules loaded from `index.html` (`<script type="module" src="./js/app.js">`).

## Layout

```
index.html          thin HTML shell only (head, header, drawer, mainStage, bottomNav, modal, toast, splash)
manifest.json       PWA manifest (keep root icon paths valid)
sw.js               service worker (cache de-ade-pwa-v27-16, network-first for same-origin)
icon.jpg            app icon and OG image
icon-a.png          large PWA icon
icon-a-192.png      small PWA icon
wallpaper.jpg       3D wallpaper background image
De-Ade.apk          Android TWA build linked from the install screen
ARCHITECTURE.md     this file
css/                7 stylesheet files (see CSS map below)
js/                 10 core / entry modules
js/modules/         8 feature modules
Other/              original backups, keystore and signing files (ignored by git and .vercelignore; never deployed)
```

## Core JS map

| I want to change... | Open this file |
|---|---|
| App boot, deep links (`?store=`, `?product=`, `?onboard=`, `?tour=`, `?loc=`), PWA registration, legacy localStorage migration | `js/app.js` |
| Any `data-act` action, global click/input/change/keydown/touch/scroll/popstate listeners | `js/events.js` |
| `renderStage()` router, tabs, top/bottom nav, drawer, modal shell (`openModal`/`closeModal`), theme/sound/wallpaper/preview toggles, help FAB | `js/ui.js` |
| Central `state` object, `persist()`, `flushPersist()`, account state sync/restore, UI state save/restore, `likeCountFor`, `setBootPersistBlocked` | `js/state.js` |
| Supabase push/pull, storage upload/delete, cloud merge rules, `normalizeVendorsList` | `js/cloud.js` |
| App version, fees, product limits, WhatsApp order number, support email, Supabase/EmailJS config, categories, landmarks, tour steps, page help | `js/config.js` |
| Demo / seed stores, products, events, ads, PDFs, CBT quizzes, default tutor profile, default slides/notices/polls | `js/seeds.js` |
| DOM helpers, sanitizers, currency, WhatsApp links, `Sound`, `toast`, push banner, `deviceNotify`, `addNotification`, `fmtDuration`, `zoneOptions` | `js/utils.js` |
| Password digests, role signatures, privileged login table, role and visibility guards, low-PII sign up (email or phone), 8+ char password rules, verification modal, sign in/out, forgot password OTP, profile edit, delete account | `js/auth.js` |
| Anonymous diagnostics collection, admin diagnostics dashboard, CSV/JSON export, prune | `js/analytics.js` |

## Feature modules (`js/modules/`)

| Feature | File |
|---|---|
| Market grid, search and filters, product cards, homepage rolling ads carousel | `js/modules/market.js` |
| Product detail modal, media carousel, colours/variants and per-colour prices, likes, reviews, product report, post product/store reviews | `js/modules/market.js` |
| Direct WhatsApp order, add to cart, cart modal, checkout, store profile modal, follow store | `js/modules/market.js` |
| Vendor studio, create store, publish product, media arranger, stock toggle, discounts, withdraw product, edit/delete store, vendor alerts, run ad form, AI photo helper, GPS address confirm | `js/modules/vendor.js` |
| Pulse events feed, Director of Academics partnership banner, sticky Create Event bar, event cards, event detail, create/edit/delete event, volunteers, reminders | `js/modules/pulse.js` |
| Official Hub page, spotlight ticker, spotlight creator/page, official circulars, campus polls, volunteers modal (Campus Rights hidden at launch) | `js/modules/pulse.js` |
| Study Hub, Campus Tutorials upcoming card, Private Tutor Setup Studio (bio, specialty, venue, courses, YouTube links, packages, Publish Live toggle), CBT engine and creator, study reminders, PDF bank, PDF donate/edit/delete/read, offline vault | `js/modules/study.js` |
| Campus map, Leaflet init, pins, landmarks, GPS detect, pin stall, live location sharing, Keke coming-soon and waitlist | `js/modules/map.js` |
| Direct bank transfer primary payment flow with DEADE reference codes, copy/WhatsApp/Gmail proof actions, optional hosted payment link, separate Opay/Kuda accounts, Paystack optional, purchase grants, payments hub, pending approvals, donations, auth-gated receipt generator, `myAdsList` | `js/modules/payments.js` |
| Admin moderation page, admin edit product/store/user, Approve Staff for pending staff registrations, admin insights modal, email broadcast studio, promote user, wipe demo data | `js/modules/admin.js` |
| Notifications modal, push test, app tour, vendor onboarding, trust and safety, about, terms/privacy, settings, install modal, QR code, one-tap install, image cropper, template picker | `js/modules/modals.js` |

## CSS map

| File | Contains |
|---|---|
| `css/tokens.css` | `:root` dark/light CSS variables, reset, base typography, scrollbars |
| `css/layout.css` | Top bar, nav tabs, bottom nav, drawer, FABs, modal shell, toast, push banner, settings rows, badges, auth page, splash screen, shared helpers, 3D wallpaper |
| `css/market.css` | Search/filter bar, product grid, product cards, ads carousel, product detail modal, 1024px layout breakpoints |
| `css/store.css` | Store profile hero, media arranger, variant chips, vendor inventory controls, upload AI helper, cropper, template picker |
| `css/pulse.css` | Pulse shell, SUG hero, strip/ticker, spotlight, polls, SUG light-mode overrides |
| `css/study-map.css` | Study 4-box grid, CBT option buttons, volunteer box, Leaflet map and custom pins |
| `css/admin.css` | Admin stat chips, diagnostics dashboard KPIs, bar charts and error rows |

## Common lookup requests

| Request | Where to look |
|---|---|
| Fix Donate bank numbers | `js/modules/payments.js` (`openDonate`, `payBank`, `openPaymentsHub`) plus default `payConfig.bankName/bankAccount/bankHolder` in `js/state.js` |
| Hide Receipt Generator | Drawer entry in `js/ui.js` (`buildDrawer`, item `["receipt", ...]`) and `openReceipt` in `js/modules/payments.js` |
| Fix raw icon code | Search `js/` for `&quot;ph-` (escaped icon classes inside template strings) |
| Change prices, fees, free limits, WhatsApp number, support email | `js/config.js` |
| Apply for Verification / Verify My Business modal and Gmail verification draft | `js/auth.js` (`openVerificationModal`, `sendVerificationMail`) |
| Approve a pending Staff / Lecturer account | `js/modules/admin.js` (`approveStaffUser`), Admin Console -> Users tab -> Approve Staff |
| Private Tutor Setup Studio / Publish Live toggle | `js/modules/study.js` (`openTutorEdit`, `saveTutor`) and `state.tutorProfile` in `js/state.js` |
| Edit Opay/Kuda accounts or hosted payment link | `js/modules/payments.js` (`openPaymentsHub`, `savePayKeys`); defaults in `js/state.js` |
| Hide/show map landmarks | `js/config.js` (`LANDMARKS` `verified` flag); filter in `js/modules/map.js` (`mapVisible`) |
| Restore or edit read-only Example market listings | `js/seeds.js` (`seedVendors`, `seedAds`), sanitize/ensure in `js/state.js` (`ensureExampleMarketData`) and `js/cloud.js`, Example UI rules in `js/modules/market.js` and `js/modules/map.js` |
| Hide/unhide Vendor Receipt Generator | Drawer removed in `js/ui.js`; `openReceipt` requires auth in `js/modules/payments.js` |
| Change demo products, stores, events, PDFs, quiz questions | `js/seeds.js` |
| Change Supabase or EmailJS endpoint keys | `js/config.js` (`SUPABASE_CONFIG`, `EMAILJS_DEFAULTS`); payment/EmailJS runtime config lives in `state.payConfig` |
| Change login, signup, reset password or role permissions | `js/auth.js` |
| Change analytics dashboard metrics or exports | `js/analytics.js` |
| Find a button action (`data-act="foo"`) | `js/events.js` (`switch (a)`), markup is in `js/ui.js` or the relevant `js/modules/*.js` file |
| Add a new tab or page | `js/ui.js` (`TABS`, `visibleTabs`, `switchTab`, `renderStage`) plus a renderer in the matching feature module and CSS |
| Change modal open/close animation or toast position | `css/layout.css` |
| Change theme colours | `css/tokens.css` |
| Update service worker cache | `sw.js` (`CACHE_NAME`) |

## Invariants to preserve

- Never rename Supabase tables `deade_stores` or `deade_analytics`, and never change legacy localStorage keys in `migrate()`.
- Keep `icon.jpg`, `manifest.json` and `sw.js` at the root, or update every reference consistently.
- `Other/` contains keystores, passwords and old backups. It is excluded by `.vercelignore` and `.gitignore`; never commit or deploy it.
- The app has no build step. Do not add a bundler or package.json dependency for the runtime.
- `sw.js` stays network-first so new CSS and JS files cache on load; bump `CACHE_NAME` when shipping asset changes (launch v28.0 uses `de-ade-pwa-v28-0`).
- Privileged accounts are digest-only in `PRIVILEGED_DIGEST_TABLE` (`js/auth.js`); never store plain-text passwords in the repo.
- `staff_pending` accounts have no staff privileges until an admin approves them.
- Cross-module mutable bindings are accessed through helpers (`setAdsUserPaused`, `setLeafletMap`, `stopCbtTimer`, `flushPendingCrop`, `setBootPersistBlocked`) because ES module imports are read-only.
