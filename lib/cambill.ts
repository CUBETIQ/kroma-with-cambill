import { CamBill } from "@cubis/cambill"

export const cambill = new CamBill({ apiKey: process.env.CAMBILL_API_KEY! })

// ponytail: in-memory orders, lost on restart; swap for a DB in production
type Order = { id: string; total: number; status: "pending" | "paid" }
const g = globalThis as unknown as { orders?: Map<string, Order> }
export const orders = (g.orders ??= new Map<string, Order>())
