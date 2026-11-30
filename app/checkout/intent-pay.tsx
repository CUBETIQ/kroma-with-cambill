"use client"

// METHOD B: our own payment screen, built from the payment intent.
import { useEffect, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { money } from "@/lib/products"
import { KhqrCode } from "./khqr"

export type Intent = {
  id: string
  status: "requires_payment_method" | "succeeded" | "expired"
  amount: number
  currency: "USD" | "KHR"
  qr_string?: string
  qr_expires_at?: string
  payment_link?: string
}

function useSecondsLeft(until?: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 1000)) : null
}

export function IntentPay({
  intent,
  busy,
  onRefresh,
  onCancel,
}: {
  intent: Intent
  busy: boolean
  onRefresh: () => void
  onCancel: () => void
}) {
  const left = useSecondsLeft(intent.qr_expires_at)
  const qrExpired = left === 0

  return (
    <section
      aria-labelledby="pay-title"
      className="flex flex-col items-center gap-4 rounded-2xl border p-6 text-center"
    >
      <h2 id="pay-title" className="font-semibold">
        Pay {money(intent.amount)} with KHQR
      </h2>

      {qrExpired ? (
        <>
          <p className="text-sm">This QR code has expired.</p>
          <Button onClick={onRefresh} disabled={busy}>
            Get a new QR code
          </Button>
        </>
      ) : (
        <>
          {intent.qr_string ? (
            <KhqrCode />
          ) : (
            <p className="text-sm text-muted-foreground">
              No KHQR was returned (is the Bakong connector on?). Use the hosted
              checkout.
            </p>
          )}
          {left !== null && (
            <p className="text-sm text-muted-foreground">
              Expires in {Math.floor(left / 60)}:
              {String(left % 60).padStart(2, "0")}
            </p>
          )}
        </>
      )}

      {intent.payment_link && (
        <a
          href={intent.payment_link}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline" })}
        >
          Open hosted checkout
        </a>
      )}
      <p role="status" className="flex items-center gap-2 text-sm">
        <span className="size-2 animate-pulse rounded-full bg-primary" />{" "}
        Waiting for payment…
      </p>
      <Button variant="link" onClick={onCancel}>
        Change details or payment method
      </Button>
    </section>
  )
}
