// ゲームの数値はすべてこのファイルに集約する。

export const MAX_HP = 20;
export const MAX_TURNS = 10;
export const HAND_SIZE = 5;
export const DRAWS_PER_TURN = 1;

export const DECK_SIZE = 20;
export const DECK_TOTAL_LIMIT = 100;
export const DECK_MIN_PER_TYPE = 3;

// 有利なタイプ -> 不利なタイプ。火→草→岩→雷→水→火 と循環する。
export const TYPE_BEATS = {
  fire: 'grass',
  grass: 'rock',
  rock: 'thunder',
  thunder: 'water',
  water: 'fire',
};

export const AFFINITY_MULTIPLIER = {
  advantage: 1.25,
  neutral: 1,
  disadvantage: 0.75,
};

// レア度ごとの出現率（%）。合計100。
export const RARITY_RATES = { 1: 50, 2: 30, 3: 12, 4: 5, 5: 2, 6: 1 };

// 対戦に勝つともらえるパックの枚数（この中から1枚選ぶ）
export const PACK_SIZE = 5;

// カードの強さの予算。「攻撃+回復+防御」＝ RARITY_POWER − ABILITY_COST になるように数値を決める。
// レア度が高いほど強く、特殊能力が強いほど数値は低くなる。
export const RARITY_POWER = { 1: 4, 2: 6, 3: 7, 4: 12, 5: 15, 6: 18 };
export const ABILITY_COST = { charge: 2, seal: 3, pierce: 4 };

// モンスターごとの数値（攻撃・回復・防御）
export const CARD_STATS = {
  flameLizard: { attack: 4, heal: 0, defense: 0 },
  emberBat: { attack: 2, heal: 0, defense: 2 },
  flameDragon: { attack: 8, heal: 0, defense: 3 },
  dropSlime: { attack: 1, heal: 3, defense: 0 },
  whirlTurtle: { attack: 2, heal: 0, defense: 4 },
  seaKing: { attack: 8, heal: 3, defense: 3 },
  leafRabbit: { attack: 0, heal: 4, defense: 0 },
  vineSnake: { attack: 5, heal: 0, defense: 1 },
  boltWolf: { attack: 3, heal: 0, defense: 1 },
  shockSpider: { attack: 3, heal: 0, defense: 1 },
  rockGolem: { attack: 1, heal: 0, defense: 3 },
  crystalGiant: { attack: 5, heal: 2, defense: 2 },
};

// ターンごとの進化。出すターンで形態が決まり、得意な数値（攻撃型なら攻撃）に bonus を足す。
// 特殊能力も形態ごとに変わることがある（cards.js の abilities）。
export const EVOLUTION_STAGES = [
  { fromTurn: 1, bonus: 0 },
  { fromTurn: 4, bonus: 1 },
  { fromTurn: 8, bonus: 2 },
];

// チャージ：次のターンだけ、自分が出すカードの攻撃に足す
export const CHARGE_ATTACK = 2;

// コンボ：同じタイプを続けて出したとき、得意な数値に足す（1枚目・2連続・3連続以上）
export const COMBO_BONUS = [0, 1, 2];

// 初期デッキの枚数（合計20枚・数値の合計100）
export const STARTER_DECK_COUNTS = {
  flameLizard: 2,
  emberBat: 1,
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
