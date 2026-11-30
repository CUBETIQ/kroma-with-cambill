"use client"

import { useEffect, useEffectEvent } from "react"

export type FinalStatus = "succeeded" | "expired"

/**
 * Polls our server until the payment reaches a final state. Pass null to stop.
 * The next request is scheduled only after the previous one ends (no overlap),
 * and the delay doubles after errors such as 429.
 */
export function usePaymentStatus(
  intentId: string | null,
  onFinal: (s: FinalStatus) => void
) {
  const final = useEffectEvent(onFinal)

  useEffect(() => {
    if (!intentId) return
    const abort = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let delay = 3000

    async function poll() {
      try {
        const res = await fetch(`/api/cambill/payment-intent/${intentId}`, {
          signal: abort.signal,
        })
        if (!res.ok) throw new Error(`status ${res.status}`)
        const { status } = await res.json()
        if (abort.signal.aborted) return
        if (status === "succeeded" || status === "expired") return final(status)
        delay = 3000
      } catch {
        delay = Math.min(delay * 2, 30000)
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, delay)
    }

    poll()
    return () => {
      abort.abort()
      clearTimeout(timer)
    }
  }, [intentId])
}
