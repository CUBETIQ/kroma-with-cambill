import type { Metadata } from "next"
import { CheckoutForm } from "./checkout-form"

export const metadata: Metadata = { title: "Checkout · Mini Shop" }

export default function Page() {
  return <CheckoutForm />
}
