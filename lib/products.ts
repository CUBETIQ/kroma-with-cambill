export type Product = {
  id: string
  name: string
  description: string
  price: number // in cents
  image: string
}

export const products: Product[] = [
  {
    id: "tee",
    name: "Classic Tee",
    description: "Soft cotton, everyday fit",
    price: 1500,
    image: "/products/tee.svg",
  },
  {
    id: "mug",
    name: "Coffee Mug",
    description: "Ceramic, 350 ml",
    price: 900,
    image: "/products/mug.svg",
  },
  {
    id: "cap",
    name: "Baseball Cap",
    description: "Adjustable strap, one size",
    price: 1200,
    image: "/products/cap.svg",
  },
  {
    id: "bag",
    name: "Tote Bag",
    description: "Heavy canvas, long handles",
    price: 1800,
    image: "/products/bag.svg",
  },
]

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`
