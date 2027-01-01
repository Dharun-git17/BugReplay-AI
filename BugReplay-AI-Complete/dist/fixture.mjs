// Deliberately faulty and corrected versions for the controlled cart experiment.
export function total(quantity, fixed=false) {
  const billedQuantity = fixed ? quantity : Math.min(quantity, 2)
  return billedQuantity * 80
}
