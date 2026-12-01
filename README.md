# Kroma: learn CamBill integration step by step

A small online store (Next.js 16) that takes payments with [CamBill](https://docs.cambill.cubis.tech/docs) (Bakong KHQR). It shows **three ways** to integrate, side by side, so you can copy the one that fits your platform.

| | A. CamBill Widget | B. Intent, new window | C. Intent, KHQR card |
|---|---|---|---|
| Payment screen | CamBill's widget | CamBill's page in a new window | CamBill's KHQR card in your dialog |
| Effort | Lowest | Low | Most code, most control |
| Browser receives | `id`, `client_secret` | selected intent fields | selected intent fields |
| Closes itself after payment | yes | **no**, the payer closes it | yes |
| Confirmation | your server checks the status | same | same |
| Webhook | optional here, recommended in production | same | same |
| Extra setup | allow your site's origin | allow popups (a link is the fallback) | none |

## Contents

1. [How it works](#1-how-it-works)
2. [Create your CamBill test account](#2-create-your-cambill-test-account)
3. [Run the project](#3-run-the-project)
4. [Method A: the widget](#4-method-a-the-widget)
5. [Methods B and C: payment intent and polling](#5-methods-b-and-c-payment-intent-and-polling)
6. [Test a payment](#6-test-a-payment)
7. [Optional: webhook](#7-optional-webhook)
8. [Integrate your own platform](#8-integrate-your-own-platform)
9. [Go live](#9-go-live)
10. [Troubleshooting](#10-troubleshooting)

## 1. How it works

Three rules apply to every payment integration:

1. **The server decides the amount.** The browser sends product ids and quantities only.
2. **The API key stays on the server.** The browser never sees it.
3. **The browser never decides that an order is paid.** Your server asks CamBill, or CamBill tells your server.

Amounts are integers in the minor unit: `1500` means $15.00.

### Method A: widget

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Your server
  participant C as CamBill
  B->>S: POST /api/cambill/checkout {orderId, items, customer}
  S->>C: create payment intent
  S-->>B: {id, client_secret}
  B->>C: widget shows the checkout, payer pays
  C-->>B: onSuccess (a hint only)
  loop until succeeded or expired
    B->>S: GET /api/cambill/payment-intent/{id}
    S->>C: status
  end
```

### Methods B and C: payment intent and polling

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Your server
  participant C as CamBill
  B->>S: POST /api/cambill/payment-intent {orderId, items, customer}
  S->>C: create payment intent
  S-->>B: {id, qr_string, qr_expires_at, payment_link, ...}
  Note over B: B opens payment_link in a new window, C shows the KHQR card
  loop every 3 s until succeeded or expired
    B->>S: GET /api/cambill/payment-intent/{id}
    S->>C: status (then retrieve when succeeded)
    S-->>B: {status}
  end
  B->>B: show thank-you (C also closes its dialog)
```

## 2. Create your CamBill test account

You need Node.js 20+ or [Bun](https://bun.sh).

1. Sign up at <https://cambill.cubis.tech> and create a business.
2. Open **Connectors → Bakong KHQR**, add your Bakong account ID and turn it on for **test mode**. Without it, payment intents have no `qr_string`.
3. Open **API & webhooks** and copy your test key (`khpay_test_…`).

## 3. Run the project

```bash
cp .env.example .env      # then put your test key in CAMBILL_API_KEY
bun install               # or: npm install
bun dev                   # or: npm run dev
```

Open <http://localhost:3000>. Restart the dev server after you change `.env`.

Add a product to the cart, press **Checkout**, enter your name and phone (address is optional), then pick a payment method.

Never commit `.env`. It is already in `.gitignore`.

## 4. Method A: the widget

**Dashboard setting:** under **Checkout → Embed on your site**, add each origin that shows the widget, one per line (for example `https://shop.example.com`). `http://localhost:*` works for development.

**Step 1. Server route** ([app/api/cambill/checkout/route.ts](app/api/cambill/checkout/route.ts)). `checkout()` creates the intent and returns only `{ id, client_secret }`. It reads `CAMBILL_API_KEY`.

```ts
import { checkout } from "@cubis/cambill/next" // also /remix, /tanstack-start, /server

export const POST = checkout(async (request) =>
  buildOrder(await request.json().catch(() => null))
)
```

**Step 2. Price the order** ([lib/checkout.ts](lib/checkout.ts)). `buildOrder` validates the input, calculates the total from your catalogue and returns:

```ts
{ amount: 1500, currency: "USD", external_id: orderId, description, metadata }
```

`external_id` is **your** order id (this project keeps it within 30 characters). Creating again with the same `external_id` returns the same intent. A different amount or currency returns `409`. That is why the checkout page makes a new id only when the cart or billing details change, or after a payment ends.

**Step 3. Open the widget** ([app/checkout/checkout-form.tsx](app/checkout/checkout-form.tsx)):

```tsx
const widget = useCamBillCheckout() // from "@cubis/cambill/react"

widget.open({
  endpoint: "/api/cambill/checkout", // the widget POSTs `body` here
  body: { orderId, items, customer },
  onSuccess: ({ id }) => { /* a hint: now confirm on your server */ },
})
```

Prefer it inline? Use `<CamBillCheckout endpoint="…" body={…} />`. There are also `/vue`, `/svelte` and `/widget` (plain JavaScript) packages. If your site sets a Content Security Policy, allow `frame-src https://cambill.cubis.tech`, plus `script-src` for the widget loader.

## 5. Methods B and C: payment intent and polling

**Step 1. Create** ([app/api/cambill/payment-intent/route.ts](app/api/cambill/payment-intent/route.ts)):

```ts
const intent = await new CamBill({ apiKey }).paymentIntents.create(buildOrder(body))
```

Send the page only the fields it needs.

**Step 2. Show the payment** ([app/checkout/intent-pay.tsx](app/checkout/intent-pay.tsx)). B and C share steps 1, 3 and 4. Only this screen differs.

#### Method B: CamBill's checkout in a new window

1. Call `window.open("about:blank", …)` **inside the click**, before any `await`. Opening it after a request gets blocked as a popup.
2. After creating the intent, call `popup.location.replace(intent.payment_link)`. If creating fails, close the blank window.
3. Keep polling in the shop tab. When the payment is final, the shop updates.

**Your page cannot close this window.** CamBill's page sends `Cross-Origin-Opener-Policy: same-origin-allow-popups` (observed while building this example), which cuts your page's link to it: `popup.close()` does nothing. The payer closes it. If the browser blocks the popup, the **Open the window again** link still works.

To have the payer return automatically, redirect in the same tab instead and pass `success_url` and `cancel_url` on create. They must be https (so not plain `localhost`) and their origin must be allowed in Checkout settings. The payer returns with `?payment_intent=…`: check the status on your server before fulfilling. This project does not implement that redirect.

#### Method C: the standard KHQR card

When the intent has a `qr_string`, show CamBill's [standard KHQR card](https://docs.cambill.cubis.tech/docs/khqr) (needs `@cubis/cambill` 0.6.0 or later):

```tsx
import { KhqrCard } from "@cubis/cambill/react" // also /vue and /svelte

<KhqrCard qrString={intent.qr_string} width={260} onError={() => setFailed(true)} />
```

- The card shows the merchant, amount and currency read from the QR payload. Card width defaults to 300; height is 1.5 times the width.
- **The card does not show the expiry.** The QR lasts 5 minutes: show your own timer from `qr_expires_at` and never leave an expired QR on screen. Create again with the same `external_id` for a fresh one.
- No API key is needed. Not using React? `khqrImageUrl(qrString)` gives the image address, `renderKhqr(qrString)` downloads it, or call it directly: `<img src="https://cambill.cubis.tech/v1/khqr?qr_string=URL_ENCODED_PAYLOAD">`.
- The payload (receiving account and amount) is part of the image URL, so it can appear in browser or proxy logs. The endpoint is limited to 120 requests per minute per client address.
- With a Content Security Policy, allow `https://cambill.cubis.tech` in `img-src`.
- Showing the card does not watch for payment: polling or the webhook does that.

**The "payment done" callback** for all methods is `finish()` in [app/checkout/checkout-form.tsx](app/checkout/checkout-form.tsx). It runs when your server reports `succeeded` or `expired`. Put your own browser logic there. Fulfilment belongs on the server, in `markPaid`.

**Step 3. Check the status** ([app/api/cambill/payment-intent/[id]/route.ts](app/api/cambill/payment-intent/%5Bid%5D/route.ts)):

```ts
let { status } = await client.paymentIntents.status(id) // cheap, made for polling
if (status === "succeeded") {
  const intent = await client.paymentIntents.retrieve(id) // verify before fulfilling
  if (intent.status === "succeeded") markPaid(intent.external_id)
}
```

Statuses are `requires_payment_method`, `succeeded` and `expired`.

**Step 4. Poll politely** ([app/checkout/use-payment-status.ts](app/checkout/use-payment-status.ts)):

- Wait for each request to finish before scheduling the next one.
- Stop on `succeeded` or `expired`, and when the page closes.
- Slow down after errors. The status endpoint allows 600 requests per minute per business (other reads share 100 per minute). On `429`, respect `Retry-After`. This demo simply doubles its delay, up to 30 s; honor the header in your own platform.
- The 3 second interval is this project's choice. CamBill's docs do not set one.

> **Important:** CamBill's SDK notes that `status()` does not ask the bank and says to trust the webhook. Polling is good for updating the screen. For live payments, also set up the webhook.

**Limit of polling:** it runs only while the page is open. If the payer closes the tab after paying, only the webhook (or your own server-side job) will mark the order paid.

## 6. Test a payment

With a `khpay_test_…` key no real money moves.

- **Method A:** press **Pay**, then **Simulate payment** in the test checkout.
- **Method B:** press **Pay**, then **Simulate payment** in the new window. The shop shows the thank-you screen within a few seconds. Close the CamBill window yourself.
- **Method C:** press **Pay** and the KHQR card appears. Press **Open CamBill page (test: simulate)**, then **Simulate payment**. Back on the shop tab, the dialog closes by itself. Close the CamBill tab yourself.

In every case the server terminal prints `Order … paid`.

Run the project checks:

```bash
bun test          # server-side order validation
bun run typecheck
bun run lint
bun run build
```

## 7. Optional: webhook

The shop works without a webhook. Add one so CamBill can tell your server about payments even when no browser is open.

1. Make your local server reachable over public HTTPS. CamBill's docs do not cover local testing. As general advice, use a tunnel such as `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`, or deploy the app. A tunnel exposes your dev server to the internet, so stop it when you finish.
2. In the dashboard, open **API & webhooks** and set the endpoint to `https://your-site/api/cambill/webhook`.
3. Copy the signing secret (`whsec_…`) into `.env` as `CAMBILL_WEBHOOK_SECRET` and restart.
4. Simulate a payment and check the delivery list on the same dashboard page.

The code is [app/api/cambill/webhook/route.ts](app/api/cambill/webhook/route.ts):

```ts
export const POST = webhook({
  "payment_intent.succeeded": (event) => markPaid(event.data.external_id ?? ""),
})
```

`webhook()` verifies the `X-Cambill-Signature` header against the raw body (old timestamps are refused), answers `400` for a bad signature, and answers `500` if your handler throws, so CamBill retries. Events can repeat or arrive out of order, so **handlers must be idempotent**. `payment_intent.expired` is also available. Not using Next.js? Call `constructEvent({ payload: rawBody, signature, secret })` from `@cubis/cambill`.

## 8. Integrate your own platform

### Project map

| File | What it does |
|---|---|
| `lib/products.ts` | Catalogue and prices |
| `lib/checkout.ts` | Validate input, price the order (**start here**) |
| `lib/orders.ts` | Order store and `markPaid` (replace with your database) |
| `lib/cambill.ts` | Server-side CamBill client and safe errors |
| `lib/use-shop.ts` | Cart and checkout state in the browser |
| `app/api/cambill/checkout` | Method A route |
| `app/api/cambill/payment-intent` | Methods B and C create route, and the status route for all methods |
| `app/api/cambill/webhook` | Optional webhook |
| `app/checkout/` | Checkout page, all three payment methods |
| `app/shop.tsx` | Storefront and cart |

### Not using JavaScript?

The same flow works over HTTP from any language. Base URL `https://cambill.cubis.tech`, authentication header `X-API-Key`.

```bash
# Create (idempotent on external_id)
curl -X POST https://cambill.cubis.tech/v1/payment-intents \
  -H "X-API-Key: $CAMBILL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"amount":1500,"currency":"USD","external_id":"order-1001"}'

# Poll
curl https://cambill.cubis.tech/v1/payment-intents/$ID/status \
  -H "X-API-Key: $CAMBILL_API_KEY"

# Verify before fulfilling
curl https://cambill.cubis.tech/v1/payment-intents/$ID \
  -H "X-API-Key: $CAMBILL_API_KEY"
```

Useful create fields: `expires_in` (minutes, 5 to 43200), `description`, `metadata` (a string), `success_url` and `cancel_url` (https only; their origin must be allowed in Checkout settings).

### Checklist

- [ ] Replace the in-memory store with a database. Orders here are lost on restart and are not shared between server instances.
- [ ] Calculate every amount on the server.
- [ ] Before fulfilling, check that the paid intent's `external_id`, amount and currency match your order.
- [ ] Make `markPaid` safe to run twice, including with concurrent calls.
- [ ] Add rate limiting and tie the status route to the signed-in user or order. This demo has no accounts, so anyone with an intent id can read its status.
- [ ] Protect the customer's name, phone and address. This demo also sends them to CamBill as `metadata` to show how that field works; send only what you need.

## 9. Go live

1. Connect Bakong KHQR (or ABA) for **live** mode under **Connectors**.
2. Use your `khpay_live_…` key as a server environment variable.
3. Set the production webhook URL and its secret.
4. Add your production origin under **Checkout → Embed on your site**.
5. Complete the [checklist](#checklist) above, then make a small real payment and confirm the order is marked paid.

See CamBill's [going-live guide](https://docs.cambill.cubis.tech/docs/production).

## 10. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `Payment service error` | Check `CAMBILL_API_KEY`, restart the dev server, read the server terminal |
| Widget frame is blank or blocked | The page's origin, **including the port**, must be listed under **Checkout → Embed on your site**. If you listed only `http://localhost:3000` and Next.js started on another port, add `http://localhost:*` |
| Order rejected because of `external_id` | Keep it within 30 characters (a full UUID is too long) |
| `409` on create | The same `external_id` was reused with another amount or currency |
| New window does not open | The browser blocked the popup. Use **Open the window again**, or allow popups |
| KHQR card does not load | Check your CSP `img-src`; the card endpoint also returns `400` for an invalid payload and `429` when rate limited |
| No `qr_string` | Turn on **Connectors → Bakong KHQR** for your mode |
| Status stays `requires_payment_method` | The payment is not confirmed yet. `status()` does not ask the bank; set up the webhook |
| Webhook returns `500` | `CAMBILL_WEBHOOK_SECRET` is missing, or your handler threw |
| Webhook returns `400` | Wrong secret, or the body was changed before verification |

## Links

- [CamBill docs](https://docs.cambill.cubis.tech/docs)
- [Frameworks](https://docs.cambill.cubis.tech/docs/frameworks) · [Widget](https://docs.cambill.cubis.tech/docs/widget) · [Webhooks](https://docs.cambill.cubis.tech/docs/webhooks)
- [`@cubis/cambill` on npm](https://www.npmjs.com/package/@cubis/cambill)
