import assert from "node:assert/strict"
import { test } from "node:test"
import { buildOrder } from "./checkout"

const ok = {
  orderId: "order1",
  items: [{ id: "tee", qty: 2, price: 1 }],
  customer: { name: "Sok Dara", phone: "012 345 678" },
}

test("prices come from the server; address is optional", () => {
  assert.equal(buildOrder(ok).amount, 3000)
})

test("rejects bad input", () => {
  for (const patch of [
    { orderId: "x".repeat(31) },
    { items: [] },
    { items: [null] },
    { items: [{ id: "tee", qty: 0 }] },
    { items: [{ id: "tee", qty: 1.5 }] },
    { items: [{ id: "nope", qty: 1 }] },
    { customer: { name: " ", phone: "012345678" } },
    { customer: { name: "Dara", phone: "abc" } },
  ])
    assert.throws(
      () => buildOrder({ ...ok, ...patch }),
      Response,
      JSON.stringify(patch)
    )
  assert.throws(() => buildOrder(null), Response)
})
