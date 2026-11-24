import { checkout } from "@cubis/cambill/next"
import { orders } from "@/lib/orders"
import { products } from "@/lib/products"

// Returns { id, client_secret } only. Same external_id => same payment, so reopening reuses it.
export const POST = checkout(async (request) => {
  const { orderId, items } = (await request.json()) as {
    orderId?: string
    items?: { id: string; qty: number }[]
  }
  if (!orderId || orderId.length > 30) throw new Response("Invalid order", { status: 400 })
  // price is recomputed server-side; never trust client amounts
  let total = 0
  for (const { id, qty } of items ?? []) {
    const p = products.find((p) => p.id === id)
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 99)
      throw new Response("Invalid cart", { status: 400 })
    total += p.price * qty
  }
  if (!total) throw new Response("Cart is empty", { status: 400 })

  if (!orders.has(orderId)) orders.set(orderId, { id: orderId, total, status: "pending" })
  return { amount: total, currency: "USD", external_id: orderId }
})
