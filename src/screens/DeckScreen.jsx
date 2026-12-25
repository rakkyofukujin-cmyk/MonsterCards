import MonsterCard from '../components/MonsterCard.jsx';
import TypeChart from '../components/TypeChart.jsx';
import { DECK_TOTAL_LIMIT } from '../game/balance.js';
import { ABILITIES, CARDS, cardTotal } from '../game/cards.js';
import { STARTER_DECK, countCards, deckTotals } from '../game/deck.js';

export default function DeckScreen({ backLabel, onBack }) {
  const totals = deckTotals(STARTER_DECK);
  const counts = countCards(STARTER_DECK);

  return (
    <main className="deck-screen">
      <header className="screen-head">
        <h1>初期デッキ</h1>
        <button onClick={onBack}>{backLabel}</button>
      </header>
      <section className="panel" aria-label="デッキの合計" data-testid="deck-totals">
        <p className="deck-total">
          合計 <b>{totals.total}</b> / {DECK_TOTAL_LIMIT}
          <span>（{STARTER_DECK.length}枚）</span>
        </p>
        <p>
          攻撃 {totals.attack}・回復 {totals.heal}・防御 {totals.defense}
        </p>
        <p className="muted">AIも同じデッキを使います。</p>
      </section>
      <ul className="deck-list">
        {CARDS.filter((card) => counts[card.id]).map((card) => (
          <li key={card.id} data-testid="deck-card">
            <MonsterCard card={card} />
            <p>
              <b>×{counts[card.id]}枚</b>
              <span>{card.role}</span>
              <span>1枚の合計 {cardTotal(card)}</span>
            </p>
          </li>
        ))}
      </ul>
      <section className="panel">
        <h2>特殊能力</h2>
        <dl className="abilities">
          {Object.values(ABILITIES).map((ability) => (
            <div key={ability.name}>
              <dt>{ability.name}</dt>
              <dd>{ability.description}</dd>
            </div>
          ))}
        </dl>
      </section>
      <TypeChart />
    </main>
  );
}
