import { AI } from './balance.js';
import { cardTotal, getCard } from './cards.js';

export const isStrongCard = (cardId) => cardTotal(getCard(cardId)) >= AI.strongTotal;

/**
 * AIが出すカードを選ぶ。基本はランダムで、強いカードは終盤やピンチ・好機まで温存する。
 * プレイヤーが選んだカードは引数に含めない（見てから選ばない）。
 */
export function chooseAiCard({ hand, turn, ownHp, opponentHp }, rng = Math.random) {
  const release =
    turn >= AI.releaseTurn ||
    ownHp <= AI.releaseOwnHp ||
    opponentHp <= AI.releaseOpponentHp ||
    rng() < AI.bluffChance;
  const normal = hand.filter((entry) => !isStrongCard(entry.cardId));
  const candidates = release || normal.length === 0 ? hand : normal;
  return candidates[Math.floor(rng() * candidates.length)];
}
