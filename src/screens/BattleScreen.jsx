import { useEffect, useRef, useState } from 'react';
import MonsterCard from '../components/MonsterCard.jsx';
import { AFFINITY_MULTIPLIER, HAND_SIZE, MAX_HP, MAX_TURNS, TYPE_BEATS } from '../game/balance.js';
import { effectiveStats } from '../game/battle.js';
import { ABILITIES, TYPES, getCard } from '../game/cards.js';
import { canDraw } from '../game/engine.js';

const AFFINITY_LABELS = {
  advantage: `有利 ×${AFFINITY_MULTIPLIER.advantage}`,
  neutral: '互角',
  disadvantage: `不利 ×${AFFINITY_MULTIPLIER.disadvantage}`,
};

const RESULT_LABELS = { win: 'あなたの勝ち！', lose: 'あなたの負け', draw: '引き分け' };

const beatenBy = (type) => Object.keys(TYPE_BEATS).find((other) => TYPE_BEATS[other] === type);

function SideStatus({ name, side, id }) {
  return (
    <section className={`side-status ${id}`} aria-label={`${name}の状態`}>
      <div className="side-line">
        <b>{name}</b>
        <span data-testid={`${id}-hp`} className="hp-value">
          HP <b>{side.hp}</b> / {MAX_HP}
        </span>
        <span className="side-counts">
          手札 {side.hand.length}・デッキ残り{' '}
          <span data-testid={`${id}-deck`}>{side.deck.length}</span>枚
        </span>
      </div>
      <div className="hp-bar" aria-hidden="true">
        <span style={{ width: `${(side.hp / MAX_HP) * 100}%` }} />
      </div>
    </section>
  );
}

function PlayedCard({ owner, id, played }) {
  return (
    <div className="played" data-testid={`${id}-played`}>
      <p className="played-owner">{owner}</p>
      {played ? (
        <>
          <MonsterCard card={getCard(played.cardId)} stats={played.stats} />
          <p className={`affinity ${played.affinity}`}>{AFFINITY_LABELS[played.affinity]}</p>
        </>
      ) : (
        <div className="card-slot">まだ出していません</div>
      )}
    </div>
  );
}

function clashText(name, side) {
  const parts = [side.damage > 0 ? `${side.damage}ダメージを受けた` : 'ダメージなし'];
  if (side.healed > 0) parts.push(`${side.healed}回復`);
  if (side.healSealed) parts.push('回復を封じられた');
  return `${name}：${parts.join('、')}`;
}

function CardDetail({ card }) {
  const strong = TYPE_BEATS[card.type];
  const weak = beatenBy(card.type);
  const describe = (affinity) => {
    const stats = effectiveStats(card, affinity);
    return `攻${stats.attack} 回${stats.heal} 防${stats.defense}`;
  };
  return (
    <div className="card-detail" data-testid="card-detail">
      <p>
        <b>{card.name}</b>
        {card.ability && (
          <span>
            【{ABILITIES[card.ability].name}】{ABILITIES[card.ability].description}
          </span>
        )}
      </p>
      <p className="detail-affinity">
        <span className="advantage">
          {TYPES[strong].name}に有利：{describe('advantage')}
        </span>
        <span className="disadvantage">
          {TYPES[weak].name}に不利：{describe('disadvantage')}
        </span>
      </p>
    </div>
  );
}

function endText({ endReason, turn, player, ai }) {
  if (endReason === 'turnLimit') return `${MAX_TURNS}ターン終了`;
  const fallen = [player.hp === 0 && 'あなた', ai.hp === 0 && 'AI'].filter(Boolean);
  return `ターン${turn}で${fallen.join('と')}のHPが0になりました`;
}

function ResultPanel({ game, rewardCardId, onRestart, onTitle }) {
  const headingRef = useRef(null);
  useEffect(() => {
    headingRef.current.focus();
  }, []);

  return (
    <section className={`panel result ${game.result}`} aria-label="対戦結果" data-testid="result">
      <h2 ref={headingRef} tabIndex={-1}>
        {RESULT_LABELS[game.result]}
      </h2>
      <p>{endText(game)}</p>
      <p>
        あなた {game.player.hp} 対 AI {game.ai.hp}
      </p>
      {rewardCardId && (
        <div className="reward" data-testid="reward">
          <p>新しいカードをコレクションに加えました</p>
          <MonsterCard card={getCard(rewardCardId)} />
        </div>
      )}
      <div className="result-actions">
        <button className="primary" onClick={onRestart}>
          もう一度遊ぶ
        </button>
        <button onClick={onTitle}>タイトルへ</button>
      </div>
    </section>
  );
}

function drawHint(game) {
  if (game.player.drawsLeft === 0) return 'このターンは引きました';
  if (game.player.hand.length >= HAND_SIZE) return `手札は${HAND_SIZE}枚までです`;
  return '1ターンに1回、カードを引けます';
}

export default function BattleScreen({
  game,
  rewardCardId,
  onDraw,
  onPlay,
  onRestart,
  onShowDeck,
  onTitle,
}) {
  const [selectedUid, setSelectedUid] = useState(null);
  const { player, ai, history } = game;
  const lastClash = history.at(-1);
  const selected = player.hand.find((entry) => entry.uid === selectedUid);
  const finished = game.status === 'finished';

  const play = () => {
    setSelectedUid(null);
    onPlay(selected.uid);
  };
  const restart = () => {
    setSelectedUid(null);
    onRestart();
  };

  return (
    <main className="battle-screen">
      <header className="screen-head">
        <h1 data-testid="turn">
          ターン {game.turn} / {MAX_TURNS}
        </h1>
        {!finished && (
          <nav>
            <button onClick={onShowDeck}>デッキ</button>
            <button onClick={onTitle}>タイトル</button>
          </nav>
        )}
      </header>

      <SideStatus name="AI" side={ai} id="ai" />

      <section className="field" aria-label="場">
        <PlayedCard owner="あなた" id="player" played={lastClash?.player} />
        <PlayedCard owner="AI" id="ai" played={lastClash?.ai} />
        <div className="clash-log" role="status" data-testid="clash-log">
          {lastClash ? (
            <>
              <p>ターン{lastClash.turn}の結果</p>
              <p>{clashText('あなた', lastClash.player)}</p>
              <p>{clashText('AI', lastClash.ai)}</p>
            </>
          ) : (
            <p>カードを1枚選んで出してください。AIも同時に1枚出します。</p>
          )}
        </div>
      </section>

      <SideStatus name="あなた" side={player} id="player" />

      {finished ? (
        <ResultPanel
          game={game}
          rewardCardId={rewardCardId}
          onRestart={restart}
          onTitle={onTitle}
        />
      ) : (
        <section className="hand-area" aria-label="手札">
          <div className="hand" data-testid="hand">
            {player.hand.map((entry) => (
              <MonsterCard
                key={entry.uid}
                as="button"
                card={getCard(entry.cardId)}
                className={entry.uid === selectedUid ? 'selected' : ''}
                aria-pressed={entry.uid === selectedUid}
                onClick={() => setSelectedUid(entry.uid)}
              />
            ))}
          </div>
          {selected ? (
            <CardDetail card={getCard(selected.cardId)} />
          ) : (
            <p className="card-detail muted">
              {player.hand.length > 0
                ? '手札をタップすると、相性ごとの数値が見られます。'
                : '手札がありません。ドローしてください。'}
            </p>
          )}
          <div className="battle-actions">
            <button onClick={onDraw} disabled={!canDraw(game)}>
              ドロー
              <small>{drawHint(game)}</small>
            </button>
            <button className="primary" onClick={play} disabled={!selected}>
              このカードを出す
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
