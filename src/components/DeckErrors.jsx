/** 対戦を始められない理由 */
export default function DeckErrors({ errors }) {
  return (
    <div className="deck-errors" role="alert" data-testid="deck-errors">
      <p>このデッキでは対戦を始められません。</p>
      <ul>
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </div>
  );
}
