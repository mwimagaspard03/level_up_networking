import Link from "next/link";
import {
  ArrowRight,
  Binary,
  Clock,
  FlaskConical,
  Layers,
  Network,
} from "lucide-react";

const courses = [
  {
    icon: Network,
    level: "Débutant",
    title: "Les bases des réseaux informatiques",
    description:
      "Modèle OSI, TCP/IP, équipements et premiers schémas : le socle indispensable.",
    lessons: 4,
    duration: "1 h 30",
    tag: "Fondamentaux",
    href: "/courses",
  },
  {
    icon: Binary,
    level: "Intermédiaire",
    title: "IPv4 & subnetting pas à pas",
    description:
      "Adressage, masques, découpage en sous-réseaux et exercices corrigés.",
    lessons: 4,
    duration: "2 h",
    tag: "Adressage IP",
    href: "/courses",
  },
  {
    icon: FlaskConical,
    level: "Pratique",
    title: "Premiers pas avec Packet Tracer",
    description:
      "Construis ton premier réseau, configure les équipements et teste la connectivité.",
    lessons: 4,
    duration: "1 h 30",
    tag: "Laboratoire",
    href: "/courses",
  },
];

export default function FeaturedCourses() {
  return (
    <section className="nl-section" id="cours" aria-labelledby="courses-title">
      <div className="nl-container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <span className="nl-eyebrow">Apprends en faisant</span>
            <h2 className="nl-title" id="courses-title">
              Commence par les essentiels
            </h2>
            <p className="nl-lead">
              Trois parcours pour poser des bases solides, du premier schéma
              réseau jusqu’au laboratoire Packet Tracer.
            </p>
          </div>
          <Link className="nl-btn nl-btn--secondary" href="/courses">
            Tout le catalogue
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="nl-grid-3" style={{ marginTop: "2.5rem" }}>
          {courses.map((course) => {
            const Icon = course.icon;
            return (
              <article className="nl-course" key={course.title}>
                <div className="nl-course__head">
                  <span className="nl-course__glyph" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className="nl-course__level">{course.level}</span>
                </div>
                <div className="nl-course__body">
                  <span className="nl-tag">{course.tag}</span>
                  <h3 style={{ marginTop: "0.6rem" }}>{course.title}</h3>
                  <p>{course.description}</p>
                  <div className="nl-course__meta">
                    <span>
                      <Layers size={14} aria-hidden="true" /> {course.lessons}{" "}
                      leçons
                    </span>
                    <span>
                      <Clock size={14} aria-hidden="true" /> {course.duration}
                    </span>
                  </div>
                  <div className="nl-course__foot">
                    <Link className="nl-course__link" href={course.href}>
                      Découvrir le parcours
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
