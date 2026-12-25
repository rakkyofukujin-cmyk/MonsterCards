import { describe, expect, it } from 'vitest';
import { CARD_STATS, DECK_SIZE, DECK_TOTAL_LIMIT } from '../../src/game/balance.js';
import { ABILITIES, CARDS, TYPES, cardTotal } from '../../src/game/cards.js';
import { STARTER_DECK, countCards, deckTotals, validateDeck } from '../../src/game/deck.js';
import { createGame } from '../../src/game/engine.js';
import { pickRewardCard } from '../../src/game/reward.js';
import { seededRng } from './helpers.js';

describe('カード', () => {
  it('10種類で、5タイプがそろい、数値とカードが対応している', () => {
    expect(CARDS).toHaveLength(10);
    expect(new Set(CARDS.map((card) => card.type))).toEqual(new Set(Object.keys(TYPES)));
    expect(CARDS.map((card) => card.id).sort()).toEqual(Object.keys(CARD_STATS).sort());
  });

  it('特殊能力は2種類', () => {
    const used = new Set(CARDS.map((card) => card.ability).filter(Boolean));
    expect(used).toEqual(new Set(Object.keys(ABILITIES)));
    expect(used.size).toBe(2);
  });

  it('レアはどのノーマルよりも数値が大きい', () => {
    const totals = (rarity) => CARDS.filter((c) => c.rarity === rarity).map(cardTotal);
    expect(Math.min(...totals('rare'))).toBeGreaterThan(Math.max(...totals('normal')));
  });
});

describe('デッキ', () => {
  it('初期デッキは20枚・合計100で、レアは1枚ずつ', () => {
    expect(STARTER_DECK).toHaveLength(DECK_SIZE);
    expect(deckTotals(STARTER_DECK).total).toBe(DECK_TOTAL_LIMIT);
    expect(validateDeck(STARTER_DECK)).toEqual([]);
    const counts = countCards(STARTER_DECK);
    for (const card of CARDS.filter((c) => c.rarity === 'rare')) expect(counts[card.id]).toBe(1);
  });

  it('合計が100を超えるデッキは使えない', () => {
    // 合計4のカードを合計5のカードに替える → 101
    const over = [...STARTER_DECK];
    over[over.indexOf('flameLizard')] = 'boltWolf';
    expect(deckTotals(over).total).toBe(101);
    expect(validateDeck(over)).toHaveLength(1);
    expect(() => createGame({ playerDeck: over })).toThrow();
  });

  it('枚数違い・知らないカードのデッキは使えない', () => {
    expect(validateDeck(STARTER_DECK.slice(1))).toHaveLength(1);
    expect(validateDeck([...STARTER_DECK.slice(1), 'unknown'])).toHaveLength(1);
  });
});

describe('勝利報酬', () => {
  it('レアは出にくいが、出ることはある', () => {
    const rng = seededRng(1);
    const counts = countCards(Array.from({ length: 5000 }, () => pickRewardCard(rng)));
    const average = (rarity) => {
      const cards = CARDS.filter((card) => card.rarity === rarity);
      return cards.reduce((sum, card) => sum + (counts[card.id] ?? 0), 0) / cards.length;
    };
    expect(average('rare')).toBeGreaterThan(0);
    expect(average('rare')).toBeLessThan(average('normal') / 2);
  });
});
