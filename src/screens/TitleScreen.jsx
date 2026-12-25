import { MAX_HP, MAX_TURNS } from '../game/balance.js';
import { CARDS } from '../game/cards.js';
import DeckErrors from '../components/DeckErrors.jsx';
import PackPicker from '../components/PackPicker.jsx';
import TypeChart from '../components/TypeChart.jsx';

export default function TitleScreen({
  save,
  canResume,
  deckErrors,
  pack,
  pickedCardId,
  onPick,
  onResume,
  onStart,
  onShowDeck,
}) {
  const { record, collection } = save;
  const kinds = CARDS.filter((card) => collection[card.id] > 0).length;
  const sheets = CARDS.reduce((sum, card) => sum + (collection[card.id] ?? 0), 0);

  return (
    <main className="title-screen">
      <header>
        <p className="title-monsters" aria-hidden="true">
          🐉🐢🐺
        </p>
        <h1>モンスターカード</h1>
        <p>
          HP {MAX_HP}どうしの{MAX_TURNS}ターン勝負。タイプの相性を読んで、AIに勝とう。
        </p>
      </header>
      <div className="title-actions">
        {canResume && (
          <button className="primary" onClick={onResume}>
            対戦のつづき
          </button>
        )}
        <button className={canResume ? '' : 'primary'} onClick={onStart} disabled={deckErrors.length > 0}>
          {canResume ? '新しく対戦する' : '対戦する'}
        </button>
        {deckErrors.length > 0 && <DeckErrors errors={deckErrors} />}
        <button onClick={onShowDeck}>デッキを編集する</button>
      </div>
      {(pack || pickedCardId) && (
        <section className="panel" aria-label="カードパック">
          <PackPicker pack={pack} pickedCardId={pickedCardId} onPick={onPick} />
        </section>
      )}
      <section className="panel" aria-label="これまでの記録">
        <h2>これまでの記録</h2>
        <p className="record" data-testid="record">
          {record.win}勝 {record.lose}敗 {record.draw}引き分け
        </p>
        <p data-testid="collection">
          コレクション {kinds}種類・{sheets}枚
        </p>
      </section>
      <TypeChart />
    </main>
  );
}
