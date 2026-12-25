import { AFFINITY_MULTIPLIER, TYPE_BEATS } from '../game/balance.js';
import { TYPES } from '../game/cards.js';

export default function TypeChart() {
  return (
    <section className="panel type-chart" aria-label="タイプの相性">
      <h2>タイプの相性</h2>
      <ul>
        {Object.entries(TYPE_BEATS).map(([strong, weak]) => (
          <li key={strong}>
            <span className={`chip type-${strong}`}>
              {TYPES[strong].icon}
              {TYPES[strong].name}
            </span>
            <span className="beats">は</span>
            <span className={`chip type-${weak}`}>
              {TYPES[weak].icon}
              {TYPES[weak].name}
            </span>
            <span className="beats">に強い</span>
          </li>
        ))}
      </ul>
      <p>
        有利なカードは攻撃・回復・防御がすべて{AFFINITY_MULTIPLIER.advantage}倍、不利なカードは
        {AFFINITY_MULTIPLIER.disadvantage}倍になります（四捨五入）。
      </p>
    </section>
  );
}
