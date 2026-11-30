import { CamBill, CamBillError } from "@cubis/cambill"

// Server only: this reads your secret key. Never import it from a client component.
export const cambill = () =>
  new CamBill({
    apiKey: process.env.CAMBILL_API_KEY ?? "",
    baseUrl: process.env.CAMBILL_BASE_URL,
  })

/** Turns any failure into a response that is safe to show in the browser. */
export function errorResponse(e: unknown) {
  if (e instanceof Response) return e
  console.error("cambill:", e)
  if (e instanceof CamBillError && e.status >= 400 && e.status < 500)
    return new Response(e.title ?? "Payment request refused", {
      status: e.status,
    })
  return new Response("Payment service error", { status: 500 })
}
