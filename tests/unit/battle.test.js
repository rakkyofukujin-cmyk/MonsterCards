import { describe, expect, it } from 'vitest';
import {
  NO_EFFECTS,
  effectiveStats,
  getAffinity,
  getStage,
  prepareCard,
  resolveClash,
} from '../../src/game/battle.js';
import { TYPES, getCard } from '../../src/game/cards.js';

const clash = (a, b, { hpA = 20, hpB = 20, turn = 1, effects = NO_EFFECTS } = {}) =>
  resolveClash(
    { card: getCard(a), hp: hpA, effects },
    { card: getCard(b), hp: hpB, effects: NO_EFFECTS },
    turn,
  );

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

  it('有利は1.25倍、不利は0.75倍（四捨五入）で、3つの数値すべてに効く', () => {
    const card = { attack: 4, heal: 2, defense: 3 };
    expect(effectiveStats(card, 'advantage')).toEqual({ attack: 5, heal: 3, defense: 4 });
    expect(effectiveStats(card, 'neutral')).toEqual(card);
    expect(effectiveStats(card, 'disadvantage')).toEqual({ attack: 3, heal: 2, defense: 2 });
  });
});

describe('ターンごとの進化', () => {
  it('1〜3・4〜7・8〜10ターンで形態が変わる', () => {
    const stages = Array.from({ length: 10 }, (_, i) => getStage(i + 1));
    expect(stages).toEqual([0, 0, 0, 1, 1, 1, 1, 2, 2, 2]);
  });

  it('遅いターンほど、得意な数値だけが上がる', () => {
    const at = (id, turn) => prepareCard(getCard(id), turn).stats;
    expect([1, 4, 8].map((turn) => at('flameLizard', turn).attack)).toEqual([4, 5, 6]);
    expect([1, 4, 8].map((turn) => at('leafRabbit', turn).heal)).toEqual([4, 5, 6]);
    expect(at('rockGolem', 8)).toEqual({ attack: 1, heal: 0, defense: 5 });
  });

  it('出すターンで特殊能力の種類が変わるカードがある', () => {
    const abilities = [1, 4, 8].map((turn) => prepareCard(getCard('seaKing'), turn).ability);
    expect(abilities).toEqual(['charge', 'seal', 'pierce']);
  });
});

describe('チャージとコンボ', () => {
  const effects = (type, count, charge = 0) => ({ charge, combo: { type, count } });

  it('チャージは次に出すカードの攻撃に足される', () => {
    expect(clash('emberBat', 'rockGolem').player.effects.charge).toBe(2);
    expect(clash('flameLizard', 'rockGolem').player.effects.charge).toBe(0);
    // (4+2) − 岩の防御3
    const charged = clash('flameLizard', 'rockGolem', { effects: effects(null, 0, 2) });
    expect(charged.ai.damage).toBe(3);
  });

  it('前のターンと同じタイプなら、続けた枚数に応じて上がる（3連続で最大）', () => {
    const lizard = getCard('flameLizard');
    const bonus = (combo) => prepareCard(lizard, 1, combo).bonus.combo;
    expect(bonus(effects('fire', 1))).toBe(1);
    expect(bonus(effects('fire', 2))).toBe(2);
    expect(bonus(effects('fire', 5))).toBe(2);
    expect(bonus(effects('water', 2))).toBe(0);
  });

  it('違うタイプを出すと連続が1に戻る', () => {
    const result = clash('flameLizard', 'rockGolem', { effects: effects('water', 3) });
    expect(result.player.effects.combo).toEqual({ type: 'fire', count: 1 });
  });

  it('進化・コンボ・チャージを足してから、相性をかける', () => {
    // (4+1+1+2)×1.25=10
    const result = clash('flameLizard', 'vineSnake', { turn: 4, effects: effects('fire', 1, 2) });
    expect(result.player.stats.attack).toBe(10);
  });
});

describe('カードの勝負', () => {
  it('相性をかけた攻撃から防御を引いた分だけ減る', () => {
    // 火4×1.25=5 対 草の防御1×0.75→1 / 草5×0.75→4 対 火の防御0
    const result = clash('flameLizard', 'vineSnake');
    expect(result.ai).toMatchObject({ affinity: 'disadvantage', damage: 4, hp: 16 });
    expect(result.player).toMatchObject({ affinity: 'advantage', damage: 4, hp: 16 });
  });

  it('防御が攻撃を上回ってもHPは増えない', () => {
    expect(clash('whirlTurtle', 'rockGolem').player).toMatchObject({ damage: 0, hp: 20 });
  });

  it('貫通は防御を無視する（ドラゴンは8ターン目から）', () => {
    // (8+1)×0.75→7 − 亀(4+1)×1.25→6 ＝ 1
    expect(clash('flameDragon', 'whirlTurtle', { turn: 7 }).ai.damage).toBe(1);
    // (8+2)×0.75→8 をそのまま受ける
    expect(clash('flameDragon', 'whirlTurtle', { turn: 8 }).ai.damage).toBe(8);
  });

  it('回復封じの相手には回復できない', () => {
    const result = clash('leafRabbit', 'shockSpider', { hpA: 10 });
    expect(result.player).toMatchObject({ damage: 3, healed: 0, healSealed: true, hp: 7 });
  });

  it('回復はHPの上限を超えない', () => {
    expect(clash('leafRabbit', 'dropSlime').player).toMatchObject({ healed: 1, hp: 20 });
    expect(clash('leafRabbit', 'dropSlime', { hpA: 10 }).player).toMatchObject({
      healed: 4,
      hp: 13,
    });
  });

  it('HPが0になったら回復できない', () => {
    expect(clash('leafRabbit', 'boltWolf', { hpA: 3 }).player).toMatchObject({ healed: 0, hp: 0 });
  });
});
