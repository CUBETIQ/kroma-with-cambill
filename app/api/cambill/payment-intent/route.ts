// METHOD B (payment intent). We create the intent and draw the payment UI ourselves.
// The same external_id returns the same intent (also how you get a fresh QR).
import { cambill, errorResponse } from "@/lib/cambill"
import { buildOrder } from "@/lib/checkout"

export async function POST(request: Request) {
  try {
    const input = buildOrder(await request.json().catch(() => null))
    const intent = await cambill().paymentIntents.create(input)
    // pick the fields the page needs; never forward the whole object
    const {
      id,
      status,
      amount,
      currency,
      qr_string,
      qr_expires_at,
      payment_link,
    } = intent
    return Response.json({
      id,
      status,
      amount,
      currency,
      qr_string,
      qr_expires_at,
      payment_link,
    })
  } catch (e) {
    return errorResponse(e)
  }
}
