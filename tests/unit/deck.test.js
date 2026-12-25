import { describe, expect, it } from 'vitest';
import {
  ABILITY_COST,
  CARD_STATS,
  DECK_SIZE,
  DECK_TOTAL_LIMIT,
  PACK_SIZE,
  RARITY_POWER,
  RARITY_RATES,
} from '../../src/game/balance.js';
import {
  ABILITIES,
  CARDS,
  RARITIES,
  TYPES,
  abilityCost,
  cardTotal,
  getCard,
} from '../../src/game/cards.js';
import { STARTER_DECK, countCards, countTypes, deckTotals, validateDeck } from '../../src/game/deck.js';
import { createGame } from '../../src/game/engine.js';
import { openPack, rollRarity } from '../../src/game/pack.js';
import { seededRng } from './helpers.js';

describe('カード', () => {
  it('12種類で、5タイプがそろい、数値とカードが対応している', () => {
    expect(CARDS).toHaveLength(12);
    expect(new Set(CARDS.map((card) => card.type))).toEqual(new Set(Object.keys(TYPES)));
    expect(CARDS.map((card) => card.id).sort()).toEqual(Object.keys(CARD_STATS).sort());
  });

  it('特殊能力はすべてどれかのカードが持っている', () => {
    const used = new Set(CARDS.flatMap((card) => card.abilities).filter(Boolean));
    expect(used).toEqual(new Set(Object.keys(ABILITIES)));
  });

  it('レア度は1〜6がそろい、高いほど強さの予算が大きい', () => {
    expect(new Set(CARDS.map((card) => card.rarity))).toEqual(new Set(RARITIES));
    for (const rarity of RARITIES.slice(1)) {
      expect(RARITY_POWER[rarity]).toBeGreaterThan(RARITY_POWER[rarity - 1]);
    }
  });

  it('特殊能力が強いほど、その分だけ数値が低い', () => {
    expect(ABILITY_COST.pierce).toBeGreaterThan(ABILITY_COST.seal);
    expect(ABILITY_COST.seal).toBeGreaterThan(ABILITY_COST.charge);
    for (const card of CARDS) {
      expect(cardTotal(card), card.name).toBe(RARITY_POWER[card.rarity] - abilityCost(card));
    }
  });
});

describe('デッキ', () => {
  it('初期デッキは20枚・合計100で、使えるデッキ', () => {
    expect(STARTER_DECK).toHaveLength(DECK_SIZE);
    expect(deckTotals(STARTER_DECK).total).toBe(DECK_TOTAL_LIMIT);
    expect(validateDeck(STARTER_DECK)).toEqual([]);
  });

  it('合計が100を超えるデッキは使えない', () => {
    // 合計4のカードを、同じタイプの合計6のカードに替える → 102
    const over = [...STARTER_DECK];
    over[over.indexOf('dropSlime')] = 'whirlTurtle';
    expect(deckTotals(over).total).toBe(102);
    expect(validateDeck(over)).toHaveLength(1);
    expect(() => createGame({ playerDeck: over })).toThrow();
  });

  it('枚数違い・知らないカードのデッキは使えない', () => {
    expect(validateDeck(STARTER_DECK.slice(1))).toEqual(['デッキは20枚にしてください']);
    expect(validateDeck([...STARTER_DECK.slice(1), 'unknown'])).toHaveLength(1);
  });

  it('どれかのタイプが3枚未満のデッキは使えず、3枚あれば使える', () => {
    const swap = (deck, from, to) => deck.with(deck.indexOf(from), to);
    const three = swap(STARTER_DECK, 'boltWolf', 'rockGolem');
    expect(countTypes(three)).toEqual({ fire: 4, grass: 4, rock: 5, thunder: 3, water: 4 });
    expect(validateDeck(three)).toEqual([]);
    const two = swap(three, 'boltWolf', 'rockGolem');
    expect(validateDeck(two)).toEqual(['雷のカードを3枚以上入れてください']);
    expect(() => createGame({ playerDeck: two })).toThrow();
  });

  it('持っている枚数を超えるデッキは使えない', () => {
    const collection = countCards(STARTER_DECK);
    expect(validateDeck(STARTER_DECK, collection)).toEqual([]);
    expect(validateDeck(STARTER_DECK, { ...collection, rockGolem: 2 })).toHaveLength(1);
  });
});

describe('カードパック', () => {
  it('出現率は指示どおりで、合計100%', () => {
    expect(RARITY_RATES).toEqual({ 1: 50, 2: 30, 3: 12, 4: 5, 5: 2, 6: 1 });
    expect(Object.values(RARITY_RATES).reduce((a, b) => a + b)).toBe(100);
  });

  it.each([
    [0, 1],
    [0.499, 1],
    [0.501, 2],
    [0.799, 2],
    [0.801, 3],
    [0.919, 3],
    [0.921, 4],
    [0.969, 4],
    [0.971, 5],
    [0.989, 5],
    [0.991, 6],
    [0.999, 6],
  ])('乱数 %s なら ★%s', (roll, rarity) => {
    expect(rollRarity(() => roll)).toBe(rarity);
  });

  it('パックは5枚で、中身のレア度が出現率に従う', () => {
    const rng = seededRng(1);
    const counts = {};
    const packs = 40000;
    for (let i = 0; i < packs; i += 1) {
      const pack = openPack(rng);
      expect(pack).toHaveLength(PACK_SIZE);
      for (const id of pack) counts[getCard(id).rarity] = (counts[getCard(id).rarity] ?? 0) + 1;
    }
    for (const rarity of RARITIES) {
      const percent = (counts[rarity] / (packs * PACK_SIZE)) * 100;
      expect(Math.abs(percent - RARITY_RATES[rarity])).toBeLessThan(0.5);
    }
  });
});
