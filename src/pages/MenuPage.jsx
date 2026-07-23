import { useState } from 'react'
import { BASE_ITEMS } from '../data/menuData'
import { useCart } from '../context/CartContext.jsx'
import BurgerCard from '../components/BurgerCard.jsx'
import AddOnSelector from '../components/AddOnSelector.jsx'
import styles from './MenuPage.module.css'

export default function MenuPage() {
  const { addItem } = useCart()
  const [customizingBurger, setCustomizingBurger] = useState(null)

  function handleAdd(burger, addOns, quantity) {
    addItem(burger, addOns, quantity)
    setCustomizingBurger(null)
  }

  return (
    <div className={styles.page}>
      <h1>Menu</h1>
      <p>Pick a burger and make it yours.</p>
      <div className={styles.grid}>
        {BASE_ITEMS.map((burger) => (
          <BurgerCard key={burger.id} burger={burger} onCustomize={setCustomizingBurger} />
        ))}
      </div>

      {customizingBurger && (
        <AddOnSelector
          burger={customizingBurger}
          onAdd={handleAdd}
          onCancel={() => setCustomizingBurger(null)}
        />
      )}
    </div>
  )
}
