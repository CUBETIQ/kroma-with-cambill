"use client"

// METHOD B: our own payment popup, built from the payment intent.
// It opens as soon as it is rendered; the parent removes it once the payment is final.
import { QRCodeSVG } from "qrcode.react"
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
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="pay-title"
      onCancel={(e) => {
        e.preventDefault() // Esc: let React remove the dialog
        onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-background text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <h2 id="pay-title" className="text-lg font-semibold">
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
              <>
                {/* always black on white, so banking apps can scan it in dark mode */}
                <div className="rounded-xl bg-white p-3">
                  <QRCodeSVG
                    value={intent.qr_string}
                    size={220}
                    title="KHQR payment code"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  Scan with your banking app. This window closes by itself.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No KHQR was returned (is the Bakong connector on?). Use the
                CamBill page below.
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

        <p role="status" className="flex items-center gap-2 text-sm">
          <span className="size-2 animate-pulse rounded-full bg-primary" />{" "}
          Waiting for payment…
        </p>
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
