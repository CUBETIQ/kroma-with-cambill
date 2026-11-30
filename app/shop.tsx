"use client"

import { ShoppingBag, X } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRef } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { money, products } from "@/lib/products"
import { useShop } from "@/lib/use-shop"

export function Shop() {
  const { lines, count, total, add } = useShop()
  const drawer = useRef<HTMLDialogElement>(null)
  const openCart = () => drawer.current?.showModal()
  const closeCart = () => drawer.current?.close()

  return (
    <div className="flex min-h-svh flex-col">
      <p className="bg-foreground px-4 py-2 text-center text-xs text-background">
        Demo store · CamBill test mode, no real money moves
      </p>
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Mini Shop
          </Link>
          <Button
            variant="ghost"
            onClick={openCart}
            aria-label={`Open cart, ${count} items`}
          >
            <ShoppingBag /> Cart
            <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {count}
            </span>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4">
        <section className="my-6 rounded-3xl bg-muted px-6 py-14 text-center sm:py-20">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Everyday essentials
          </h1>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Simple goods, paid by KHQR with CamBill.
          </p>
          <a
            href="#products"
            className={buttonVariants({ size: "lg", className: "mt-6" })}
          >
            Shop now
          </a>
        </section>

        <section id="products" className="scroll-mt-20 py-6">
          <h2 className="mb-5 text-xl font-semibold">All products</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.id} className="group flex flex-col">
                <div className="overflow-hidden rounded-2xl">
                  <Image
                    src={p.image}
                    alt={p.name}
                    width={400}
                    height={400}
                    className="aspect-square w-full transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3 font-medium">{p.name}</h3>
                <p className="text-sm text-muted-foreground">{p.description}</p>
                <p className="mt-1 mb-3 font-medium">{money(p.price)}</p>
                <Button
                  variant="outline"
                  className="mt-auto w-full"
                  onClick={() => {
                    add(p.id, 1)
                    openCart()
                  }}
                >
                  Add to cart
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mt-10 border-t py-8 text-center text-sm text-muted-foreground">
        An example store for learning{" "}
        <a className="underline" href="https://docs.cambill.cubis.tech/docs">
          CamBill
        </a>{" "}
        integration.
      </footer>

      {/* native dialog: focus trap and Esc come for free */}
      <dialog
        ref={drawer}
        aria-labelledby="cart-title"
        onClick={(e) => e.target === e.currentTarget && closeCart()}
        className="mr-0 ml-auto h-dvh max-h-none w-full max-w-md bg-background text-foreground shadow-2xl backdrop:bg-black/40"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b p-4">
            <h2 id="cart-title" className="text-lg font-semibold">
              Your cart ({count})
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeCart}
              aria-label="Close cart"
            >
              <X />
            </Button>
          </div>
          <ul className="flex-1 overflow-y-auto p-4">
            {!lines.length && (
              <li className="py-10 text-center text-muted-foreground">
                Your cart is empty.
              </li>
            )}
            {lines.map((l) => (
              <li key={l.id} className="flex gap-3 py-3">
                <Image
                  src={l.image}
                  alt=""
                  width={72}
                  height={72}
                  className="size-18 rounded-lg"
                />
                <div className="flex-1">
                  <p className="font-medium">{l.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {money(l.price)}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-sm">
                    <Button
                      size="icon-xs"
                      variant="outline"
                      aria-label={`Remove one ${l.name}`}
                      onClick={() => add(l.id, -1)}
                    >
                      −
                    </Button>
                    {l.qty}
                    <Button
                      size="icon-xs"
                      variant="outline"
                      aria-label={`Add one ${l.name}`}
                      onClick={() => add(l.id, 1)}
                    >
                      +
                    </Button>
                  </div>
                </div>
                <p className="text-sm font-medium">{money(l.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <div className="border-t p-4">
            <div className="mb-3 flex justify-between font-semibold">
              <span>Subtotal</span>
              <span>{money(total)}</span>
            </div>
            {lines.length ? (
              <Link
                href="/checkout"
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                Checkout
              </Link>
            ) : (
              <Button size="lg" className="w-full" onClick={closeCart}>
                Continue shopping
              </Button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  )
}
