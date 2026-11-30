// METHOD A (widget). checkout() creates the payment intent and answers
// { id, client_secret } only, which is all the widget needs.
import { checkout } from "@cubis/cambill/next"
import { buildOrder } from "@/lib/checkout"

export const POST = checkout(async (request) =>
  buildOrder(await request.json().catch(() => null))
)
