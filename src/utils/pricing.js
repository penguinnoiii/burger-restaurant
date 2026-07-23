export function computeUnitPrice(basePrice, addOns) {
  return basePrice + addOns.reduce((sum, addOn) => sum + addOn.price, 0)
}

export function computeLineTotal(line) {
  return line.unitPrice * line.quantity
}

export function computeCartTotal(items) {
  return items.reduce((sum, line) => sum + computeLineTotal(line), 0)
}

export function computePoints(total) {
  return Math.floor(total / 10)
}
