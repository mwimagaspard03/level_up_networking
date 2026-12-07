import Link from "next/link";
import BrandName from "../branding/BrandName";
import CreatorPhoto from "./CreatorPhoto";

export default function Footer() {
  return (
    <footer className="nl-footer">
      <div className="nl-container">
        <div className="nl-footer__grid">
          <div className="nl-footer__about">
            <BrandName />
            <p>
              Apprendre les réseaux informatiques, gratuitement. Des parcours
              guidés, des quiz corrigés et une progression qui donne envie de
              revenir.
            </p>
          </div>

          <div>
            <h3>Plateforme</h3>
            <ul>
              <li>
                <Link href="/courses">Catalogue des cours</Link>
              </li>
              <li>
                <Link href="/#domaines">Domaines</Link>
              </li>
              <li>
                <Link href="/#comment">Comment ça marche</Link>
              </li>
              <li>
                <Link href="/login">Connexion</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Ressources</h3>
            <ul>
              <li>
                <Link href="/faq">Questions fréquentes</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
              <li>
                <Link href="/#apropos">Ce qui t’attend</Link>
              </li>
              <li>
                <Link href="/forgot-password">Mot de passe oublié</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Engagement</h3>
            <ul>
              <li>
                <span style={{ color: "var(--nl2-muted)", fontSize: "0.86rem" }}>
                  100 % gratuit
                </span>
              </li>
              <li>
                <span style={{ color: "var(--nl2-muted)", fontSize: "0.86rem" }}>
                  Sans publicité
                </span>
              </li>
              <li>
                <span style={{ color: "var(--nl2-muted)", fontSize: "0.86rem" }}>
                  Inscription libre
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="nl-footer__creator">
          <div className="nl-footer__creator-id">
            <CreatorPhoto className="nl-footer__creator-photo" variant="footer" />
            <div>
              <strong>Mwima Mupila Gaspard</strong>
              <span>
                Cisco Networking Technician Support · Cisco Junior Analyst
                CyberSecurity · Développeur web &amp; mobile
              </span>
            </div>
          </div>
          <p className="nl-footer__creator-bio">
            Passionné par les réseaux et la cybersécurité, je crée cette
            plateforme pour rendre le savoir technique clair, concret et
            accessible — une leçon à la fois.
          </p>
          <div className="nl-footer__creator-links">
            <a href="mailto:mupilagaspard1@gmail.com">mupilagaspard1@gmail.com</a>
            <a href="https://wa.me/243831857841" target="_blank" rel="noreferrer noopener">
              WhatsApp
            </a>
            <a
              href="https://web.facebook.com/GaspardMwimaMupilaSn"
              target="_blank"
              rel="noreferrer noopener"
            >
              Facebook
            </a>
          </div>
        </div>

        <div className="nl-footer__bottom">
          <span>
            © {new Date().getFullYear()} NETWORKING LEVEL UP · Créé par <strong>Mwima Mupila Gaspard</strong> (Cisco Networking Technician & CyberSecurity Analyst)
          </span>
          <nav className="nl-footer__legal" aria-label="Liens légaux">
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/confidentialite">Confidentialité</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
