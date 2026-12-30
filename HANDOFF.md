# HANDOFF: La Peau by Chloe

Written 2026-12-30 by Muse (Amani's assistant) so another AI tool can pick up
where things stand. Read this whole file before changing anything.

## What this is

La Peau by Chloe is a hand-whipped shea butter brand (Charlotte / Matthews, NC)
founded by Chloe. Amani maintains the site and store. This repo is the store.

- Stack: Next.js 16 + React + Stripe, hosted on Azure Static Web Apps
  (hybrid Next.js: server API routes run on Azure, pages are static/SSR mix).
- Live URL: https://witty-cliff-0e1ad9910.8.azurestaticapps.net/
  (The real domain lapeaubychloe.com is NOT pointed at the site yet.)
- Repo: github.com/laurick12/la-peau-by-chloe. Amani's Windows clone is
  `C:\Users\lauricktamadi\Downloads\la-peau-by-chloe` (VS Code + PowerShell).
- Deploys: push to `main` triggers GitHub Actions CI plus the Azure Static
  Web Apps deploy workflow
  (`.github/workflows/azure-static-web-apps-witty-cliff-0e1ad9910.yml`).
  IMPORTANT: that workflow must keep `output_location: ""` (empty). It is the
  hybrid Next.js setting. `output_location: "build"` breaks every deploy.
  This already happened once on 2026-12-30 when the Azure app was recreated.

## Rules Amani set (do not break these)

1. **Never push to GitHub without his explicit approval.** Each approval
   covers that push/merge only. Preview branches are the vehicle for his
   review; `main` only after he approves the verified branch.
2. **Answer before implementing** on anything new: plan, options, a firm
   recommendation, then wait for his pick in his own words. He invites
   pushback and wants honest judgment with reasoning, not a menu and not
   blind compliance.
3. **Evidence first.** Show the tested artifact (screenshots, measured
   numbers) in the main answer. Never present invented figures as real.
   Label anything illustrative as Sample/Example.
4. **Plain language.** Exact PowerShell commands, exact clicks, one clear
   question at a time. Jargon stalls him.
5. **Mobile is the priority surface.** Most customers arrive on phones.
   Design and verify at 390px first.
6. **No AI-looking design.** No two-tone headlines with the last word in an
   accent color, no eyebrow pills, no pulsing green dots, no location/badge
   tabs above headlines. Single-color headlines. Page copy avoids em dashes.
   Reference for structure (not style): palmers.com.

## Current state (2026-12-30)

### Live and working
- Storefront, product pages, cart, checkout page.
- Payment choices at checkout: card (Stripe embedded PaymentElement, customer
  never leaves the site), Cash App ($LaPeauByChloe), Zelle
  (payments@lapeaubychloe.com). Manual orders are held 24h awaiting payment.
- Fulfillment: standard shipping (free over $75; ships 1-2 business days,
  then 2-5 days USPS), Charlotte local delivery ($5-$10 by ZIP, 1-3 business
  days), Matthews pickup (usually ready 1-2 business days).
- Returning-customer prefill (merged to main 2026-12-30, verified live):
  after a completed order, contact/address details are remembered on the
  customer's device and prefilled next checkout with a "Welcome back" note
  and a Clear button. Decision: NO customer login/accounts, ever, unless
  Amani reverses it. Returning customers are handled by device prefill plus
  Stripe Link/wallets.
- Images: pre-sized WebP variants served as static files (no Next.js image
  optimizer in production; it was slow). `/images/*` has a 1-year immutable
  cache header via `staticwebapp.config.json`, so RENAME a file when
  replacing a photo or customers keep the old cached one. Pipeline:
  `scripts/generate-webp.py`, notes in `docs/image-pipeline.md`.
- Founder photo is generated hands-only whipping (no fabricated face),
  to be replaced by a real photo of Chloe when available.

### Broken right now (production)
- **Card checkout fails.** On 2026-12-30 Amani deleted the old Azure app
  (ambitious-plant) and created the current one (witty-cliff). App settings
  did not carry over. The publishable key is in the client bundle so the
  card option shows, but `STRIPE_SECRET_KEY` is missing server-side, so
  `POST /api/checkout` with card returns 503 "Card payments are not
  configured yet." Cash App/Zelle still complete, but see next point.
- **Orders are stored nowhere Chloe can see.** `notifyNewOrder`
  (`lib/orders.ts`) only POSTs the order JSON to `ORDER_WEBHOOK_URL` if set,
  otherwise it just logs. That setting also did not carry to the new app.
  Card orders are visible in the Stripe dashboard (items/address in
  PaymentIntent metadata + shipping). Cash App/Zelle orders exist nowhere
  visible: the customer gets instructions and an order number, Chloe's first
  sign would be money arriving with a memo code and no address. This is the
  most urgent fix after the Stripe key.

### Built but not live
- **Subscription** on branch `preview/subscription`, commit `0434027`,
  NOT pushed, NOT merged. Approved shape: at checkout, card payers choose
  one-time vs "Subscribe and save 10%, every 2 months. Pause, skip or cancel
  anytime." Whole order recurs. Cash App/Zelle: no subscription option
  (card only, enforced in UI and server). 10% off products subtotal each
  cycle, delivery fee each cycle, free-shipping $75 threshold judged on the
  discounted subtotal, all delivery methods allowed. First order charges
  immediately, card saved for renewals, management via Stripe Customer
  Portal (no accounts). Renewals notify through `notifyNewOrder` via the
  `invoice.paid` webhook handler on that branch.
  Verified locally: typecheck, production build, API boundary tests,
  18/18 mobile checkout assertions with screenshots.
  NOT proven against real Stripe: subscription creation, card saving,
  renewal firing, portal behavior. Needs Stripe test-mode keys and a
  simulated renewal before merge.
- **Order sheet script** (Google Apps Script) written and tested locally
  with sample payloads, not deployed. It receives the `notifyNewOrder`
  POST, appends a row to a Google Sheet (Orders tab, status dropdown for
  Chloe), and emails the full order. Amani's decision: one Google Sheet for
  every order including card, instead of another tool for Chloe; move to a
  real database later. An owner portal with label printing was discussed
  and deferred until order volume justifies it; labels via Pirate Ship
  (free) in the meantime. NOTE: the script and its setup doc currently live
  outside this repo, in Muse's workspace at
  `workspace/proactivity/2026-12-30-afternoon/` (`la-peau-order-sheet.gs`,
  `order-sheet-setup.md`). If you do not have them, rewrite from this spec:
  `doPost` verifies a shared-secret token, normalizes the three payload
  shapes below, appends one row, sends an alert email. The site side still
  needs the shared-secret token added to the `notifyNewOrder` POST.

## Order notification payloads (what notifyNewOrder sends)

- Cash App/Zelle, at placement: full order object: `orderId`, `createdAt`,
  `customer {name,email,phone}`, `fulfillment {method,label,address}`,
  `paymentMethod`, `items` (priced lines), `totals`, `notes`,
  `status: "awaiting_manual_payment"`.
- Card one-time, from Stripe webhook `payment_intent.succeeded`:
  `orderId`, `status: "paid"`, `paymentMethod: "card"`, `amountCents`,
  `email`, metadata (`customer_name`, `customer_phone`, `fulfillment`
  label, `items` summary string, `notes`), `shipping {name,phone,address}`,
  `stripePaymentIntent`.
- Subscription first order and renewals, from webhook `invoice.paid`
  (preview branch only): as card, plus `subscription: true`,
  `subscriptionEvent: "first_order" | "renewal"`, `stripeSubscription`,
  `stripeInvoice`, `nextRenewalAt`.

## Task list: what only Amani can do or decide

### Do now (unblocks card payments)
- [ ] Azure app settings, one visit: portal, witty-cliff Static Web App,
  Settings, Environment variables. Add and Save:
  `STRIPE_SECRET_KEY` (Stripe, Developers, API keys, `sk_live_...`),
  `STRIPE_WEBHOOK_SECRET` (Stripe, Developers, Webhooks, `whsec_...`),
  and `ORDER_WEBHOOK_URL` once the sheet script is deployed (same screen).
- [ ] Stripe webhook endpoint: Developers, Webhooks, change URL to
  `https://witty-cliff-0e1ad9910.8.azurestaticapps.net/api/webhooks/stripe`
  (it still points at the deleted app) and add the `invoice.paid` event.
- [ ] Stripe payment options: Settings, Payments, Payment methods: turn on
  Link, Apple Pay, Google Pay (live mode); register the checkout domain
  under the same Payments settings or wallets silently won't show.

### Order sheet
- [ ] Create the Google Sheet (his account or Chloe's), share with Chloe.
  Decide which email(s) get order alerts.
- [ ] Attach the Apps Script (Extensions, Apps Script, paste, Deploy as web
  app), copy the script URL, put it in Azure as `ORDER_WEBHOOK_URL`.

### Subscriptions
- [ ] Decide: push `preview/subscription` for his review, or merge.
  Recommendation on record: preview review + test-mode proof first.
- [ ] Stripe test-mode keys for end-to-end renewal simulation.
- [ ] Activate Customer Portal: Stripe settings, Billing, Customer portal,
  allow pause/skip/cancel and card updates.
- [ ] Merge approval after review and test proof.

### Stripe access (proposed, awaiting his pick)
Amani asked if he can give the assistant Stripe access to do the Stripe
tasks. Proposed path: a **restricted API key** (never his password, never
the full secret key), handed over through secure entry, revocable anytime.
Permissions to grant Write: Webhook Endpoints, Billing Portal
Configurations, Payment Method Domains. A second test-mode restricted key
with Customers + Subscriptions Write covers renewal simulation. With it the
assistant can fix the webhook, activate the portal, register the domain,
and verify. Link/wallet toggles are partly dashboard-only and may still
need his clicks. Azure settings remain his clicks regardless.

### Answers still needed from Amani
- Roughly how many orders a week Chloe does, and whether she loses track.
- Whether the old Azure app had an `ORDER_WEBHOOK_URL` set.
- Which email gets order alerts.

### Later, when ready
- Point lapeaubychloe.com at the Azure app (DNS walkthrough offered).
- Pirate Ship account for free shipping labels.
- Real photo of Chloe for the founder image.
- Palmer's-style "which butter is right for you" comparison table and
  reviews front and center (awaiting his go-ahead since Nov 2026).
- Owner portal with label printing, only when volume justifies it.
- Move order storage from the Google Sheet to a database (Firestore was the
  earlier candidate; Amani uses it on another project).

## Key files

- `app/checkout/page.tsx` checkout UI (contact, delivery, payment, prefill,
  subscription choice on preview branch)
- `app/api/checkout/route.ts` order intake; re-prices everything server-side;
  card creates PaymentIntent (or Subscription on preview branch)
- `app/api/webhooks/stripe/route.ts` payment success notifications
- `lib/order.ts` pricing, totals, fulfillment rules, subscription constants
- `lib/orders.ts` `notifyNewOrder` (webhook POST + log)
- `lib/remembered-customer.ts` device prefill storage
- `lib/stripe.ts` Stripe client from `STRIPE_SECRET_KEY`
- `data/products.ts` catalog (slugs, sizes 4/8/16 oz, prices in cents)
- `config/fulfillment.ts`, `config/site.ts` delivery and payment config
- `staticwebapp.config.json` cache headers (do not remove the image rule)
- `docs/image-pipeline.md` how images are generated and served

## Environment variables (names only, values live in Azure app settings)

Server: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ORDER_WEBHOOK_URL`.
Client (build-time, `NEXT_PUBLIC_`): `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`,
`NEXT_PUBLIC_CASHAPP_CASHTAG`, `NEXT_PUBLIC_ZELLE_RECIPIENT`,
`NEXT_PUBLIC_ZELLE_NAME`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_IMAGE_EXT`.
See `.env.example`. Never commit real secret values to this repo.

## Working on the code

- Install: `npm install`. Dev: `npm run dev` (http://localhost:3000).
  Typecheck: `npx tsc --noEmit`. Production build: `npm run build`.
  All three must pass before anything is called done.
- Verify checkout changes on a 390px mobile viewport with screenshots.
  Do not place real orders against production to test. Card intent creation
  without payment is harmless; manual-payment orders notify as real orders.
- Branch naming so far: `preview/<topic>`. Commit messages: plain summary
  of what and why. Merge to main only on Amani's explicit approval, then
  verify the Azure deploy and the live site before reporting success.
- GitHub workflow files: some assistant tokens lack the `workflow` scope and
  cannot push changes under `.github/workflows/`. If a push is rejected for
  that reason, give Amani the exact one-line edit for the GitHub web editor
  instead of retrying.

## Decisions already made (do not relitigate without Amani)

- Stay on Azure Static Web Apps for production (considered Firebase;
  rejected for cost/setup; Firestore can be called from Azure later).
- Embedded Stripe checkout on the site's own page, not hosted Checkout
  (hosted would break custom fulfillment and Cash App/Zelle alongside card).
- No customer accounts/login. Prefill + Stripe Link/wallets instead.
- Subscription: 10% off, every 2 months, card only.
- Order visibility: Google Sheet now, database later, portal deferred.
- Labels: Pirate Ship, not a built-in label integration, for now.
