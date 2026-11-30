// OPTIONAL. The shop works without it, but a webhook still confirms the order when
// the payer closes the tab, so set it up for production (see README).
// Without CAMBILL_WEBHOOK_SECRET this route refuses every request.
import { webhook } from "@cubis/cambill/next"
import { markPaid } from "@/lib/orders"

export const POST = webhook({
  "payment_intent.succeeded": (event) => markPaid(event.data.external_id ?? ""),
})
