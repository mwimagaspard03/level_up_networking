import Link from "next/link";

type BrandNameProps = {
  compact?: boolean;
};

export default function BrandName({ compact = false }: BrandNameProps) {
  return (
    <Link className="nl-brand" href="/">
      <span className="nl-brand__mark" aria-hidden="true">
        N
      </span>
      <span className="nl-brand__text">
        <strong>
          NETWORKING <em>LEVEL UP</em>
        </strong>
        {!compact && <small>LEARN · CONNECT · BUILD · GROW</small>}
      </span>
      <span className="nl-sr-only">Accueil</span>
    </Link>
  );
}
