import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Domain = {
  number: string;
  title: string;
  weight: number;
  skill: string;
  courses: Array<{ label: string; href: string }>;
};

const domains: Domain[] = [
  {
    number: "1",
    title: "Fondamentaux réseau",
    weight: 20,
    skill: "Modèle OSI, TCP/IP, adressage IPv4 et rôle des équipements.",
    courses: [
      { label: "Les bases des réseaux", href: "/courses/fondamentaux-reseaux" },
      { label: "IPv4 & subnetting", href: "/courses/ipv4-subnetting" },
    ],
  },
  {
    number: "2",
    title: "Accès réseau",
    weight: 20,
    skill: "VLAN, trunking, STP, Wi-Fi et sécurité des ports.",
    courses: [
      { label: "VLAN, trunking et STP", href: "/courses/vlan-trunking-stp" },
      { label: "Wi-Fi CCNA", href: "/courses/wifi-ccna" },
    ],
  },
  {
    number: "3",
    title: "Connectivité IP",
    weight: 25,
    skill: "Routage statique et OSPF, du calcul de route au dépannage.",
    courses: [{ label: "Routage et OSPF", href: "/courses/routage-ospf" }],
  },
  {
    number: "4",
    title: "Services IP",
    weight: 10,
    skill: "DHCP, DNS, NAT, NTP et listes de contrôle d’accès.",
    courses: [
      { label: "Services IP, NAT et ACL", href: "/courses/services-ip-acl" },
    ],
  },
  {
    number: "5",
    title: "Sécurité",
    weight: 15,
    skill: "AAA, segmentation, DHCP snooping et défense des commutateurs.",
    courses: [{ label: "Sécurité des réseaux", href: "/courses/securite-reseaux" }],
  },
  {
    number: "6",
    title: "Automatisation",
    weight: 10,
    skill: "IPv6, API REST, Ansible et réseaux définis par logiciel.",
    courses: [
      {
        label: "IPv6 et automatisation",
        href: "/courses/ipv6-automatisation",
      },
    ],
  },
];

export default function CcnaCoverage() {
  return (
    <section className="nl-section" id="domaines" aria-labelledby="coverage-title">
      <div className="nl-container">
        <div className="nl-coverage__head">
          <div>
            <span className="nl-eyebrow">Le programme officiel</span>
            <h2 className="nl-title" id="coverage-title">
              La CCNA 200-301, domaine par domaine
            </h2>
            <p className="nl-lead">
              Six domaines, un total de 100 %. Chaque parcours du catalogue
              travaille un ou plusieurs de ces domaines.
            </p>
          </div>
          <Link className="nl-coverage__catalog" href="/courses">
            Tout le catalogue
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <ol className="nl-domains">
          {domains.map((domain) => (
            <li className="nl-domain" key={domain.number}>
              <span className="nl-domain__num" aria-hidden="true">
                {domain.number}
              </span>
              <div className="nl-domain__body">
                <h3>{domain.title}</h3>
                <p className="nl-domain__skill">{domain.skill}</p>
                <p className="nl-domain__courses">
                  {domain.courses.map((course, index) => (
                    <span key={course.href}>
                      {index > 0 ? ' · ' : ''}
                      <Link href={course.href}>{course.label}</Link>
                    </span>
                  ))}
                </p>
              </div>
              <div className="nl-domain__weight">
                <b>{domain.weight} %</b>
                <span
                  className="nl-domain__bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={domain.weight}
                  aria-label={`Poids du domaine ${domain.title} dans l’examen`}
                >
                  <span style={{ width: `${domain.weight}%` }} />
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
