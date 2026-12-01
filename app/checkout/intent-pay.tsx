"use client"

// Payment intent screens. Both are removed by the parent once the payment is final.
//   WindowPay: METHOD B, CamBill's checkout in a new window
//   KhqrPay:   METHOD C, CamBill's standard KHQR card in our own dialog
import { KhqrCard } from "@cubis/cambill/react"
import { useEffect, useRef, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { money } from "@/lib/products"

export type Intent = {
  id: string
  status: "requires_payment_method" | "succeeded" | "expired"
  amount: number
  currency: "USD" | "KHR"
  qr_string?: string
  qr_expires_at?: string
  payment_link?: string
}

/** Opens the hosted checkout. Call from a click, or the browser blocks it. */
export const openCheckoutWindow = (url = "about:blank") =>
  window.open(url, "_blank", "popup,width=480,height=760")

function Waiting() {
  return (
    <p role="status" className="flex items-center gap-2 text-sm">
      <span className="size-2 animate-pulse rounded-full bg-primary" /> Waiting
      for payment…
    </p>
  )
}

export function WindowPay({
  intent,
  onCancel,
}: {
  intent: Intent
  onCancel: () => void
}) {
  return (
    <section
      aria-labelledby="pay-title"
      className="flex flex-col items-center gap-4 rounded-2xl border p-6 text-center"
    >
      <h2 id="pay-title" className="font-semibold">
        Pay {money(intent.amount)} in the CamBill window
      </h2>
      <p className="text-sm text-muted-foreground">
        This page updates by itself. You can close the CamBill window after
        paying.
      </p>
      <Waiting />
      {intent.payment_link ? (
        <a
          href={intent.payment_link}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline" })}
          onClick={(e) => {
            // if the popup is blocked, the normal link still works
            if (openCheckoutWindow(intent.payment_link)) e.preventDefault()
          }}
        >
          Open the window again
        </a>
      ) : (
        <p className="text-sm text-destructive">
          CamBill returned no checkout link for this payment.
        </p>
      )}
      <Button variant="link" onClick={onCancel}>
        Change details or payment method
      </Button>
    </section>
  )
}

function useSecondsLeft(until?: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 1000)) : null
}

export function KhqrPay({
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
  const [cardFailed, setCardFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={`Pay ${money(intent.amount)} with KHQR`}
      onCancel={(e) => {
        e.preventDefault() // Esc: let React remove the dialog
        onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-background text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        {qrExpired ? (
          <>
            <p className="text-sm">This QR code has expired.</p>
            <Button onClick={onRefresh} disabled={busy}>
              Get a new QR code
            </Button>
          </>
        ) : intent.qr_string && !cardFailed ? (
          <>
            <KhqrCard
              qrString={intent.qr_string}
              width={260}
              style={{ maxWidth: "100%", height: "auto" }}
              onError={() => setCardFailed(true)}
            />
            {/* the card does not show the expiry, so we do */}
            {left !== null && (
              <p className="text-sm text-muted-foreground">
                Expires in {Math.floor(left / 60)}:
                {String(left % 60).padStart(2, "0")}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {cardFailed
              ? "The KHQR card could not be loaded."
              : "No KHQR was returned (is the Bakong connector on?)."}{" "}
            Use the CamBill page below.
          </p>
        )}

        <Waiting />
        {intent.payment_link && (
          <a
            href={intent.payment_link}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            Open CamBill page (test: simulate)
          </a>
        )}
        <Button variant="link" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </dialog>
  )
}
