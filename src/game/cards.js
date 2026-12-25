import { CARD_STATS } from './balance.js';

export const TYPES = {
  fire: { name: '火', icon: '🔥' },
  grass: { name: '草', icon: '🌿' },
  rock: { name: '岩', icon: '🪨' },
  thunder: { name: '雷', icon: '⚡' },
  water: { name: '水', icon: '💧' },
};

export const ABILITIES = {
  pierce: { name: '貫通', description: '相手の防御を無視して攻撃する' },
  seal: { name: '回復封じ', description: 'このターン、相手は回復できない' },
};

const define = (id, name, icon, type, role, extra = {}) => ({
  id,
  name,
  icon,
  type,
  role,
  rarity: 'normal',
  ability: null,
  ...CARD_STATS[id],
  ...extra,
});

export const CARDS = [
  define('flameLizard', 'ほのおトカゲ', '🦎', 'fire', '攻撃型'),
  define('flameDragon', 'フレイムドラゴン', '🐉', 'fire', '攻撃型', {
    rarity: 'rare',
    ability: 'pierce',
  }),
  define('dropSlime', 'しずくスライム', '🫧', 'water', '回復型'),
  define('whirlTurtle', 'うずしおガメ', '🐢', 'water', '防御型'),
  define('leafRabbit', 'はっぱウサギ', '🐰', 'grass', '回復型'),
  define('vineSnake', 'つるヘビ', '🐍', 'grass', '攻撃型'),
  define('boltWolf', 'いなずまオオカミ', '🐺', 'thunder', '攻撃型'),
  define('shockSpider', 'しびれグモ', '🕷️', 'thunder', '攻撃型', { ability: 'seal' }),
  define('rockGolem', 'いわゴーレム', '🗿', 'rock', '防御型'),
  define('crystalGiant', '水晶の巨人', '💎', 'rock', '万能型', {
    rarity: 'rare',
    ability: 'seal',
  }),
];

const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export function getCard(id) {
  const card = CARD_BY_ID.get(id);
  if (!card) throw new Error(`未知のカードです: ${id}`);
  return card;
}

export const isKnownCard = (id) => CARD_BY_ID.has(id);

export const cardTotal = (card) => card.attack + card.heal + card.defense;
