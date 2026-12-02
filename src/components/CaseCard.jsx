import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import FallbackImage from './FallbackImage';

export default function CaseCard({ item, onOpen, disabled, isAuthenticated, authLoading }) {
  const needsLogin = !authLoading && !isAuthenticated;

  return <article className={`case-card theme-${item.theme}`}>
    {item.tag && <span className="case-tag">{item.tag}</span>}
    <div className="case-glow"></div>
    <div className="case-art"><FallbackImage src={item.image} alt={item.name}/><div className="case-box-shape"></div></div>
    <div className="case-details"><div><h3>{item.name}</h3><p>{item.subtitle}</p></div><span className="case-price">${item.price.toFixed(2)}</span></div>
    <button className="open-case-btn" disabled={authLoading || (isAuthenticated && disabled)} onClick={() => onOpen(item)}>
      {authLoading ? 'ПРОВЕРКА ВХОДА...' : needsLogin ? <><LockKeyhole size={15}/> ВОЙТИ ДЛЯ ОТКРЫТИЯ</> : disabled ? <><LockKeyhole size={15}/> НЕ ХВАТАЕТ</> : <>ОТКРЫТЬ КЕЙС <ArrowUpRight size={16}/></>}
    </button>
  </article>;
}
