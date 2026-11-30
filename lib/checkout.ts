import { orders } from "./orders"
import { products } from "./products"

export type CheckoutBody = {
  orderId?: unknown
  items?: unknown
  customer?: { name?: unknown; phone?: unknown; address?: unknown }
}

const bad = (message: string) => new Response(message, { status: 400 })
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "")

/**
 * Validates what the browser sent, prices the cart from our own catalogue,
 * saves the order and returns the CamBill payment intent input.
 * Both payment methods go through here. Never trust an amount from the client.
 */
export function buildOrder(body: CheckoutBody | null) {
  const orderId = text(body?.orderId)
  // CamBill's external_id allows at most 30 characters
  if (!/^[\w-]{1,30}$/.test(orderId)) throw bad("Invalid order")

  const name = text(body?.customer?.name)
  const phone = text(body?.customer?.phone)
  const address = text(body?.customer?.address)
  if (!name || name.length > 100) throw bad("Please enter your name")
  if (!/^\+?[\d\s-]{6,20}$/.test(phone))
    throw bad("Please enter a valid phone number")
  if (address.length > 300) throw bad("Address is too long")

  const items: unknown = body?.items
  if (!Array.isArray(items) || !items.length) throw bad("Cart is empty")
  let total = 0
  for (const item of items) {
    const product = products.find((p) => p.id === item?.id)
    const qty: unknown = item?.qty
    if (
      !product ||
      typeof qty !== "number" ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99
    )
      throw bad("Invalid cart")
    total += product.price * qty
  }

  const customer = { name, phone, address }
  if (!orders.has(orderId))
    orders.set(orderId, { id: orderId, total, customer, status: "pending" })

  return {
    amount: total, // minor units: 1500 = $15.00
    currency: "USD" as const,
    external_id: orderId,
    description: `Mini Shop order ${orderId.slice(0, 8)}`,
    metadata: JSON.stringify(customer),
  }
}
