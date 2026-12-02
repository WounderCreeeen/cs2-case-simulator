import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CircleHelp, Sparkles } from 'lucide-react';
import FallbackImage from './FallbackImage';
import { skins } from '../data/skins';

export default function Upgrader({ items, onUpgrade }) {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [targetId, setTargetId] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [result, setResult] = useState(null);
  const selectedItem = items[selectedIndex] || null;
  const targets = selectedItem
    ? skins
      .filter(skin => skin.price > selectedItem.price)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
    : [];
  const target = targets.find(skin => skin.id === targetId) || targets[0] || null;
  const chance = selectedItem && target ? selectedItem.price / target.price * 100 : 0;

  async function startUpgrade() {
    if (!selectedItem || !target || isRolling) return;
    setResult(null);
    setIsRolling(true);
    await new Promise(resolve => setTimeout(resolve, 1800));
    const success = onUpgrade(selectedIndex, target);
    setResult({ success, target });
    setSelectedIndex(-1);
    setTargetId(null);
    setIsRolling(false);
  }

  return <section className="upgrader-page">
    <div className="section-heading">
      <div><span className="eyebrow">РИСКНИ И ПОЛУЧИ БОЛЬШЕ</span><h2>Апгрейдер</h2></div>
      <span className="section-count">UPGRADE</span>
    </div>
    <p className="upgrader-description">Поставь предмет из инвентаря на более дорогой скин. Чем выше его цена, тем ниже шанс успеха.</p>

    {result && <div className={`upgrade-result ${result.success ? 'upgrade-result-success' : 'upgrade-result-failure'}`} role="status">
      <Sparkles size={18}/>
      {result.success
        ? <>Апгрейд успешен — <strong>{result.target.name}</strong> уже в инвентаре.</>
        : <>Не повезло — предмет для апгрейда потерян.</>}
    </div>}

    <div className="upgrader-panels">
      <section className="upgrade-panel">
        <div className="upgrade-panel-heading"><span>01</span><div><h3>Твой предмет</h3><p>Выбери скин из инвентаря</p></div></div>
        {items.length ? <div className="upgrade-source-list">
          {items.map((item, index) => <button
            className={`upgrade-source${selectedIndex === index ? ' upgrade-source-selected' : ''}`}
            key={`${item.id}-${index}`}
            onClick={() => {
              setSelectedIndex(index);
              setTargetId(null);
              setResult(null);
            }}
            disabled={isRolling}
          >
            <FallbackImage src={item.image} alt={item.name}/>
            <span><strong>{item.name}</strong><small>${item.price.toFixed(2)}</small></span>
          </button>)}
        </div> : <div className="upgrade-empty">В инвентаре пока нет предметов. Открой кейс, чтобы получить первый скин.</div>}
      </section>

      <section className="upgrade-panel upgrade-target-panel">
        <div className="upgrade-panel-heading"><span>02</span><div><h3>Целевой предмет</h3><p>Выбери скин, который хочешь получить</p></div></div>
        {selectedItem ? targets.length ? <>
          <label className="upgrade-target-label" htmlFor="upgrade-target">Доступные предметы дороже ${selectedItem.price.toFixed(2)}</label>
          <select
            id="upgrade-target"
            className="upgrade-target-select"
            value={target?.id ?? ''}
            onChange={event => {
              setTargetId(Number(event.target.value));
              setResult(null);
            }}
            disabled={isRolling}
          >
            {targets.map(skin => <option key={skin.id} value={skin.id}>{skin.name} — ${skin.price.toFixed(2)}</option>)}
          </select>
          {target && <div className="upgrade-target-preview">
            <FallbackImage src={target.image} alt={target.name}/>
            <div><strong>{target.name}</strong><span>ЦЕНА ЦЕЛИ</span><b>${target.price.toFixed(2)}</b></div>
          </div>}
        </> : <div className="upgrade-empty">Для этого предмета нет более дорогой цели.</div>
          : <div className="upgrade-empty">Сначала выбери предмет из инвентаря.</div>}

        <div className="upgrade-chance">
          <div><span>ШАНС УСПЕХА</span><strong>{chance ? `${chance.toFixed(2)}%` : '—'}</strong></div>
          <div className="upgrade-chance-track"><span style={{ width: `${chance}%` }}/></div>
          <small><CircleHelp size={13}/> Шанс рассчитывается по соотношению цены предмета и цели.</small>
        </div>
        <button className="primary-btn upgrade-submit" disabled={!selectedItem || !target || isRolling} onClick={startUpgrade}>
          <ArrowUpRight size={16}/> {isRolling ? 'АПГРЕЙД...' : 'ПРОВЕРИТЬ УДАЧУ'} {target && <ArrowRight size={15}/>}
        </button>
      </section>
    </div>
    {isRolling && <div className="upgrade-roll-backdrop" role="dialog" aria-modal="true" aria-label="Выполняется апгрейд">
      <div className="upgrade-roll-card"><div className="upgrade-roll-icon"><ArrowUpRight size={28}/></div><span className="eyebrow">АПГРЕЙД ПРЕДМЕТА</span><h2>Проверяем удачу...</h2><div className="upgrade-roll-track"><span/></div><p>Не закрывай страницу</p></div>
    </div>}
  </section>;
}
