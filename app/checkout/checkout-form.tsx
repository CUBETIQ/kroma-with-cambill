"use client"

import { useCamBillCheckout } from "@cubis/cambill/react"
import { CheckCircle2 } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Customer } from "@/lib/orders"
import { money } from "@/lib/products"
import { useShop } from "@/lib/use-shop"
import {
  KhqrPay,
  openCheckoutWindow,
  WindowPay,
  type Intent,
} from "./intent-pay"
import { usePaymentStatus, type FinalStatus } from "./use-payment-status"

const METHODS = [
  {
    id: "widget",
    title: "CamBill Widget",
    hint: "CamBill's ready-made checkout in a popup.",
  },
  {
    id: "window",
    title: "Payment Intent + Polling",
    hint: "CamBill's checkout opens in a new window; this page updates by itself.",
  },
  {
    id: "khqr",
    title: "Payment Intent + KHQR Card",
    hint: "Scan the standard KHQR here; the popup closes once you have paid.",
  },
] as const
type Method = (typeof METHODS)[number]["id"]

// CamBill external_id allows at most 30 characters
const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 24)

const input =
  "mt-1 w-full rounded-lg border bg-background px-3 py-2.5 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

export function CheckoutForm() {
  const shop = useShop()
  const { customer, setCustomer, lines, total } = shop
  const widget = useCamBillCheckout()
  const [method, setMethod] = useState<Method>("widget")
  const [intent, setIntent] = useState<Intent | null>(null) // methods B and C
  const [confirming, setConfirming] = useState<string | null>(null) // method A
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [paidOrder, setPaidOrder] = useState<string | null>(null)

  function finish(status: FinalStatus) {
    widget.close()
    setIntent(null)
    setConfirming(null)
    shop.setSession(null) // the next payment gets a new order id
    if (status === "expired")
      return setMessage("The payment expired. Press Pay to try again.")
    setPaidOrder(shop.session?.orderId ?? "")
    shop.clearCart()
  }

  usePaymentStatus(intent?.id ?? confirming, finish)

  // Same cart and details => same order id => CamBill returns the same payment.
  function orderBody() {
    const items = lines.map((l) => ({ id: l.id, qty: l.qty }))
    const key = JSON.stringify([items, customer])
    const session =
      shop.session?.key === key ? shop.session : { orderId: newId(), key }
    shop.setSession(session)
    return { orderId: session.orderId, items, customer }
  }

  function payWithWidget() {
    widget.open({
      endpoint: "/api/cambill/checkout",
      body: orderBody(),
      // only a hint (a browser event can be faked): our server confirms it
      onSuccess: ({ id }) => {
        widget.close()
        setConfirming(id)
      },
      onExpired: () => finish("expired"),
      onError: ({ message }) => setMessage(message),
    })
  }

  async function payWithIntent() {
    setBusy(true)
    // open now, while we still have the click; the address comes after the fetch
    const checkoutWindow = method === "window" ? openCheckoutWindow() : null
    try {
      const res = await fetch("/api/cambill/payment-intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(orderBody()),
      })
      if (!res.ok) throw new Error(await res.text())
      // an already paid or expired intent is settled by the first poll
      const created: Intent = await res.json()
      setIntent(created)
      // CamBill's page cuts our link to this window once it loads,
      // so we can only close it before that
      if (created.status === "requires_payment_method" && created.payment_link)
        checkoutWindow?.location.replace(created.payment_link)
      else checkoutWindow?.close()
    } catch (e) {
      checkoutWindow?.close()
      setMessage(
        e instanceof Error && e.message
          ? e.message
          : "Could not start the payment."
      )
    } finally {
      setBusy(false)
    }
  }

  const field = (name: keyof Customer) => ({
    name,
    id: name,
    value: customer[name],
    className: input,
    onChange: (e: { target: { value: string } }) =>
      setCustomer({ ...customer, [name]: e.target.value }),
  })

  if (!shop.loaded)
    return (
      <main className="p-10 text-center text-muted-foreground">Loading…</main>
    )

  if (paidOrder !== null || !lines.length)
    return (
      <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
        {paidOrder !== null ? (
          <>
            <CheckCircle2 className="size-14 text-primary" />
            <h1 className="text-2xl font-semibold">
              Thank you{customer.name && `, ${customer.name}`}!
            </h1>
            <p role="status">
              Payment received for order <b>{paidOrder.slice(0, 8)}</b>.
            </p>
            {method === "window" && (
              <p className="text-sm text-muted-foreground">
                You can close the CamBill window.
              </p>
            )}
          </>
        ) : (
          <h1 className="text-xl font-semibold">Your cart is empty</h1>
        )}
        <Link href="/" className={buttonVariants({ className: "mt-3" })}>
          Continue shopping
        </Link>
      </main>
    )

  const locked = !!intent || !!confirming

  const summary = (
    <>
      <ul>
        {lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
            <Image
              src={l.image}
              alt=""
              width={56}
              height={56}
              className="size-14 rounded-lg border"
            />
            <span className="flex-1">
              {l.name} <span className="text-muted-foreground">× {l.qty}</span>
            </span>
            <span>{money(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-between border-t pt-4 text-lg font-semibold">
        <span>Total</span>
        <span>USD {money(total)}</span>
      </div>
    </>
  )

  return (
    <div className="min-h-svh">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Kroma
          </Link>
          <Link href="/" className="text-sm underline">
            Back to store
          </Link>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl lg:grid-cols-[1fr_24rem]">
        <details className="border-b bg-muted p-4 lg:hidden">
          <summary className="cursor-pointer font-medium">
            Order summary · {money(total)}
          </summary>
          {summary}
        </details>

        <main className="p-4 lg:py-8 lg:pr-10">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setMessage("")
              if (method === "widget") payWithWidget()
              else payWithIntent()
            }}
          >
            <fieldset
              disabled={locked || busy}
              className="space-y-4 disabled:opacity-60"
            >
              <h1 className="text-xl font-semibold">Billing information</h1>
              <label className="block text-sm font-medium">
                Full name
                <input
                  {...field("name")}
                  required
                  maxLength={100}
                  autoComplete="name"
                  pattern=".*\S.*"
                />
              </label>
              <label className="block text-sm font-medium">
                Phone number
                <input
                  {...field("phone")}
                  type="tel"
                  required
                  autoComplete="tel"
                  pattern="\s*\+?[0-9\s\-]{6,20}\s*"
                  title="6 to 20 digits, spaces or dashes"
                  placeholder="012 345 678"
                />
              </label>
              <label className="block text-sm font-medium">
                Address{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
                <textarea
                  {...field("address")}
                  maxLength={300}
                  rows={2}
                  autoComplete="street-address"
                />
              </label>

              <fieldset className="pt-4">
                <legend className="mb-3 text-xl font-semibold">Payment</legend>
                <div className="divide-y overflow-hidden rounded-xl border">
                  {METHODS.map((m) => (
                    <label
                      key={m.id}
                      className="flex cursor-pointer gap-3 p-4 has-checked:bg-primary/5"
                    >
                      <input
                        type="radio"
                        name="method"
                        value={m.id}
                        checked={method === m.id}
                        onChange={() => setMethod(m.id)}
                        className="mt-1 accent-primary"
                      />
                      <span>
                        <span className="block font-medium">{m.title}</span>
                        <span className="text-sm text-muted-foreground">
                          {m.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </fieldset>
            {!locked && (
              <Button
                type="submit"
                size="lg"
                className="mt-6 w-full"
                disabled={busy}
              >
                {busy ? "Starting payment…" : `Pay ${money(total)}`}
              </Button>
            )}
          </form>

          {message && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {message}
            </p>
          )}
          {confirming && (
            <p role="status" className="mt-6 text-center text-sm">
              Confirming your payment…
            </p>
          )}
          {intent && method === "window" && (
            <div className="mt-6">
              <WindowPay intent={intent} onCancel={() => setIntent(null)} />
            </div>
          )}
          {intent && method === "khqr" && (
            <KhqrPay
              key={intent.qr_expires_at}
              intent={intent}
              busy={busy}
              onRefresh={payWithIntent}
              onCancel={() => setIntent(null)}
            />
          )}
        </main>

        <aside className="hidden border-l bg-muted/50 p-8 lg:block lg:min-h-[calc(100svh-4rem)]">
          <h2 className="sr-only">Order summary</h2>
          {summary}
        </aside>
      </div>
    </div>
  )
}
