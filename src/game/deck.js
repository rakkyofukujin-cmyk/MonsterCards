import { DECK_SIZE, DECK_TOTAL_LIMIT, STARTER_DECK_COUNTS } from './balance.js';
import { cardTotal, getCard, isKnownCard } from './cards.js';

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

/** デッキの問題点を返す。空配列なら使えるデッキ。 */
export function validateDeck(deck) {
  if (!deck.every(isKnownCard)) return ['知らないカードが入っています'];
  const errors = [];
  if (deck.length !== DECK_SIZE) errors.push(`デッキは${DECK_SIZE}枚にしてください`);
  if (deckTotals(deck).total > DECK_TOTAL_LIMIT) {
    errors.push(`数値の合計は${DECK_TOTAL_LIMIT}までです`);
  }
  return errors;
}
