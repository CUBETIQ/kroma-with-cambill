import { cambill, orders } from "@/lib/cambill"
import { products } from "@/lib/products"

export async function POST(req: Request) {
  const { items } = (await req.json()) as { items?: { id: string; qty: number }[] }
  // price is recomputed server-side; never trust client amounts
  let total = 0
  for (const { id, qty } of items ?? []) {
    const p = products.find((p) => p.id === id)
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 99)
      return Response.json({ error: "Invalid cart" }, { status: 400 })
    total += p.price * qty
  }
  if (!total) return Response.json({ error: "Cart is empty" }, { status: 400 })

  const orderId = crypto.randomUUID().replaceAll("-", "").slice(0, 24) // CamBill external_id max is 30 chars
  const intent = await cambill.paymentIntents.create({
    amount: total,
    currency: "USD",
    external_id: orderId,
  })
  orders.set(orderId, { id: orderId, total, status: "pending" })
  return Response.json({ orderId, id: intent.id, client_secret: intent.client_secret })
}
