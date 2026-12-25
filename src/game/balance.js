// ゲームの数値はすべてこのファイルに集約する。

export const MAX_HP = 20;
export const MAX_TURNS = 10;
export const HAND_SIZE = 5;
export const DRAWS_PER_TURN = 1;

export const DECK_SIZE = 20;
export const DECK_TOTAL_LIMIT = 100;

// 有利なタイプ -> 不利なタイプ。火→草→岩→雷→水→火 と循環する。
export const TYPE_BEATS = {
  fire: 'grass',
  grass: 'rock',
  rock: 'thunder',
  thunder: 'water',
  water: 'fire',
};

export const AFFINITY_MULTIPLIER = {
  advantage: 1.5,
  neutral: 1,
  disadvantage: 0.75,
};

// モンスターごとの数値（攻撃・回復・防御）
export const CARD_STATS = {
  flameLizard: { attack: 4, heal: 0, defense: 0 },
  flameDragon: { attack: 8, heal: 0, defense: 2 },
  dropSlime: { attack: 1, heal: 3, defense: 0 },
  whirlTurtle: { attack: 1, heal: 0, defense: 4 },
  leafRabbit: { attack: 1, heal: 4, defense: 0 },
  vineSnake: { attack: 4, heal: 0, defense: 1 },
  boltWolf: { attack: 5, heal: 0, defense: 0 },
  shockSpider: { attack: 3, heal: 0, defense: 1 },
  rockGolem: { attack: 1, heal: 0, defense: 3 },
  crystalGiant: { attack: 5, heal: 2, defense: 3 },
};

// 初期デッキの枚数（合計20枚・数値の合計100）。レアは1枚ずつ。
export const STARTER_DECK_COUNTS = {
  flameLizard: 3,
  flameDragon: 1,
  dropSlime: 2,
  whirlTurtle: 2,
  leafRabbit: 2,
  vineSnake: 2,
  boltWolf: 2,
  shockSpider: 2,
  rockGolem: 3,
  crystalGiant: 1,
};

// 勝利したときにもらえるカードの出やすさ（カード1種類あたりの重み）
export const REWARD_WEIGHT = { normal: 10, rare: 2 };

// AIは「強いカード」（数値の合計が strongTotal 以上）を温存する。
export const AI = {
  strongTotal: 8,
  // 次のどれかを満たすと温存をやめる
  releaseTurn: 7,
  releaseOwnHp: 8,
  releaseOpponentHp: 8,
  // 温存中でも、この確率で強いカードも候補に入れる
  bluffChance: 0.1,
};
