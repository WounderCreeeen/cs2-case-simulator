import { rarityLabels } from '../data/skins';
export default function RarityBadge({ rarity }) {
  return <span className={`rarity-badge rarity-${rarity}`}>{rarityLabels[rarity] || rarity}</span>;
}
