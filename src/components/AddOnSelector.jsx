import { useMemo, useState } from 'react'
import { ADD_ONS } from '../data/menuData'
import { computeUnitPrice } from '../utils/pricing'
import styles from './AddOnSelector.module.css'

export default function AddOnSelector({ burger, onAdd, onCancel }) {
  const [selectedAddOnIds, setSelectedAddOnIds] = useState([])
  const [quantity, setQuantity] = useState(1)

  const selectedAddOns = useMemo(
    () => ADD_ONS.filter((addOn) => selectedAddOnIds.includes(addOn.id)),
    [selectedAddOnIds],
  )
  const unitPrice = computeUnitPrice(burger.price, selectedAddOns)

  function toggleAddOn(id) {
    setSelectedAddOnIds((current) =>
      current.includes(id) ? current.filter((addOnId) => addOnId !== id) : [...current, id],
    )
  }

  function handleAdd() {
    onAdd(burger, selectedAddOns, quantity)
  }

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.panel} onClick={(event) => event.stopPropagation()}>
        <h3 className={styles.title}>{burger.name}</h3>

        <div className={styles.addOnList}>
          {ADD_ONS.map((addOn) => (
            <label key={addOn.id} className={styles.addOnRow}>
              <span className={styles.addOnLabel}>
                <input
                  type="checkbox"
                  checked={selectedAddOnIds.includes(addOn.id)}
                  onChange={() => toggleAddOn(addOn.id)}
                />
                {addOn.name}
              </span>
              <span>+฿{addOn.price}</span>
            </label>
          ))}
        </div>

        <div className={styles.stepper}>
          <button
            type="button"
            className={styles.stepperButton}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span>{quantity}</span>
          <button
            type="button"
            className={styles.stepperButton}
            onClick={() => setQuantity((q) => q + 1)}
          >
            +
          </button>
        </div>

        <div className={styles.total}>Total: ฿{unitPrice * quantity}</div>

        <div className={styles.actions}>
          <button type="button" className={styles.secondaryButton} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className={styles.primaryButton} onClick={handleAdd}>
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  )
}
