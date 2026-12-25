import { AFFINITY_MULTIPLIER, MAX_HP, TYPE_BEATS } from './balance.js';

/** selfType から見た相性: advantage / neutral / disadvantage */
export function getAffinity(selfType, otherType) {
  if (TYPE_BEATS[selfType] === otherType) return 'advantage';
  if (TYPE_BEATS[otherType] === selfType) return 'disadvantage';
  return 'neutral';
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
  const pierced = other.card.ability === 'pierce';
  const sealed = other.card.ability === 'seal';
  const damage = Math.max(0, other.stats.attack - (pierced ? 0 : self.stats.defense));
  const hpAfterDamage = Math.max(0, hp - damage);
  // HPが0になった時点で負けなので、倒れたあとの回復はない
  const canHeal = hpAfterDamage > 0 && !sealed;
  const healed = canHeal ? Math.min(self.stats.heal, MAX_HP - hpAfterDamage) : 0;
  return {
    cardId: self.card.id,
    affinity: self.affinity,
    stats: self.stats,
    damage, // 受けたダメージ
    healed,
    healSealed: sealed && self.stats.heal > 0,
    hp: hpAfterDamage + healed,
  };
}

/** 2枚のカードを同時にぶつけた結果。ダメージ → 回復 の順に計算する。 */
export function resolveClash(playerCard, aiCard, playerHp, aiHp) {
  const side = (card, other) => {
    const affinity = getAffinity(card.type, other.type);
    return { card, affinity, stats: effectiveStats(card, affinity) };
  };
  const player = side(playerCard, aiCard);
  const ai = side(aiCard, playerCard);
  return {
    player: resolveSide(player, ai, playerHp),
    ai: resolveSide(ai, player, aiHp),
  };
}
