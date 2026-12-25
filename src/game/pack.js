import { PACK_SIZE, RARITY_RATES } from './balance.js';
import { CARDS, RARITIES } from './cards.js';

const TOTAL_RATE = RARITIES.reduce((sum, rarity) => sum + RARITY_RATES[rarity], 0);

/** 出現率に従ってレア度を1つ決める */
export function rollRarity(rng = Math.random) {
  let roll = rng() * TOTAL_RATE;
  for (const rarity of RARITIES) {
    roll -= RARITY_RATES[rarity];
    if (roll < 0) return rarity;
  }
  return RARITIES[0];
}

/**
 * パックの中身を決める。1枚ごとにレア度を抽選し、そのレア度の中から等しい確率で選ぶ。
 * 同じカードは、そのレア度に別のカードが残っているかぎり重ならない（レア度の出現率は変わらない）。
 */
export function openPack(rng = Math.random) {
  const pack = [];
  while (pack.length < PACK_SIZE) {
    const rarity = rollRarity(rng);
    const all = CARDS.filter((card) => card.rarity === rarity);
    const fresh = all.filter((card) => !pack.includes(card.id));
    const candidates = fresh.length > 0 ? fresh : all;
    pack.push(candidates[Math.floor(rng() * candidates.length)].id);
  }
  return pack;
}
