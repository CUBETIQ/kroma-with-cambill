// ponytail: in-memory orders, lost on restart; swap for a DB in production
export type Order = { id: string; total: number; status: "pending" | "paid" }
const g = globalThis as unknown as { orders?: Map<string, Order> }
export const orders = (g.orders ??= new Map<string, Order>())
