import { describe, expect, it } from 'vitest';
import { effectiveStats, getAffinity, resolveClash } from '../../src/game/battle.js';
import { TYPES, getCard } from '../../src/game/cards.js';

const clash = (a, b, hpA = 20, hpB = 20) => resolveClash(getCard(a), getCard(b), hpA, hpB);

describe('タイプの相性', () => {
  it('火→草→岩→雷→水→火 の順に有利', () => {
    const cycle = ['fire', 'grass', 'rock', 'thunder', 'water', 'fire'];
    for (let i = 0; i < 5; i += 1) {
      expect(getAffinity(cycle[i], cycle[i + 1])).toBe('advantage');
      expect(getAffinity(cycle[i + 1], cycle[i])).toBe('disadvantage');
    }
  });

  it('どのタイプも有利1・不利1・互角3', () => {
    const types = Object.keys(TYPES);
    for (const self of types) {
      const list = types.map((other) => getAffinity(self, other)).sort();
      expect(list).toEqual(['advantage', 'disadvantage', 'neutral', 'neutral', 'neutral']);
    }
  });

  it('有利は1.5倍、不利は0.75倍（四捨五入）で、3つの数値すべてに効く', () => {
    const card = { attack: 4, heal: 2, defense: 3 };
    expect(effectiveStats(card, 'advantage')).toEqual({ attack: 6, heal: 3, defense: 5 });
    expect(effectiveStats(card, 'neutral')).toEqual(card);
    expect(effectiveStats(card, 'disadvantage')).toEqual({ attack: 3, heal: 2, defense: 2 });
  });
});

describe('カードの勝負', () => {
  it('相性をかけた攻撃から防御を引いた分だけ減る', () => {
    // 火4×1.5=6 対 草の防御1×0.75→1 / 草4×0.75=3 対 火の防御0
    const result = clash('flameLizard', 'vineSnake');
    expect(result.ai).toMatchObject({ affinity: 'disadvantage', damage: 5, hp: 15 });
    expect(result.player).toMatchObject({ affinity: 'advantage', damage: 3, hp: 17 });
  });

  it('防御が攻撃を上回ってもHPは増えない', () => {
    expect(clash('whirlTurtle', 'rockGolem').player).toMatchObject({ damage: 0, hp: 20 });
  });

  it('貫通は防御を無視する', () => {
    // 火8×0.75=6。水ガメの防御4×1.5=6 で本来は0
    expect(clash('flameDragon', 'whirlTurtle').ai).toMatchObject({ damage: 6, hp: 14 });
  });

  it('回復封じの相手には回復できない', () => {
    // 蜘蛛3 → ウサギは3ダメージ、回復4は封じられる
    const result = clash('leafRabbit', 'shockSpider', 10, 10);
    expect(result.player).toMatchObject({ damage: 3, healed: 0, healSealed: true, hp: 7 });
  });

  it('回復はHPの上限を超えない', () => {
    expect(clash('leafRabbit', 'dropSlime', 20, 20).player).toMatchObject({ healed: 1, hp: 20 });
    expect(clash('leafRabbit', 'dropSlime', 10, 20).player).toMatchObject({ healed: 4, hp: 13 });
  });

  it('HPが0になったら回復できない', () => {
    expect(clash('leafRabbit', 'boltWolf', 5, 20).player).toMatchObject({ healed: 0, hp: 0 });
  });
});
