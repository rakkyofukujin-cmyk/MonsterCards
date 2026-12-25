import { DECK_MIN_PER_TYPE, DECK_SIZE, DECK_TOTAL_LIMIT, STARTER_DECK_COUNTS } from './balance.js';
import { TYPES, cardTotal, getCard, isKnownCard } from './cards.js';

export const STARTER_DECK = Object.entries(STARTER_DECK_COUNTS).flatMap(([id, count]) =>
  Array(count).fill(id),
);

export function deckTotals(deck) {
  const totals = { attack: 0, heal: 0, defense: 0, total: 0 };
  for (const id of deck) {
    const card = getCard(id);
    totals.attack += card.attack;
    totals.heal += card.heal;
    totals.defense += card.defense;
    totals.total += cardTotal(card);
  }
  return totals;
}

export function countCards(deck) {
  const counts = {};
  for (const id of deck) counts[id] = (counts[id] ?? 0) + 1;
  return counts;
}

/** タイプごとの枚数 */
export function countTypes(deck) {
  const counts = Object.fromEntries(Object.keys(TYPES).map((type) => [type, 0]));
  for (const id of deck) counts[getCard(id).type] += 1;
  return counts;
}

/**
 * デッキの問題点を返す。空配列なら使えるデッキ。
 * collection を渡すと、持っている枚数を超えていないかも調べる。
 */
export function validateDeck(deck, collection = null) {
  if (!deck.every(isKnownCard)) return ['知らないカードが入っています'];
  const errors = [];
  if (deck.length !== DECK_SIZE) errors.push(`デッキは${DECK_SIZE}枚にしてください`);
  if (deckTotals(deck).total > DECK_TOTAL_LIMIT) {
    errors.push(`数値の合計は${DECK_TOTAL_LIMIT}までです`);
  }
  const lacking = Object.entries(countTypes(deck)).filter(([, count]) => count < DECK_MIN_PER_TYPE);
  if (lacking.length > 0) {
    const names = lacking.map(([type]) => TYPES[type].name).join('・');
    errors.push(`${names}のカードを${DECK_MIN_PER_TYPE}枚以上入れてください`);
  }
  if (collection) {
    for (const [id, count] of Object.entries(countCards(deck))) {
      if (count > (collection[id] ?? 0)) errors.push(`${getCard(id).name}の枚数が足りません`);
    }
  }
  return errors;
}
