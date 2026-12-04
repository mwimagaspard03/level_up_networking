import { Search } from 'lucide-react';

type SearchFormProps = {
  /** Identifiant unique pour lier le libellé au champ. */
  id: string;
  /** Valeur initiale, utile sur la page de résultats. */
  defaultValue?: string;
  /** Libellé accessible du champ. */
  label?: string;
  /** Texte d’aide affiché dans le champ. */
  placeholder?: string;
  className?: string;
};

export default function SearchForm({
  id,
  defaultValue = '',
  label = 'Rechercher un cours ou une leçon',
  placeholder = 'Rechercher…',
  className,
}: SearchFormProps) {
  return (
    <form
      className={`nl-search${className ? ` ${className}` : ''}`}
      action="/recherche"
      method="get"
      role="search"
    >
      <label className="nl-sr-only" htmlFor={id}>
        {label}
      </label>
      <Search size={15} aria-hidden="true" />
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={label}
        maxLength={80}
      />
    </form>
  );
}
