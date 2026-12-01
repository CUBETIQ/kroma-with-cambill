// The browser polls this. Used by every method, so the shop works without a webhook.
import { cambill, errorResponse } from "@/lib/cambill"
import { markPaid } from "@/lib/orders"

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/cambill/payment-intent/[id]">
) {
  const { id } = await ctx.params
  if (!/^[\w-]{1,100}$/.test(id))
    return new Response("Invalid id", { status: 400 })
  try {
    const client = cambill()
    // status() is the cheap read made for polling
    let { status } = await client.paymentIntents.status(id)
    if (status === "succeeded") {
      // read the full intent before fulfilling, to know which order it paid
      const intent = await client.paymentIntents.retrieve(id)
      status = intent.status
      if (status === "succeeded") markPaid(intent.external_id)
    }
    return Response.json(
      { status },
      { headers: { "cache-control": "no-store" } }
    )
  } catch (e) {
    return errorResponse(e)
  }
}
