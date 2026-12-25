import { ABILITIES, TYPES } from '../game/cards.js';

const STAT_LABELS = [
  ['attack', '攻'],
  ['heal', '回'],
  ['defense', '防'],
];

/**
 * モンスターのカード1枚。
 * stats と ability を渡すと、出すターンや相性を反映した内容を表示する。
 */
export default function MonsterCard({
  card,
  stats = card,
  ability = card.abilities[0],
  note,
  as: Tag = 'div',
  className = '',
  ...rest
}) {
  const type = TYPES[card.type];
  return (
    <Tag className={`card type-${card.type} rarity-${card.rarity} ${className}`} {...rest}>
      <span className="card-head">
        <span className="card-type">
          {type.icon}
          {type.name}
        </span>
        <span className="card-rarity" role="img" aria-label={`レア度${card.rarity}`}>
          {'★'.repeat(card.rarity)}
        </span>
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
      <span className="card-ability">{ability && ABILITIES[ability].name}</span>
      {note !== undefined && <span className="card-note">{note}</span>}
    </Tag>
  );
}
