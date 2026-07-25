import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { computeLineTotal } from '../utils/pricing'
import styles from './PaymentPage.module.css'

const QR_SIZE = 21

// A visually plausible but non-functional QR pattern (three finder squares
// plus deterministic "noise") — this is a demo, nothing is encoded in it.
function buildQrPattern() {
  const grid = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(false))

  function stampFinder(row, col) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6
        const onCore = r >= 2 && r <= 4 && c >= 2 && c <= 4
        grid[row + r][col + c] = onBorder || onCore
      }
    }
  }

  stampFinder(0, 0)
  stampFinder(0, QR_SIZE - 7)
  stampFinder(QR_SIZE - 7, 0)

  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      const inFinderZone =
        (r < 8 && c < 8) || (r < 8 && c >= QR_SIZE - 8) || (r >= QR_SIZE - 8 && c < 8)
      if (inFinderZone) continue
      grid[r][c] = (r * 31 + c * 17 + r * c) % 5 < 2
    }
  }

  return grid.flat()
}

const QR_PATTERN = buildQrPattern()

function formatCardNumber(value) {
  return value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim()
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

function formatCvv(value) {
  return value.replace(/\D/g, '').slice(0, 3)
}

export default function PaymentPage() {
  const { items, itemCount, total, checkout } = useCart()
  const { currentUser, loading, syncUser } = useAuth()

  const [method, setMethod] = useState('card')

  const [cardName, setCardName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')

  const [bankAppOpened, setBankAppOpened] = useState(false)
  const [redeemPoints, setRedeemPoints] = useState(0)

  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)
  const [result, setResult] = useState(null)

  if (loading) return null
  if (!currentUser) return <Navigate to="/login?redirect=/payment" replace />
  // Once payment succeeds, checkout() empties the cart server-side — keep
  // showing the confirmation screen instead of bouncing to /cart.
  if (itemCount === 0 && !result) return <Navigate to="/cart" replace />

  const maxRedeemable = Math.min(currentUser.points, total)
  const amountToPay = total - redeemPoints

  function handleRedeemChange(value) {
    const parsed = Number.parseInt(value, 10)
    const clamped = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(parsed, maxRedeemable))
    setRedeemPoints(clamped)
  }

  async function finalizeCheckout() {
    setError('')
    setPaying(true)
    try {
      const checkoutResult = await checkout(redeemPoints)
      syncUser(checkoutResult.user)
      setResult(checkoutResult)
    } catch (err) {
      setError(err.message)
    } finally {
      setPaying(false)
    }
  }

  function handleCardSubmit(event) {
    event.preventDefault()
    if (cardNumber.replace(/\s/g, '').length !== 16) {
      setError('Card number must be 16 digits.')
      return
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      setError('Expiry must be in MM/YY format.')
      return
    }
    if (cvv.length !== 3) {
      setError('CVV must be 3 digits.')
      return
    }
    finalizeCheckout()
  }

  function selectMethod(next) {
    setMethod(next)
    setError('')
    setBankAppOpened(false)
  }

  if (result) {
    return (
      <div className={styles.page}>
        <h1>Payment Successful</h1>
        <div className={styles.confirmation}>
          {result.pointsRedeemed > 0 && <p>You redeemed {result.pointsRedeemed} points.</p>}
          <p>You paid ฿{result.amountPaid}.</p>
          <p>You earned {result.pointsEarned} points.</p>
          <Link to="/menu" className={styles.menuLink}>
            Back to Menu
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <h1>Payment</h1>

      <div className={styles.orderSummary}>
        {items.map((line) => (
          <div key={line.lineId} className={styles.orderLine}>
            <span>
              {line.baseName} × {line.quantity}
            </span>
            <span>฿{computeLineTotal(line)}</span>
          </div>
        ))}
        <div className={styles.totalRow}>
          <span>Total</span>
          <span>฿{total}</span>
        </div>
        {redeemPoints > 0 && (
          <>
            <div className={styles.orderLine}>
              <span>Points discount ({redeemPoints} pts)</span>
              <span>-฿{redeemPoints}</span>
            </div>
            <div className={styles.totalRow}>
              <span>Total to Pay</span>
              <span>฿{amountToPay}</span>
            </div>
          </>
        )}
      </div>

      {maxRedeemable > 0 && (
        <div className={styles.pointsSection}>
          <label htmlFor="redeemPoints">
            Use points (you have {currentUser.points}, up to {maxRedeemable} usable)
          </label>
          <div className={styles.pointsInputRow}>
            <input
              id="redeemPoints"
              type="number"
              inputMode="numeric"
              min={0}
              max={maxRedeemable}
              value={redeemPoints}
              onChange={(event) => handleRedeemChange(event.target.value)}
            />
            <button
              type="button"
              className={styles.maxButton}
              onClick={() => setRedeemPoints(maxRedeemable)}
            >
              Max
            </button>
          </div>
        </div>
      )}

      {amountToPay === 0 ? (
        <div className={styles.qrPanel}>
          <p className={styles.qrCaption}>Fully covered by your points — nothing else to pay.</p>
          {error && <p className={styles.error}>{error}</p>}
          <button
            type="button"
            className={styles.payButton}
            onClick={finalizeCheckout}
            disabled={paying}
          >
            {paying ? 'Processing…' : 'Place Order'}
          </button>
        </div>
      ) : (
        <>
          <div className={styles.methodTabs}>
            <button
              type="button"
              className={method === 'card' ? styles.methodTabActive : styles.methodTab}
              onClick={() => selectMethod('card')}
            >
              Card
            </button>
            <button
              type="button"
              className={method === 'qr' ? styles.methodTabActive : styles.methodTab}
              onClick={() => selectMethod('qr')}
            >
              QR Code
            </button>
            <button
              type="button"
              className={method === 'bank' ? styles.methodTabActive : styles.methodTab}
              onClick={() => selectMethod('bank')}
            >
              Bank App
            </button>
          </div>

          {method === 'card' && (
            <form className={styles.form} onSubmit={handleCardSubmit}>
              <div className={styles.field}>
                <label htmlFor="cardName">Name on Card</label>
                <input
                  id="cardName"
                  type="text"
                  value={cardName}
                  onChange={(event) => setCardName(event.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="cardNumber">Card Number</label>
                <input
                  id="cardNumber"
                  type="text"
                  inputMode="numeric"
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(event) => setCardNumber(formatCardNumber(event.target.value))}
                  required
                />
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor="expiry">Expiry</label>
                  <input
                    id="expiry"
                    type="text"
                    inputMode="numeric"
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="cvv">CVV</label>
                  <input
                    id="cvv"
                    type="text"
                    inputMode="numeric"
                    placeholder="123"
                    value={cvv}
                    onChange={(event) => setCvv(formatCvv(event.target.value))}
                    required
                  />
                </div>
              </div>

              {error && <p className={styles.error}>{error}</p>}

              <button type="submit" className={styles.payButton} disabled={paying}>
                {paying ? 'Processing…' : `Pay ฿${amountToPay}`}
              </button>
            </form>
          )}

          {method === 'qr' && (
            <div className={styles.qrPanel}>
              <div
                className={styles.qrCode}
                style={{ gridTemplateColumns: `repeat(${QR_SIZE}, 1fr)` }}
              >
                {QR_PATTERN.map((filled, index) => (
                  <div key={index} className={filled ? styles.qrCellOn : styles.qrCellOff} />
                ))}
              </div>
              <p className={styles.qrCaption}>
                Scan with your banking app to pay ฿{amountToPay}
              </p>

              {error && <p className={styles.error}>{error}</p>}

              <button
                type="button"
                className={styles.payButton}
                onClick={finalizeCheckout}
                disabled={paying}
              >
                {paying ? 'Processing…' : "I've Completed the Payment"}
              </button>
            </div>
          )}

          {method === 'bank' && (
            <div className={styles.bankPanel}>
              {!bankAppOpened ? (
                <>
                  <p className={styles.bankText}>
                    Pay ฿{amountToPay} using your mobile banking app.
                  </p>
                  <button
                    type="button"
                    className={styles.payButton}
                    onClick={() => setBankAppOpened(true)}
                  >
                    Open Bank App
                  </button>
                </>
              ) : (
                <>
                  <p className={styles.bankText}>
                    Confirm the ฿{amountToPay} payment in your bank app, then tap below.
                  </p>

                  {error && <p className={styles.error}>{error}</p>}

                  <button
                    type="button"
                    className={styles.payButton}
                    onClick={finalizeCheckout}
                    disabled={paying}
                  >
                    {paying ? 'Processing…' : "I've Confirmed in My Bank App"}
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}

      <p className={styles.notice}>Demo only — no real payment is processed.</p>
    </div>
  )
}
