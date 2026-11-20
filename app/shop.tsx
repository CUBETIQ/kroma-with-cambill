"use client"

import Script from "next/script"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { money, products } from "@/lib/products"

declare global {
  interface Window {
    CamBill: { open(o: Record<string, unknown>): { close(): void } }
  }
}

type Session = { orderId: string; id: string; secret: string; key: string }
const read = <T,>(k: string, d: T): T => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "") ?? d
  } catch {
    return d
  }
}
const write = (k: string, v: unknown) => {
  try {
    if (v == null) localStorage.removeItem(k)
    else localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}

export function Shop() {
  const [cart, setCart] = useState<Record<string, number>>({})
  const [session, setSession] = useState<Session | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState("")

  // restore after mount (localStorage is unavailable during SSR)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setCart(read("cart", {}))
    setSession(read("session", null))
    setLoaded(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!loaded) return
    write("cart", cart)
    write("session", session)
  }, [cart, session, loaded])
  const lines = products.filter((p) => cart[p.id])
  const total = lines.reduce((s, p) => s + p.price * cart[p.id], 0)
  const add = (id: string, d: number) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + d) }))

  async function pay() {
    setMsg("")
    // same cart => reuse the open payment instead of creating a new one
    const key = JSON.stringify(lines.map((p) => [p.id, cart[p.id]]))
    let s = session?.key === key ? session : null
    if (!s) {
      const res = await fetch("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ items: lines.map((p) => ({ id: p.id, qty: cart[p.id] })) }),
      })
      if (!res.ok) return setMsg("Could not start checkout")
      const d = await res.json()
      s = { orderId: d.orderId, id: d.id, secret: d.client_secret, key }
      setSession(s)
    }
    const { orderId, id, secret } = s
    const widget = window.CamBill.open({
      intent: id,
      secret,
      async onSuccess() {
        const r = await fetch(`/api/orders/${orderId}/confirm`, {
          method: "POST",
          body: JSON.stringify({ intentId: id }),
        })
        const { status } = await r.json()
        widget.close()
        if (status === "paid") {
          setCart({})
          setSession(null)
          setMsg(`Payment received. Order ${orderId.slice(0, 8)} confirmed. Thank you!`)
        } else setMsg("Payment not confirmed yet.")
      },
      onExpired() {
        setSession(null) // next Pay creates a fresh payment
        setMsg("Payment expired, please try again.")
      },
      onError: ({ message }: { message: string }) => setMsg(message),
    })
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-8 p-6 md:grid-cols-[1fr_18rem]">
      <Script src="https://cambill.cubis.tech/widget/v1/loader.js" strategy="afterInteractive" />
      <section>
        <h1 className="mb-4 text-2xl font-semibold">Mini Shop</h1>
        <div className="grid grid-cols-2 gap-4">
          {products.map((p) => (
            <div key={p.id} className="flex flex-col gap-2 rounded-lg border p-4">
              <div className="text-5xl">{p.emoji}</div>
              <div className="font-medium">{p.name}</div>
              <div className="text-muted-foreground">{money(p.price)}</div>
              <Button onClick={() => add(p.id, 1)}>Add to cart</Button>
            </div>
          ))}
        </div>
      </section>
      <aside className="h-fit rounded-lg border p-4">
        <h2 className="mb-3 font-medium">Cart</h2>
        {lines.length === 0 && <p className="text-sm text-muted-foreground">Empty</p>}
        {lines.map((p) => (
          <div key={p.id} className="flex items-center justify-between py-1 text-sm">
            <span>{p.name}</span>
            <span className="flex items-center gap-2">
              <Button size="sm" variant="outline" aria-label={`Remove one ${p.name}`} onClick={() => add(p.id, -1)}>−</Button>
              {cart[p.id]}
              <Button size="sm" variant="outline" aria-label={`Add one ${p.name}`} onClick={() => add(p.id, 1)}>+</Button>
            </span>
          </div>
        ))}
        <div className="mt-3 flex justify-between border-t pt-3 font-medium">
          <span>Total</span>
          <span>{money(total)}</span>
        </div>
        <Button className="mt-3 w-full" disabled={!total} onClick={pay}>
          Pay with CamBill
        </Button>
        {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
      </aside>
    </main>
  )
}
