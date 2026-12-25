import { REWARD_WEIGHT } from './balance.js';
import { CARDS } from './cards.js';

/** 勝利報酬のカードを1枚選ぶ。レアは出にくい。 */
export function pickRewardCard(rng = Math.random) {
  const totalWeight = CARDS.reduce((sum, card) => sum + REWARD_WEIGHT[card.rarity], 0);
  let roll = rng() * totalWeight;
  for (const card of CARDS) {
    roll -= REWARD_WEIGHT[card.rarity];
    if (roll < 0) return card.id;
  }
  return CARDS.at(-1).id;
}
