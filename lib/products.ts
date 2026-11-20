export type Product = { id: string; name: string; price: number; emoji: string } // price in cents

export const products: Product[] = [
  { id: "tee", name: "Classic Tee", price: 1500, emoji: "👕" },
  { id: "mug", name: "Coffee Mug", price: 900, emoji: "☕" },
  { id: "cap", name: "Baseball Cap", price: 1200, emoji: "🧢" },
  { id: "bag", name: "Tote Bag", price: 1800, emoji: "👜" },
]

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`
