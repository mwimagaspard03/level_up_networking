'use client';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="fr">
      <body
        style={{
          minHeight: '100vh',
          margin: 0,
          display: 'grid',
          placeItems: 'center',
          background: '#060b14',
          color: '#e6edf6',
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        }}
      >
        <main
          id="main-content"
          tabIndex={-1}
          style={{
            maxWidth: '520px',
            padding: '2rem 1.5rem',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: '0 0 0.75rem', fontSize: '1.5rem' }}>
            La page n’a pas pu s’afficher
          </h1>
          <p style={{ margin: '0 0 1.25rem', color: '#94a3b8', lineHeight: 1.6 }}>
            Un incident est survenu pendant le chargement. Réessaie, puis
            recharge la page si le problème persiste.
          </p>
          {error.digest ? (
            <p style={{ margin: '0 0 1.25rem', color: '#94a3b8', fontSize: '0.8rem' }}>
              Référence : {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              border: 0,
              borderRadius: '999px',
              padding: '0.8rem 1.4rem',
              background: '#e8bd63',
              color: '#060b14',
              font: 'inherit',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
