import { DRAWS_PER_TURN, HAND_SIZE, MAX_HP, MAX_TURNS } from './balance.js';
import { chooseAiCard } from './ai.js';
import { resolveClash } from './battle.js';
import { getCard } from './cards.js';
import { STARTER_DECK, validateDeck } from './deck.js';

export function shuffle(items, rng = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createSide(deck, rng) {
  const errors = validateDeck(deck);
  if (errors.length > 0) throw new Error(errors.join(' / '));
  // 同じカードが複数あるので、1枚ごとに uid を付ける
  const cards = shuffle(deck, rng).map((cardId, uid) => ({ uid, cardId }));
  return {
    hp: MAX_HP,
    hand: cards.slice(0, HAND_SIZE),
    deck: cards.slice(HAND_SIZE),
    drawsLeft: DRAWS_PER_TURN,
  };
}

export function createGame({
  playerDeck = STARTER_DECK,
  aiDeck = STARTER_DECK,
  rng = Math.random,
} = {}) {
  return {
    turn: 1,
    status: 'playing',
    result: null, // win / lose / draw（プレイヤーから見た結果）
    endReason: null, // ko / turnLimit
    player: createSide(playerDeck, rng),
    ai: createSide(aiDeck, rng),
    history: [],
  };
}

const sideCanDraw = (side) =>
  side.drawsLeft > 0 && side.hand.length < HAND_SIZE && side.deck.length > 0;

function drawForSide(side) {
  if (!sideCanDraw(side)) return side;
  const [card, ...deck] = side.deck;
  return { ...side, deck, hand: [...side.hand, card], drawsLeft: side.drawsLeft - 1 };
}

export const canDraw = (game) => game.status === 'playing' && sideCanDraw(game.player);

/** プレイヤーのドロー。引けないときは状態を変えない。 */
export function drawCard(game) {
  return canDraw(game) ? { ...game, player: drawForSide(game.player) } : game;
}

function judge(turn, playerHp, aiHp) {
  const isKo = playerHp === 0 || aiHp === 0;
  if (!isKo && turn < MAX_TURNS) return null;
  const result = playerHp > aiHp ? 'win' : playerHp < aiHp ? 'lose' : 'draw';
  return { result, endReason: isKo ? 'ko' : 'turnLimit' };
}

/** プレイヤーが uid のカードを出し、AIも1枚出して1ターンを解決する。 */
export function playTurn(game, uid, rng = Math.random) {
  const played = game.player.hand.find((entry) => entry.uid === uid);
  if (game.status !== 'playing' || !played) return game;

  const ai = drawForSide(game.ai);
  const aiPlayed = chooseAiCard(
    { hand: ai.hand, turn: game.turn, ownHp: ai.hp, opponentHp: game.player.hp },
    rng,
  );
  const clash = resolveClash(
    getCard(played.cardId),
    getCard(aiPlayed.cardId),
    game.player.hp,
    ai.hp,
  );
  const ending = judge(game.turn, clash.player.hp, clash.ai.hp);

  const afterPlay = (side, usedUid, hp) => ({
    ...side,
    hp,
    hand: side.hand.filter((entry) => entry.uid !== usedUid),
    drawsLeft: DRAWS_PER_TURN,
  });

  return {
    ...game,
    turn: ending ? game.turn : game.turn + 1,
    status: ending ? 'finished' : 'playing',
    result: ending?.result ?? null,
    endReason: ending?.endReason ?? null,
    player: afterPlay(game.player, uid, clash.player.hp),
    ai: afterPlay(ai, aiPlayed.uid, clash.ai.hp),
    history: [...game.history, { turn: game.turn, ...clash }],
  };
}
