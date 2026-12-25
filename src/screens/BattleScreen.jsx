import { useEffect, useRef, useState } from 'react';
import DeckErrors from '../components/DeckErrors.jsx';
import MonsterCard from '../components/MonsterCard.jsx';
import PackPicker from '../components/PackPicker.jsx';
import {
  AFFINITY_MULTIPLIER,
  EVOLUTION_STAGES,
  HAND_SIZE,
  MAX_HP,
  MAX_TURNS,
  TYPE_BEATS,
} from '../game/balance.js';
import { effectiveStats, getStage, prepareCard } from '../game/battle.js';
import { ABILITIES, TYPES, getCard } from '../game/cards.js';
import { canDraw, usedCards } from '../game/engine.js';

const AFFINITY_LABELS = {
  advantage: `有利 ×${AFFINITY_MULTIPLIER.advantage}`,
  neutral: '互角',
  disadvantage: `不利 ×${AFFINITY_MULTIPLIER.disadvantage}`,
};

const RESULT_LABELS = { win: 'あなたの勝ち！', lose: 'あなたの負け', draw: '引き分け' };

const stageName = (stage) => `第${stage + 1}形態`;
const stageTurns = (stage) => {
  const next = EVOLUTION_STAGES[stage + 1];
  return `${EVOLUTION_STAGES[stage].fromTurn}〜${next ? next.fromTurn - 1 : MAX_TURNS}ターン`;
};
const statsText = (stats) => `攻${stats.attack} 回${stats.heal} 防${stats.defense}`;

const beatenBy = (type) => Object.keys(TYPE_BEATS).find((other) => TYPE_BEATS[other] === type);

function SideStatus({ name, side, id }) {
  const { charge, combo } = side.effects;
  return (
    <section className={`side-status ${id}`} aria-label={`${name}の状態`}>
      <div className="side-line">
        <b>{name}</b>
        <span data-testid={`${id}-hp`} className="hp-value">
          HP <b>{side.hp}</b> / {MAX_HP}
        </span>
        <span className="side-counts">
          <b>
            手札 <span data-testid={`${id}-hand-count`}>{side.hand.length}</span>枚
          </b>
          ・デッキ残り <span data-testid={`${id}-deck`}>{side.deck.length}</span>枚
        </span>
      </div>
      <div className="hp-bar" aria-hidden="true">
        <span style={{ width: `${(side.hp / MAX_HP) * 100}%` }} />
      </div>
      <p className="side-effects" data-testid={`${id}-effects`}>
        {combo.type
          ? `前のタイプ ${TYPES[combo.type].icon}${TYPES[combo.type].name}（${combo.count}連続）`
          : '前のタイプ なし'}
        {charge > 0 && <b className="charge">⚔️チャージ中：次の攻撃+{charge}</b>}
      </p>
    </section>
  );
}

function bonusText({ bonus, comboCount }) {
  const parts = [];
  if (bonus.evolution > 0) parts.push(`進化+${bonus.evolution}`);
  if (bonus.combo > 0) parts.push(`${comboCount}連コンボ+${bonus.combo}`);
  if (bonus.charge > 0) parts.push(`チャージ+${bonus.charge}`);
  return parts.join(' ');
}

function PlayedCard({ owner, id, played }) {
  return (
    <div className="played" data-testid={`${id}-played`}>
      <p className="played-owner">{owner}</p>
      <MonsterCard card={getCard(played.cardId)} stats={played.stats} ability={played.ability} />
      <p className={`affinity ${played.affinity}`}>{AFFINITY_LABELS[played.affinity]}</p>
      <p className="bonus">{bonusText(played)}</p>
    </div>
  );
}

function clashText(name, side) {
  const parts = [side.damage > 0 ? `${side.damage}ダメージを受けた` : 'ダメージなし'];
  if (side.healed > 0) parts.push(`${side.healed}回復`);
  if (side.healSealed) parts.push('回復を封じられた');
  if (side.effects.charge > 0) parts.push(`チャージした（次の攻撃+${side.effects.charge}）`);
  return `${name}：${parts.join('、')}`;
}

/** 手札のカードの説明。今のターンに出したときの数値と、形態ごとの違いを見せる。 */
function CardDetail({ card, turn, effects }) {
  const prepared = prepareCard(card, turn, effects);
  const strong = TYPE_BEATS[card.type];
  const weak = beatenBy(card.type);
  const describe = (affinity) => statsText(effectiveStats(prepared.stats, affinity));
  const bonus = bonusText(prepared);
  return (
    <div className="card-detail" data-testid="card-detail">
      <p>
        <b>{card.name}</b>（{card.role}）
        {prepared.ability && (
          <span>
            【{ABILITIES[prepared.ability].name}】{ABILITIES[prepared.ability].description}
          </span>
        )}
      </p>
      <p>
        今出すと {statsText(prepared.stats)}
        {bonus && <span className="bonus">（{bonus}）</span>}
      </p>
      <p className="detail-affinity">
        <span className="advantage">
          {TYPES[strong].name}に有利：{describe('advantage')}
        </span>
        <span className="disadvantage">
          {TYPES[weak].name}に不利：{describe('disadvantage')}
        </span>
      </p>
      <ol className="stages" aria-label="出すターンによる変化" data-testid="stages">
        {EVOLUTION_STAGES.map(({ fromTurn }, stage) => {
          const form = prepareCard(card, fromTurn);
          return (
            <li key={fromTurn} className={stage === prepared.stage ? 'current' : ''}>
              <b>{stageTurns(stage)}</b>
              <span>{statsText(form.stats)}</span>
              <span>{form.ability ? ABILITIES[form.ability].name : '能力なし'}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StageInfo({ turn }) {
  const stage = getStage(turn);
  const next = EVOLUTION_STAGES[stage + 1];
  return (
    <p className="stage-info" data-testid="stage-info">
      <b>{stageName(stage)}</b>：得意な数値+{EVOLUTION_STAGES[stage].bonus}
      {next
        ? ` ／ ${next.fromTurn}ターン目から${stageName(stage + 1)}（+${next.bonus}）`
        : ' ／ 最終形態'}
    </p>
  );
}

function UsedCards({ game }) {
  return (
    <section className="panel used-cards" aria-label="使ったカード">
      <h2>使ったカード（捨て札）</h2>
      <div className="used-columns">
        {[
          ['player', 'あなた'],
          ['ai', 'AI'],
        ].map(([side, name]) => {
          const cards = usedCards(game, side);
          return (
            <div key={side}>
              <h3>
                {name} {cards.length}枚
              </h3>
              <ol data-testid={`${side}-used`}>
                {cards.map(({ turn, cardId }) => {
                  const card = getCard(cardId);
                  return (
                    <li key={turn}>
                      <span className="used-turn">{turn}</span>
                      {TYPES[card.type].icon}
                      {card.name}
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function endText({ endReason, turn, player, ai }) {
  if (endReason === 'turnLimit') return `${MAX_TURNS}ターン終了`;
  const fallen = [player.hp === 0 && 'あなた', ai.hp === 0 && 'AI'].filter(Boolean);
  return `ターン${turn}で${fallen.join('と')}のHPが0になりました`;
}

function ResultPanel({ game, pack, pickedCardId, deckErrors, onPick, onRestart, onTitle }) {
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
      {game.result === 'win' && (
        <PackPicker pack={pack} pickedCardId={pickedCardId} onPick={onPick} />
      )}
      {deckErrors.length > 0 && <DeckErrors errors={deckErrors} />}
      <div className="result-actions">
        <button className="primary" onClick={onRestart} disabled={deckErrors.length > 0}>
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
  pack,
  pickedCardId,
  deckErrors,
  onDraw,
  onPlay,
  onEndTurn,
  onPick,
  onRestart,
  onShowDeck,
  onTitle,
}) {
  const [selectedUid, setSelectedUid] = useState(null);
  const { player, ai, field, turn } = game;
  const selected = player.hand.find((entry) => entry.uid === selectedUid);
  const finished = game.status === 'finished';
  const showResult = finished && !field;

  const play = () => {
    setSelectedUid(null);
    onPlay(selected.uid);
  };

  return (
    <main className="battle-screen">
      <header className="screen-head">
        <h1 data-testid="turn">
          ターン {turn} / {MAX_TURNS}
        </h1>
        {!showResult && (
          <nav>
            <button onClick={onShowDeck}>デッキ</button>
            <button onClick={onTitle}>タイトル</button>
          </nav>
        )}
      </header>

      <div className="statuses">
        <SideStatus name="AI" side={ai} id="ai" />
        <SideStatus name="あなた" side={player} id="player" />
      </div>

      {field && (
        <section className="field" aria-label="場" data-testid="field">
          <PlayedCard owner="あなた" id="player" played={field.player} />
          <PlayedCard owner="AI" id="ai" played={field.ai} />
          <div className="clash-log" role="status" data-testid="clash-log">
            <p>ターン{field.turn}の結果</p>
            <p>{clashText('あなた', field.player)}</p>
            <p>{clashText('AI', field.ai)}</p>
          </div>
          <button className="primary end-turn" autoFocus onClick={onEndTurn}>
            {finished ? '結果を見る' : '次のターンへ'}
          </button>
        </section>
      )}

      {showResult && (
        <ResultPanel
          game={game}
          pack={pack}
          pickedCardId={pickedCardId}
          deckErrors={deckErrors}
          onPick={onPick}
          onRestart={onRestart}
          onTitle={onTitle}
        />
      )}

      {!field && !finished && (
        <section className="hand-area" aria-label="手札">
          <StageInfo turn={turn} />
          <div className="hand" data-testid="hand">
            {player.hand.map((entry) => {
              const card = getCard(entry.cardId);
              const prepared = prepareCard(card, turn, player.effects);
              return (
                <MonsterCard
                  key={entry.uid}
                  as="button"
                  card={card}
                  stats={prepared.stats}
                  ability={prepared.ability}
                  note={prepared.bonus.combo > 0 ? `コンボ+${prepared.bonus.combo}` : ''}
                  className={entry.uid === selectedUid ? 'selected' : ''}
                  aria-pressed={entry.uid === selectedUid}
                  onClick={() => setSelectedUid(entry.uid)}
                />
              );
            })}
          </div>
          <div className="battle-actions">
            <button onClick={onDraw} disabled={!canDraw(game)}>
              ドロー
              <small>{drawHint(game)}</small>
            </button>
            <button className="primary" onClick={play} disabled={!selected}>
              このカードを出す
            </button>
          </div>
          {selected ? (
            <CardDetail card={getCard(selected.cardId)} turn={turn} effects={player.effects} />
          ) : (
            <p className="card-detail muted">
              {player.hand.length > 0
                ? '手札をタップすると、相性や出すターンごとの数値が見られます。AIも同時に1枚出します。'
                : '手札がありません。ドローしてください。'}
            </p>
          )}
        </section>
      )}

      <UsedCards game={game} />
    </main>
  );
}
