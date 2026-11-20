import { cambill, orders } from "@/lib/cambill"

export async function POST(req: Request) {
  try {
    const event = await cambill.webhooks.constructEvent({
      payload: await req.text(), // raw body, required for signature check
      signature: req.headers.get("x-cambill-signature")!,
      secret: process.env.CAMBILL_WEBHOOK_SECRET!,
    })
    if (event.type === "payment_intent.succeeded") {
      const o = orders.get(String((event.data as { external_id?: string }).external_id))
      if (o) o.status = "paid" // idempotent
    }
    return new Response("ok")
  } catch {
    return new Response("bad signature", { status: 400 })
  }
}
