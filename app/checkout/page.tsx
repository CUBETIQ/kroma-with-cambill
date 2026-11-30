import type { Metadata } from "next"
import { CheckoutForm } from "./checkout-form"

export const metadata: Metadata = { title: "Checkout · Kroma" }

export default function Page() {
  return <CheckoutForm />
}
