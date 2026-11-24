import { webhook } from "@cubis/cambill/next"
import { orders } from "@/lib/orders"

// Fulfilment happens here, not in the browser's onSuccess (which can be faked).
export const POST = webhook({
  "payment_intent.succeeded": (event) => {
    const o = orders.get(event.data.external_id ?? "")
    if (o) o.status = "paid" // idempotent
  },
})
