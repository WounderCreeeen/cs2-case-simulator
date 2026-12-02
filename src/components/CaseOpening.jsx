import { useEffect, useMemo, useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import SkinCard from './SkinCard';
import FallbackImage from './FallbackImage';

export default function CaseOpening({ caseItem, result, dropPool, onClose, onSell, onKeep }) {
  const [rolling, setRolling] = useState(true);
  const winnerIndex = 44;
  const rouletteItems = useMemo(() => {
    const otherDrops = dropPool.filter(skin => skin.id !== result.id);
    return Array.from({ length: 49 }, (_, index) => {
      if (index === winnerIndex) return result;
      return otherDrops[Math.floor(Math.random() * otherDrops.length)] || result;
    });
  }, [dropPool, result, winnerIndex]);

  useEffect(() => {
    setRolling(true);
    const timer = setTimeout(() => setRolling(false), 2800);
    return () => clearTimeout(timer);
  }, [result?.id, caseItem?.id]);
  if (!caseItem || !result) return null;
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && !rolling && onClose()}>
    <div className="opening-modal">
      <button className="modal-close" onClick={onClose}><X size={20}/></button>
      <span className="eyebrow">ОТКРЫТИЕ КЕЙСА</span><h2>{rolling ? 'Ищем твой дроп...' : 'ТВОЙ ВЫИГРЫШ!'}</h2>
      <div className={`roulette ${rolling ? 'rolling' : 'stopped'}`}>
        <div className="roulette-marker"></div>
        <div
          className="roulette-strip"
          style={{ '--roulette-target': `-${50 + winnerIndex * 109}px` }}
        >
          {rouletteItems.map((skin, index) => (
            <div className="roulette-item" key={`${index}-${skin.id}`}>
              <FallbackImage src={skin.image} alt={skin.name}/>
              <small>{skin.name}</small>
            </div>
          ))}
        </div>
        {!rolling && <div className="winner-skin"><SkinCard skin={result}/></div>}
      </div>
      {!rolling && <div className="win-actions"><p><Sparkles size={16}/> Предмет добавлен в твой инвентарь</p><div><button className="secondary-btn" onClick={onSell}>Продать за ${result.price.toFixed(2)}</button><button className="primary-btn" onClick={onKeep}>Забрать предмет</button></div></div>}
      {rolling && <p className="rolling-hint">Удача уже рядом. Подожди немного...</p>}
    </div>
  </div>;
}
