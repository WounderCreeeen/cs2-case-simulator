import { PackageOpen, Trash2 } from 'lucide-react';
import SkinCard from './SkinCard';
export default function Inventory({ items, onSellAll, onSellOne }) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return <section><div className="section-heading"><div><span className="eyebrow">ТВОИ СОКРОВИЩА</span><h2>Инвентарь</h2></div><button className="secondary-btn" disabled={!items.length} onClick={onSellAll}><Trash2 size={15}/> Продать всё · ${total.toFixed(2)}</button></div>
    {items.length ? <><div className="inventory-summary"><span>ПРЕДМЕТОВ: <b>{items.length}</b></span><span>ОБЩАЯ СТОИМОСТЬ: <b>${total.toFixed(2)}</b></span></div><div className="skin-grid">{items.map((skin, index) => <div className="inventory-item" key={`${skin.id}-${index}`}><SkinCard skin={skin}/><button onClick={() => onSellOne(index)}>Продать · ${skin.price.toFixed(2)}</button></div>)}</div></> :
    <div className="empty-state"><PackageOpen size={42}/><h3>Пока здесь пусто</h3><p>Открой первый кейс, чтобы получить свой скин.</p></div>}
  </section>;
}
