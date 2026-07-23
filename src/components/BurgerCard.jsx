import styles from './BurgerCard.module.css'

export default function BurgerCard({ burger, onCustomize }) {
  return (
    <div className={styles.card}>
      <h3 className={styles.name}>{burger.name}</h3>
      <span className={styles.price}>฿{burger.price}</span>
      <button type="button" className={styles.button} onClick={() => onCustomize(burger)}>
        Customize
      </button>
    </div>
  )
}
