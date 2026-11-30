import Link from "next/link";
import BrandName from "../branding/BrandName";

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
            <h4>Plateforme</h4>
            <ul>
              <li>
                <Link href="/courses">Catalogue des cours</Link>
              </li>
              <li>
                <Link href="/#parcours">Domaines</Link>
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
            <h4>Ressources</h4>
            <ul>
              <li>
                <Link href="/#faq">Questions fréquentes</Link>
              </li>
              <li>
                <Link href="/#apropos">À propos</Link>
              </li>
              <li>
                <Link href="/forgot-password">Mot de passe oublié</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Engagement</h4>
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
                  Accès sur invitation
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="nl-footer__bottom">
          <span>
            © {new Date().getFullYear()} NETWORKING LEVEL UP · Créé par <strong>Mwima Mupila Gaspard</strong> (Cisco Networking Technician & CyberSecurity Analyst)
          </span>
          <span>Fait pour les apprenants en réseaux.</span>
        </div>
      </div>
    </footer>
  );
}
