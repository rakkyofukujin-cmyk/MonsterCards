import {
  AFFINITY_MULTIPLIER,
  CHARGE_ATTACK,
  COMBO_BONUS,
  EVOLUTION_STAGES,
  MAX_HP,
  TYPE_BEATS,
} from './balance.js';

/** selfType から見た相性: advantage / neutral / disadvantage */
export function getAffinity(selfType, otherType) {
  if (TYPE_BEATS[selfType] === otherType) return 'advantage';
  if (TYPE_BEATS[otherType] === selfType) return 'disadvantage';
  return 'neutral';
}

/** 出すターンで決まる形態（0から始まる番号） */
export const getStage = (turn) =>
  EVOLUTION_STAGES.findLastIndex(({ fromTurn }) => turn >= fromTurn);

/** 効果の残っていない状態。charge は次に出すカードの攻撃に足す値、combo は同じタイプの連続。 */
export const NO_EFFECTS = { charge: 0, combo: { type: null, count: 0 } };

/** このカードを出したときの、同じタイプの連続枚数（このカードを含む） */
export const comboCountWith = (card, combo) => (combo.type === card.type ? combo.count + 1 : 1);

/**
 * 出すターン・チャージ・コンボを反映したカード（相性をかける前）。
 * bonus は内訳で、画面の説明に使う。
 */
export function prepareCard(card, turn, { charge, combo } = NO_EFFECTS) {
  const stage = getStage(turn);
  const comboCount = comboCountWith(card, combo);
  const bonus = {
    evolution: EVOLUTION_STAGES[stage].bonus,
    combo: COMBO_BONUS[Math.min(comboCount, COMBO_BONUS.length) - 1],
    charge,
  };
  const stats = { attack: card.attack + charge, heal: card.heal, defense: card.defense };
  stats[card.main] += bonus.evolution + bonus.combo;
  return { card, stage, ability: card.abilities[stage], comboCount, bonus, stats };
}

/** 相性をかけた数値（四捨五入） */
export function effectiveStats(card, affinity) {
  const multiplier = AFFINITY_MULTIPLIER[affinity];
  return {
    attack: Math.round(card.attack * multiplier),
    heal: Math.round(card.heal * multiplier),
    defense: Math.round(card.defense * multiplier),
  };
}

function resolveSide(self, other, hp) {
  const pierced = other.ability === 'pierce';
  const sealed = other.ability === 'seal';
  const damage = Math.max(0, other.stats.attack - (pierced ? 0 : self.stats.defense));
  const hpAfterDamage = Math.max(0, hp - damage);
  // HPが0になった時点で負けなので、倒れたあとの回復はない
  const canHeal = hpAfterDamage > 0 && !sealed;
  const healed = canHeal ? Math.min(self.stats.heal, MAX_HP - hpAfterDamage) : 0;
  return {
    cardId: self.card.id,
    affinity: self.affinity,
    stage: self.stage,
    ability: self.ability,
    comboCount: self.comboCount,
    bonus: self.bonus,
    stats: self.stats,
    damage, // 受けたダメージ
    healed,
    healSealed: sealed && self.stats.heal > 0,
    hp: hpAfterDamage + healed,
    // 場ではなくプレイヤーに残り、次のターンに使われる効果
    effects: {
      charge: self.ability === 'charge' ? CHARGE_ATTACK : 0,
      combo: { type: self.card.type, count: self.comboCount },
    },
  };
}

/**
 * 2枚のカードを同時にぶつけた結果。ダメージ → 回復 の順に計算する。
 * player / ai は { card, hp, effects }。
 */
export function resolveClash(player, ai, turn) {
  const side = (self, other) => {
    const prepared = prepareCard(self.card, turn, self.effects);
    const affinity = getAffinity(self.card.type, other.card.type);
    return { ...prepared, affinity, stats: effectiveStats(prepared.stats, affinity) };
  };
  const playerSide = side(player, ai);
  const aiSide = side(ai, player);
  return {
    player: resolveSide(playerSide, aiSide, player.hp),
    ai: resolveSide(aiSide, playerSide, ai.hp),
  };
}
