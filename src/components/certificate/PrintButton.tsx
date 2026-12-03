'use client';

export default function PrintButton() {
  return (
    <button
      type="button"
      className="nl-btn nl-btn--primary nl-btn--sm"
      onClick={() => window.print()}
    >
      Imprimer / PDF
    </button>
  );
}
