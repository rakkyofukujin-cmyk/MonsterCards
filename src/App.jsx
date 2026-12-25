import { useState } from 'react';
import { createGame, drawCard, playTurn } from './game/engine.js';
import { pickRewardCard } from './game/reward.js';
import { loadSave, recordResult, writeSave } from './game/save.js';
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
  const [rewardCardId, setRewardCardId] = useState(null);

  const startGame = () => {
    setGame(createGame());
    setRewardCardId(null);
    setScreen('battle');
  };

  const handlePlay = (uid) => {
    const next = playTurn(game, uid);
    if (next === game) return;
    setGame(next);
    if (next.status !== 'finished') return;

    const reward = next.result === 'win' ? pickRewardCard() : null;
    // 別のタブで進んだ記録を消さないよう、保存済みのデータに足す
    const latest = saveFailed ? save : loadSave(getStorage());
    const nextSave = recordResult(latest, next.result, reward);
    setRewardCardId(reward);
    setSave(nextSave);
    setSaveFailed(!writeSave(getStorage(), nextSave));
  };

  const isPlaying = game?.status === 'playing';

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
          canResume={isPlaying}
          onResume={() => setScreen('battle')}
          onStart={startGame}
          onShowDeck={() => setScreen('deck')}
        />
      )}
      {screen === 'deck' && (
        <DeckScreen
          backLabel={isPlaying ? '対戦にもどる' : 'タイトルにもどる'}
          onBack={() => setScreen(isPlaying ? 'battle' : 'title')}
        />
      )}
      {screen === 'battle' && (
        <BattleScreen
          game={game}
          rewardCardId={rewardCardId}
          onDraw={() => setGame(drawCard(game))}
          onPlay={handlePlay}
          onRestart={startGame}
          onShowDeck={() => setScreen('deck')}
          onTitle={() => setScreen('title')}
        />
      )}
    </div>
  );
}
