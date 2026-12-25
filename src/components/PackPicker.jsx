import { useState } from 'react';
import { ABILITIES, getCard } from '../game/cards.js';
import MonsterCard from './MonsterCard.jsx';

const abilityText = (card) => {
  const names = card.abilities.map((ability) => (ability ? ABILITIES[ability].name : 'なし'));
  return new Set(names).size === 1 ? names[0] : names.join('→');
};

/** パックの5枚から1枚を選ぶ。選んだあとは、手に入れたカードを見せる。 */
export default function PackPicker({ pack, pickedCardId, onPick }) {
  const [selected, setSelected] = useState(null);

  if (pickedCardId) {
    return (
      <div className="pack" data-testid="picked" role="status">
        <p>{getCard(pickedCardId).name}をコレクションに加えました</p>
        <MonsterCard card={getCard(pickedCardId)} className="picked" />
      </div>
    );
  }
  if (!pack) return null;

  const card = selected === null ? null : getCard(pack[selected]);
  return (
    <div className="pack" data-testid="pack">
      <h2>カードパック</h2>
      <p>{pack.length}枚から1枚を選んでください。残りは手に入りません。</p>
      <div className="pack-cards">
        {pack.map((cardId, index) => (
          <MonsterCard
            key={index}
            as="button"
            card={getCard(cardId)}
            className={index === selected ? 'selected' : ''}
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          />
        ))}
      </div>
      {card && (
        <p data-testid="pack-detail">
          {card.name}（★{card.rarity}・{card.role}）特殊能力：{abilityText(card)}
        </p>
      )}
      <button className="primary" disabled={!card} onClick={() => onPick(card.id)}>
        このカードをもらう
      </button>
    </div>
  );
}
