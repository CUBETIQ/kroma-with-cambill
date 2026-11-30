"use client"

import { useEffect, useState } from "react"
import type { Customer } from "./orders"
import { products } from "./products"

export type Session = { orderId: string; key: string }

const read = <T>(k: string, d: T): T => {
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

/** Cart, billing details and payment session, kept in localStorage. */
export function useShop() {
  const [cart, setCart] = useState<Record<string, number>>({})
  const [customer, setCustomer] = useState<Customer>({
    name: "",
    phone: "",
    address: "",
  })
  const [session, setSession] = useState<Session | null>(null)
  const [loaded, setLoaded] = useState(false)

  // restore after mount (localStorage is unavailable during SSR)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setCart(read("cart", {}))
    setCustomer(read("customer", { name: "", phone: "", address: "" }))
    setSession(read("session", null))
    setLoaded(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!loaded) return
    write("cart", cart)
    write("customer", customer)
    write("session", session)
  }, [cart, customer, session, loaded])

  const lines = products
    .filter((p) => cart[p.id] > 0)
    .map((p) => ({ ...p, qty: cart[p.id] }))

  return {
    loaded,
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((n, l) => n + l.price * l.qty, 0),
    add: (id: string, d: number) =>
      setCart((c) => ({
        ...c,
        [id]: Math.min(99, Math.max(0, (c[id] ?? 0) + d)),
      })),
    clearCart: () => setCart({}),
    customer,
    setCustomer,
    session,
    setSession,
  }
}
