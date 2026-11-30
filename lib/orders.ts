// ponytail: in-memory orders, lost on restart; swap for a database in production
export type Customer = { name: string; phone: string; address: string }
export type Order = {
  id: string
  total: number
  customer: Customer
  status: "pending" | "paid"
}

const g = globalThis as unknown as { orders?: Map<string, Order> }
export const orders = (g.orders ??= new Map<string, Order>())

/** Idempotent: the webhook and the status route may both call this. */
export function markPaid(id: string) {
  const order = orders.get(id)
  if (!order || order.status === "paid") return
  order.status = "paid"
  // Put your fulfilment here (send the receipt, ship the goods).
  console.log(`Order ${id} paid`)
}
