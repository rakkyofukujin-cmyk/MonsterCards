import { describe, expect, it } from 'vitest';
import { chooseAiCard, isStrongCard } from '../../src/game/ai.js';
import { MAX_TURNS } from '../../src/game/balance.js';
import { STARTER_DECK } from '../../src/game/deck.js';
import { canDraw, createGame, drawCard, endTurn, playTurn, usedCards } from '../../src/game/engine.js';
import { seededRng } from './helpers.js';

const entries = (...ids) => ids.map((cardId, uid) => ({ cardId, uid }));

/** 手札だけを差し替えた対戦 */
function setup({ turn = 1, playerHp = 20, aiHp = 20, playerCard, aiCard }) {
  const game = createGame({ rng: seededRng(1) });
  return {
    ...game,
    turn,
    player: { ...game.player, hp: playerHp, hand: entries(playerCard) },
    ai: { ...game.ai, hp: aiHp, hand: entries(aiCard), deck: [] },
  };
}

function playOut(seed) {
  const rng = seededRng(seed);
  let game = createGame({ rng });
  while (game.status === 'playing') {
    game = drawCard(game);
    const { hand } = game.player;
    game = endTurn(playTurn(game, hand[Math.floor(rng() * hand.length)].uid, rng));
    expect(game.field).toBeNull();
  }
  return game;
}

describe('対戦の準備', () => {
  it('HP20・手札5枚・デッキ残り15枚で始まる', () => {
    const game = createGame({ rng: seededRng(1) });
    for (const side of [game.player, game.ai]) {
      expect(side.hp).toBe(20);
      expect(side.hand).toHaveLength(5);
      expect(side.deck).toHaveLength(15);
      const ids = [...side.hand, ...side.deck].map((entry) => entry.cardId);
      expect(ids.sort()).toEqual([...STARTER_DECK].sort());
    }
  });
});

describe('ドロー', () => {
  it('手札が5枚あるときは引けない', () => {
    const game = createGame({ rng: seededRng(1) });
    expect(canDraw(game)).toBe(false);
    expect(drawCard(game)).toBe(game);
  });

  it('1ターンに1回だけ引けて、次のターンにまた引ける', () => {
    const rng = seededRng(1);
    let game = createGame({ rng });
    // 引かずに2回出して手札を3枚にする
    game = endTurn(playTurn(game, game.player.hand[0].uid, rng));
    game = endTurn(playTurn(game, game.player.hand[0].uid, rng));
    expect(game.player.hand).toHaveLength(3);

    game = drawCard(game);
    expect(game.player.hand).toHaveLength(4);
    expect(game.player.deck).toHaveLength(14);
    expect(canDraw(game)).toBe(false);
    expect(drawCard(game)).toBe(game);

    game = endTurn(playTurn(game, game.player.hand[0].uid, rng));
    expect(canDraw(game)).toBe(true);
  });
});

describe('ターンと勝敗', () => {
  it('カードを出すと、AIも1枚出してターンが進む', () => {
    const rng = seededRng(1);
    const game = createGame({ rng });
    const next = playTurn(game, game.player.hand[2].uid, rng);
    expect(endTurn(next).turn).toBe(2);
    expect(next.history).toHaveLength(1);
    expect(next.history[0].player.cardId).toBe(game.player.hand[2].cardId);
    expect(next.player.hand).toHaveLength(4);
    expect(next.ai.hand).toHaveLength(4);
  });

  it('場は1ターンごとに空になり、出したカードは捨て札に移る', () => {
    const rng = seededRng(1);
    let game = createGame({ rng });
    expect(game.field).toBeNull();
    const first = game.player.hand[0].cardId;
    game = playTurn(game, game.player.hand[0].uid, rng);
    expect(game.field.player.cardId).toBe(first);
    expect(usedCards(game, 'player')).toEqual([]);
    // 場にカードがある間は、次のカードを出せず、ドローもできない
    expect(playTurn(game, game.player.hand[0].uid, rng)).toBe(game);
    expect(canDraw(game)).toBe(false);

    const aiCard = game.field.ai.cardId;
    game = endTurn(game);
    expect(game.field).toBeNull();
    expect(usedCards(game, 'player')).toEqual([{ turn: 1, cardId: first }]);
    expect(usedCards(game, 'ai')).toEqual([{ turn: 1, cardId: aiCard }]);
    expect(endTurn(game)).toBe(game);
    expect(game.ai.hand).toHaveLength(5); // AIはターンの始めに引く
  });

  it('チャージは次のターンだけ、コンボは同じタイプが続く間だけプレイヤーに残る', () => {
    let game = setup({ playerCard: 'emberBat', aiCard: 'rockGolem' });
    game.player.hand = entries('emberBat', 'flameLizard', 'flameLizard');
    game.ai.hand = entries('rockGolem', 'rockGolem', 'rockGolem');
    const bonuses = [0, 1, 2].map((uid) => {
      game = playTurn(game, uid);
      const { bonus } = game.field.player;
      game = endTurn(game);
      return bonus;
    });
    expect(bonuses).toEqual([
      { evolution: 0, combo: 0, charge: 0 },
      { evolution: 0, combo: 1, charge: 2 },
      { evolution: 0, combo: 2, charge: 0 },
    ]);
  });

  it('手札にないカードは出せない', () => {
    const game = createGame({ rng: seededRng(1) });
    expect(playTurn(game, 999)).toBe(game);
  });

  it.each([
    ['win', 15, 10],
    ['lose', 10, 15],
    ['draw', 12, 12],
  ])('10ターン終了時、HPの多い方が勝ち（%s）', (result, playerHp, aiHp) => {
    const before = { playerHp, aiHp, playerCard: 'rockGolem', aiCard: 'rockGolem' };
    expect(playTurn(setup({ ...before, turn: 9 }), 0).status).toBe('playing');
    const end = playTurn(setup({ ...before, turn: 10 }), 0);
    expect(end).toMatchObject({ status: 'finished', result, endReason: 'turnLimit', turn: 10 });
  });

  it.each([
    ['lose', 3, 20, 'leafRabbit', 'boltWolf'],
    ['win', 20, 3, 'boltWolf', 'leafRabbit'],
    ['draw', 2, 2, 'boltWolf', 'boltWolf'],
  ])('途中でHPが0になったら決着（%s）', (result, playerHp, aiHp, playerCard, aiCard) => {
    const end = playTurn(setup({ turn: 3, playerHp, aiHp, playerCard, aiCard }), 0);
    expect(end).toMatchObject({ status: 'finished', result, endReason: 'ko', turn: 3 });
    expect(playTurn(end, end.player.hand[0]?.uid)).toBe(end);
    expect(canDraw(end)).toBe(false);
  });

  it('500戦すべてが10ターン以内に、ルールどおり決着する', () => {
    const reasons = new Set();
    for (let seed = 1; seed <= 500; seed += 1) {
      const game = playOut(seed);
      const { hp } = game.player;
      reasons.add(game.endReason);
      expect(game.history).toHaveLength(game.turn);
      expect(game.turn).toBeLessThanOrEqual(MAX_TURNS);
      if (game.endReason === 'turnLimit') expect(game.turn).toBe(MAX_TURNS);
      else expect(Math.min(hp, game.ai.hp)).toBe(0);
      const expected = hp > game.ai.hp ? 'win' : hp < game.ai.hp ? 'lose' : 'draw';
      expect(game.result).toBe(expected);
    }
    expect(reasons).toEqual(new Set(['ko', 'turnLimit']));
  });
});

describe('AI', () => {
  const hand = entries('flameDragon', 'dropSlime', 'vineSnake', 'boltWolf');
  const strongRate = (situation) => {
    const rng = seededRng(7);
    const picks = Array.from({ length: 2000 }, () => chooseAiCard({ hand, ...situation }, rng));
    return picks.filter((entry) => isStrongCard(entry.cardId)).length / picks.length;
  };

  it('序盤は強いカードをほとんど出さず、終盤・ピンチ・好機には出す', () => {
    expect(strongRate({ turn: 1, ownHp: 20, opponentHp: 20 })).toBeLessThan(0.05);
    expect(strongRate({ turn: 7, ownHp: 20, opponentHp: 20 })).toBeGreaterThan(0.2);
    expect(strongRate({ turn: 1, ownHp: 8, opponentHp: 20 })).toBeGreaterThan(0.2);
    expect(strongRate({ turn: 1, ownHp: 20, opponentHp: 8 })).toBeGreaterThan(0.2);
  });

  it('強いカードしかなければ、それを出す', () => {
    const only = entries('crystalGiant');
    const situation = { hand: only, turn: 1, ownHp: 20, opponentHp: 20 };
    expect(chooseAiCard(situation, () => 0.99)).toBe(only[0]);
  });
});
