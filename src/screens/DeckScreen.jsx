import DeckErrors from '../components/DeckErrors.jsx';
import MonsterCard from '../components/MonsterCard.jsx';
import TypeChart from '../components/TypeChart.jsx';
import {
  COMBO_BONUS,
  DECK_MIN_PER_TYPE,
  DECK_SIZE,
  DECK_TOTAL_LIMIT,
  EVOLUTION_STAGES,
} from '../game/balance.js';
import { ABILITIES, CARDS, TYPES, cardTotal, isKnownCard } from '../game/cards.js';
import { STARTER_DECK, countCards, countTypes, deckTotals } from '../game/deck.js';

function TypeCounts({ deck }) {
  return (
    <ul className="type-counts" aria-label="タイプごとの枚数" data-testid="type-counts">
      {Object.entries(countTypes(deck)).map(([type, count]) => {
        const ok = count >= DECK_MIN_PER_TYPE;
        return (
          <li key={type} data-testid={`type-${type}`}>
            <span>
              {TYPES[type].icon}
              {TYPES[type].name} <b>{count}</b>枚
            </span>
            <span className={ok ? 'ok' : 'lacking'}>
              {ok ? '✓ OK' : `あと${DECK_MIN_PER_TYPE - count}枚`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function DeckCard({ card, inDeck, owned, full, onAdd, onRemove }) {
  const stageAbilities = card.abilities.map((ability) => (ability ? ABILITIES[ability].name : 'なし'));
  const changes = new Set(stageAbilities).size > 1;
  return (
    <li data-testid={`deck-card-${card.id}`} className={owned === 0 ? 'not-owned' : ''}>
      <MonsterCard card={card} />
      <p>
        <b>
          デッキ {inDeck} / 所持 {owned}
        </b>
        <span>
          {card.role}・合計 {cardTotal(card)}
        </span>
        {changes && <span>{stageAbilities.join('→')}</span>}
      </p>
      <div className="deck-steps">
        <button aria-label={`${card.name}を減らす`} disabled={inDeck === 0} onClick={onRemove}>
          −
        </button>
        <button
          aria-label={`${card.name}を増やす`}
          disabled={full || inDeck >= owned}
          onClick={onAdd}
        >
          ＋
        </button>
      </div>
    </li>
  );
}

export default function DeckScreen({ save, errors, inBattle, onChange, onBack }) {
  const deck = save.deck.filter(isKnownCard);
  const totals = deckTotals(deck);
  const counts = countCards(deck);

  return (
    <main className="deck-screen">
      <header className="screen-head">
        <h1>デッキ編集</h1>
        <button onClick={onBack}>{inBattle ? '対戦にもどる' : 'タイトルにもどる'}</button>
      </header>
      <section className="panel deck-summary" aria-label="デッキの合計" data-testid="deck-totals">
        <p className="deck-total">
          合計 <b>{totals.total}</b> / {DECK_TOTAL_LIMIT}
          <span>
            （{deck.length} / {DECK_SIZE}枚）
          </span>
        </p>
        <p>
          攻撃 {totals.attack}・回復 {totals.heal}・防御 {totals.defense}
        </p>
        <TypeCounts deck={deck} />
        {errors.length > 0 ? (
          <DeckErrors errors={errors} />
        ) : (
          <p className="deck-ok">✓ このデッキで対戦できます</p>
        )}
      </section>
      <p className="muted">
        各タイプ{DECK_MIN_PER_TYPE}枚以上、残りは自由に組めます。変更は自動で保存され、
        {inBattle ? '次の対戦から使われます。' : '対戦で使われます。'}AIは初期デッキを使います。
      </p>
      <ul className="deck-list">
        {CARDS.map((card) => (
          <DeckCard
            key={card.id}
            card={card}
            inDeck={counts[card.id] ?? 0}
            owned={save.collection[card.id] ?? 0}
            full={deck.length >= DECK_SIZE}
            onAdd={() => onChange([...deck, card.id])}
            onRemove={() => onChange(deck.toSpliced(deck.indexOf(card.id), 1))}
          />
        ))}
      </ul>
      <button onClick={() => onChange([...STARTER_DECK])}>初期デッキにもどす</button>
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
      <section className="panel">
        <h2>進化とコンボ</h2>
        <dl className="abilities">
          <div>
            <dt>進化</dt>
            <dd>
              出すターンが遅いほど、得意な数値が上がる（
              {EVOLUTION_STAGES.map(({ fromTurn, bonus }) => `${fromTurn}ターン目から+${bonus}`).join('、')}
              ）。特殊能力が変わるカードもある
            </dd>
          </div>
          <div>
            <dt>コンボ</dt>
            <dd>
              前のターンと同じタイプを続けて出すと、得意な数値が上がる（2連続+{COMBO_BONUS[1]}、3連続以上+
              {COMBO_BONUS[2]}）
            </dd>
          </div>
        </dl>
      </section>
      <TypeChart />
    </main>
  );
}
