export default function Loading() {
  return (
    <div className="nl-app">
      <div className="nl-container nl-app__main">
        <div
          className="nl-loading"
          role="status"
          aria-label="Chargement de la page"
        >
          <span className="nl-sr-only">Chargement de la page…</span>
          <span className="nl-skeleton nl-skeleton--eyebrow" aria-hidden="true" />
          <span className="nl-skeleton nl-skeleton--title" aria-hidden="true" />
          <span className="nl-skeleton nl-skeleton--line" aria-hidden="true" />
          <span
            className="nl-skeleton nl-skeleton--line nl-skeleton--short"
            aria-hidden="true"
          />
          <div className="nl-loading__grid" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div className="nl-loading__card" key={index}>
                <span className="nl-skeleton nl-skeleton--thumb" />
                <span className="nl-skeleton nl-skeleton--line" />
                <span className="nl-skeleton nl-skeleton--line nl-skeleton--short" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
