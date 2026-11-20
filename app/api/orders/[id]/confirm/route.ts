import { cambill, orders } from "@/lib/cambill"

// onSuccess in the browser is only a hint; the server checks the real status
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = orders.get(id)
  if (!order) return Response.json({ error: "Not found" }, { status: 404 })
  const { intentId } = (await _.json()) as { intentId: string }
  const { status } = await cambill.paymentIntents.status(intentId)
  if (status === "succeeded") order.status = "paid"
  return Response.json({ status: order.status })
}
