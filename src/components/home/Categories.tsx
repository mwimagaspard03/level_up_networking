import {
  Binary,
  FlaskConical,
  Globe2,
  Network,
  Route,
  Shuffle,
} from "lucide-react";

const categories = [
  {
    icon: Network,
    title: "Fondamentaux réseau",
    description: "Comprendre les bases et les architectures.",
  },
  {
    icon: Binary,
    title: "IPv4 & Subnetting",
    description: "Maîtriser l’adressage et le découpage réseau.",
  },
  {
    icon: Globe2,
    title: "IPv6",
    description: "Découvrir la nouvelle génération d’adressage.",
  },
  {
    icon: Shuffle,
    title: "Switching",
    description: "Connecter les équipements avec méthode.",
  },
  {
    icon: Route,
    title: "Routing",
    description: "Faire communiquer les réseaux entre eux.",
  },
  {
    icon: FlaskConical,
    title: "Packet Tracer",
    description: "Pratiquer avec des laboratoires simulés.",
  },
];

export default function Categories() {
  return (
    <section className="nl-section" id="parcours" aria-labelledby="domains-title">
      <div className="nl-container">
        <span className="nl-eyebrow">Ton parcours, ton rythme</span>
        <h2 className="nl-title" id="domains-title">
          Explore les domaines du réseau
        </h2>
        <p className="nl-lead">
          Des notions essentielles aux mises en pratique, avance étape par
          étape dans les domaines qui comptent vraiment.
        </p>

        <div className="nl-grid-3" style={{ marginTop: "2.5rem" }}>
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <article className="nl-card" key={category.title}>
                <span className="nl-card__icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
