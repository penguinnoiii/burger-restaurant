import { useCart } from '../context/CartContext.jsx'
import { computeLineTotal } from '../utils/pricing'
import styles from './CartItem.module.css'

export default function CartItem({ line }) {
  const { updateQuantity, removeItem } = useCart()

  return (
    <div className={styles.row}>
      <div className={styles.info}>
        <div className={styles.name}>{line.baseName}</div>
        {line.addOns.length > 0 && (
          <div className={styles.addOns}>
            + {line.addOns.map((addOn) => addOn.name).join(', ')}
          </div>
        )}
        <button
          type="button"
          className={styles.removeButton}
          onClick={() => removeItem(line.lineId)}
        >
          Remove
        </button>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.stepperButton}
          onClick={() => updateQuantity(line.lineId, line.quantity - 1)}
        >
          −
        </button>
        <span>{line.quantity}</span>
        <button
          type="button"
          className={styles.stepperButton}
          onClick={() => updateQuantity(line.lineId, line.quantity + 1)}
        >
          +
        </button>
      </div>

      <div className={styles.subtotal}>฿{computeLineTotal(line)}</div>
    </div>
  )
}
