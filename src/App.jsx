import { useState } from 'react';
import { validateDeck } from './game/deck.js';
import { createGame, drawCard, endTurn, playTurn } from './game/engine.js';
import { openPack } from './game/pack.js';
import { loadSave, nextPack, pickFromPack, recordResult, writeSave } from './game/save.js';
import BattleScreen from './screens/BattleScreen.jsx';
import DeckScreen from './screens/DeckScreen.jsx';
import TitleScreen from './screens/TitleScreen.jsx';

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // ブラウザの設定で保存が禁止されている
  }
}

export default function App() {
  const [save, setSave] = useState(() => loadSave(getStorage()));
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState('title');
  const [game, setGame] = useState(null);
  // 直前にパックから選んだカード（画面の表示用）
  const [pickedCardId, setPickedCardId] = useState(null);

  const deckErrors = validateDeck(save.deck, save.collection);
  const pack = nextPack(save);

  const updateSave = (change) => {
    // 別のタブで進んだ記録を消さないよう、保存済みのデータに足す
    const latest = saveFailed ? save : loadSave(getStorage());
    const next = change(latest);
    setSave(next);
    setSaveFailed(!writeSave(getStorage(), next));
  };

  const showScreen = (next) => {
    setPickedCardId(null);
    setScreen(next);
  };

  const startGame = () => {
    if (deckErrors.length > 0) return;
    setGame(createGame({ playerDeck: save.deck }));
    showScreen('battle');
  };

  const handlePlay = (uid) => {
    const next = playTurn(game, uid);
    if (next === game) return;
    setGame(next);
    if (next.status !== 'finished') return;
    // パックの中身は勝った時点で決めて保存する（開き直して選び直せないように）
    const wonPack = next.result === 'win' ? openPack() : null;
    updateSave((latest) => recordResult(latest, next.result, wonPack));
  };

  const handlePick = (cardId) => {
    updateSave((latest) => pickFromPack(latest, pack, cardId));
    setPickedCardId(cardId);
  };

  // 決着したあとも、最後の勝負が場に出ている間は対戦に戻れる
  const inBattle = game !== null && (game.status === 'playing' || game.field !== null);

  return (
    <div className="app">
      {saveFailed && (
        <p className="notice" role="alert">
          このブラウザでは記録を保存できませんでした。ページを閉じると記録が消えます。
        </p>
      )}
      {screen === 'title' && (
        <TitleScreen
          save={save}
          canResume={inBattle}
          deckErrors={deckErrors}
          pack={pack}
          pickedCardId={pickedCardId}
          onPick={handlePick}
          onResume={() => showScreen('battle')}
          onStart={startGame}
          onShowDeck={() => showScreen('deck')}
        />
      )}
      {screen === 'deck' && (
        <DeckScreen
          save={save}
          errors={deckErrors}
          inBattle={inBattle}
          onChange={(deck) => updateSave((latest) => ({ ...latest, deck }))}
          onBack={() => showScreen(inBattle ? 'battle' : 'title')}
        />
      )}
      {screen === 'battle' && (
        <BattleScreen
          game={game}
          pack={pack}
          pickedCardId={pickedCardId}
          deckErrors={deckErrors}
          onDraw={() => setGame(drawCard(game))}
          onPlay={handlePlay}
          onEndTurn={() => setGame(endTurn(game))}
          onPick={handlePick}
          onRestart={startGame}
          onShowDeck={() => showScreen('deck')}
          onTitle={() => showScreen('title')}
        />
      )}
    </div>
  );
}
