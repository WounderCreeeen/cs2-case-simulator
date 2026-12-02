import RarityBadge from './RarityBadge';
import FallbackImage from './FallbackImage';

export default function SkinCard({ skin, compact = false }) {
  return <article className={`skin-card ${compact ? 'compact' : ''}`} style={{'--skin-color': skin.color}}>
    <div className="skin-art"><FallbackImage src={skin.image} alt={skin.name}/><i>{skin.weapon}</i></div>
    <div className="skin-info"><strong>{skin.name}</strong><RarityBadge rarity={skin.rarity}/><b>${skin.price.toFixed(2)}</b></div>
  </article>;
}
