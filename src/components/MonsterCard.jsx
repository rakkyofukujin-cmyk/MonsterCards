import { ABILITIES, TYPES } from '../game/cards.js';

export const STAT_LABELS = [
  ['attack', '攻'],
  ['heal', '回'],
  ['defense', '防'],
];

/** モンスターのカード1枚。stats を渡すと相性をかけた数値を表示する。 */
export default function MonsterCard({ card, stats = card, as: Tag = 'div', className = '', ...rest }) {
  const type = TYPES[card.type];
  return (
    <Tag className={`card type-${card.type} ${card.rarity} ${className}`} {...rest}>
      <span className="card-head">
        <span className="card-type">
          {type.icon}
          {type.name}
        </span>
        {card.rarity === 'rare' && <span className="card-rare">レア</span>}
      </span>
      <span className="card-art" aria-hidden="true">
        {card.icon}
      </span>
      <span className="card-name">{card.name}</span>
      <span className="card-stats">
        {STAT_LABELS.map(([key, label]) => (
          <span key={key} className={`stat ${key} ${stats[key] === 0 ? 'zero' : ''}`}>
            <span className="stat-label">{label}</span>
            <b>{stats[key]}</b>
          </span>
        ))}
      </span>
      <span className="card-ability">{card.ability && ABILITIES[card.ability].name}</span>
    </Tag>
  );
}
