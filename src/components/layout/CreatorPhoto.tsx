type CreatorPhotoProps = {
  className: string;
  variant: 'profile' | 'footer';
};

/**
 * Monogramme de l'auteur.
 * Aucune photo n'est embarquée : le monogramme évite une requête 404
 * et reste lisible par les lecteurs d'écran.
 */
export default function CreatorPhoto({ className, variant }: CreatorPhotoProps) {
  return (
    <div
      className={`${className} nl-creator__photo--fallback`}
      data-variant={variant}
      role="img"
      aria-label="Mwima Mupila Gaspard"
    >
      <span aria-hidden="true">MG</span>
    </div>
  );
}
