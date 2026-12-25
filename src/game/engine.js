import { DRAWS_PER_TURN, HAND_SIZE, MAX_HP, MAX_TURNS } from './balance.js';
import { chooseAiCard } from './ai.js';
import { NO_EFFECTS, resolveClash } from './battle.js';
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
    effects: NO_EFFECTS,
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
    // このターンに出された2枚と結果。endTurn で必ず空に戻す（場には何も残らない）
    field: null,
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

const canAct = (game) => game.status === 'playing' && game.field === null;

export const canDraw = (game) => canAct(game) && sideCanDraw(game.player);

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

/** プレイヤーが uid のカードを出し、AIも同時に1枚出して勝負する。結果は endTurn まで場に見える。 */
export function playTurn(game, uid, rng = Math.random) {
  const played = game.player.hand.find((entry) => entry.uid === uid);
  if (!canAct(game) || !played) return game;

  const { player, ai, turn } = game;
  const aiPlayed = chooseAiCard({ hand: ai.hand, turn, ownHp: ai.hp, opponentHp: player.hp }, rng);
  const clash = resolveClash(
    { card: getCard(played.cardId), hp: player.hp, effects: player.effects },
    { card: getCard(aiPlayed.cardId), hp: ai.hp, effects: ai.effects },
    turn,
  );
  const ending = judge(turn, clash.player.hp, clash.ai.hp);

  const afterPlay = (side, usedUid, { hp, effects }) => ({
    ...side,
    hp,
    effects,
    hand: side.hand.filter((entry) => entry.uid !== usedUid),
  });
  const field = { turn, ...clash };

  return {
    ...game,
    status: ending ? 'finished' : 'playing',
    result: ending?.result ?? null,
    endReason: ending?.endReason ?? null,
    player: afterPlay(player, uid, clash.player),
    ai: afterPlay(ai, aiPlayed.uid, clash.ai),
    field,
    history: [...game.history, field],
  };
}

/** 場を空にして、決着していなければ次のターンを始める。AIはターンの始めに引く。 */
export function endTurn(game) {
  if (game.field === null) return game;
  if (game.status === 'finished') return { ...game, field: null };
  return {
    ...game,
    turn: game.turn + 1,
    field: null,
    player: { ...game.player, drawsLeft: DRAWS_PER_TURN },
    ai: drawForSide({ ...game.ai, drawsLeft: DRAWS_PER_TURN }),
  };
}

/** 使い終わったカードの一覧（場に出ている分は含まない） */
export const usedCards = (game, side) =>
  game.history
    .filter((entry) => entry !== game.field)
    .map((entry) => ({ turn: entry.turn, cardId: entry[side].cardId }));
