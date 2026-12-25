import { ABILITY_COST, CARD_STATS, CHARGE_ATTACK } from './balance.js';

export const TYPES = {
  fire: { name: '火', icon: '🔥' },
  grass: { name: '草', icon: '🌿' },
  rock: { name: '岩', icon: '🪨' },
  thunder: { name: '雷', icon: '⚡' },
  water: { name: '水', icon: '💧' },
};

export const ABILITIES = {
  charge: {
    name: 'チャージ',
    description: `次のターン、自分が出すカードの攻撃+${CHARGE_ATTACK}`,
  },
  seal: { name: '回復封じ', description: 'このターン、相手は回復できない' },
  pierce: { name: '貫通', description: '相手の防御を無視して攻撃する' },
};

export const RARITIES = [1, 2, 3, 4, 5, 6];

// 型ごとの得意な数値。進化とコンボの効果はここに足す。
const ROLES = { attack: '攻撃型', heal: '回復型', defense: '防御型' };

/** abilities は形態（出すターン）ごとの特殊能力。 */
const define = (id, name, icon, type, main, rarity, abilities = [null, null, null]) => ({
  id,
  name,
  icon,
  type,
  main,
  role: ROLES[main],
  rarity,
  abilities,
  ...CARD_STATS[id],
});

const always = (ability) => [ability, ability, ability];

export const CARDS = [
  define('flameLizard', 'ほのおトカゲ', '🦎', 'fire', 'attack', 1),
  define('emberBat', 'ひだねコウモリ', '🦇', 'fire', 'defense', 2, always('charge')),
  define('flameDragon', 'フレイムドラゴン', '🐉', 'fire', 'attack', 5, [
    'charge',
    'charge',
    'pierce',
  ]),
  define('dropSlime', 'しずくスライム', '🫧', 'water', 'heal', 1),
  define('whirlTurtle', 'うずしおガメ', '🐢', 'water', 'defense', 2),
  define('seaKing', '大海の王', '🐋', 'water', 'attack', 6, ['charge', 'seal', 'pierce']),
  define('leafRabbit', 'はっぱウサギ', '🐰', 'grass', 'heal', 1),
  define('vineSnake', 'つるヘビ', '🐍', 'grass', 'attack', 2),
  define('boltWolf', 'いなずまオオカミ', '🐺', 'thunder', 'attack', 1),
  define('shockSpider', 'しびれグモ', '🕷️', 'thunder', 'attack', 3, always('seal')),
  define('rockGolem', 'いわゴーレム', '🗿', 'rock', 'defense', 1),
  define('crystalGiant', '水晶の巨人', '💎', 'rock', 'attack', 4, ['charge', 'seal', 'seal']),
];

const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export function getCard(id) {
  const card = CARD_BY_ID.get(id);
  if (!card) throw new Error(`未知のカードです: ${id}`);
  return card;
}

export const isKnownCard = (id) => CARD_BY_ID.has(id);

export const cardTotal = (card) => card.attack + card.heal + card.defense;

/** 特殊能力の強さ。形態で変わるカードは、いちばん強いもので数える。 */
export const abilityCost = (card) =>
  Math.max(...card.abilities.map((ability) => (ability ? ABILITY_COST[ability] : 0)));
