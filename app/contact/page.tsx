import type { Metadata } from 'next';
import Link from 'next/link';
import { Globe, Mail, MessageCircle } from 'lucide-react';
import LegalPage from '@/src/components/legal/LegalPage';
import { pageMetadata } from '@/src/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description:
    'Contacter NETWORKING LEVEL UP : e-mail, WhatsApp et Facebook, pour une question, un bug ou une demande sur les données.',
  path: '/contact',
});

const sections = [
  { id: 'canaux', title: 'Canaux de contact' },
  { id: 'ecrire', title: 'Écrire un message utile' },
  { id: 'delais', title: 'Délais de réponse' },
  { id: 'donnees', title: 'Compte et données' },
  { id: 'securite', title: 'Signaler une faille' },
];

export default function ContactPage() {
  return (
    <LegalPage
      eyebrow="Support"
      title="Contact"
      description="Une question sur une leçon, un quiz, un compte ou un bug ? Écris directement, sans formulaire intermédiaire."
      updatedAt="6 décembre 2026"
      sections={sections}
    >
      <h2 id="canaux">Canaux de contact</h2>
      <ul className="nl-legal__channels">
        <li className="nl-legal__channel">
          <h3>
            <Mail size={15} aria-hidden="true" />
            E-mail
          </h3>
          <p>Le canal à privilégier pour les demandes détaillées et les données personnelles.</p>
          <a href="mailto:mupilagaspard1@gmail.com">mupilagaspard1@gmail.com</a>
        </li>
        <li className="nl-legal__channel">
          <h3>
            <MessageCircle size={15} aria-hidden="true" />
            WhatsApp
          </h3>
          <p>Pour une question courte ou un suivi rapide pendant les heures ouvrées.</p>
          <a href="https://wa.me/243831857841" target="_blank" rel="noreferrer noopener">
            Écrire sur WhatsApp
          </a>
        </li>
        <li className="nl-legal__channel">
          <h3>
            <Globe size={15} aria-hidden="true" />
            Facebook
          </h3>
          <p>Pour suivre les publications et joindre l’auteur en message privé.</p>
          <a
            href="https://web.facebook.com/GaspardMwimaMupilaSn"
            target="_blank"
            rel="noreferrer noopener"
          >
            Page Facebook
          </a>
        </li>
      </ul>

      <h2 id="ecrire">Écrire un message utile</h2>
      <p>Pour un traitement rapide, indique :</p>
      <ul>
        <li>l’adresse e-mail liée à ton compte ;</li>
        <li>la page ou la leçon concernée, avec son lien ;</li>
        <li>ce que tu attendais et ce qui se passe réellement ;</li>
        <li>le navigateur et l’appareil utilisés ;</li>
        <li>une capture d’écran si le problème est visuel.</li>
      </ul>
      <p>
        Pour une question de cours, précise la notion qui bloque et ce que tu as déjà
        essayé. La réponse peut renvoyer vers une leçon ou un exercice adapté.
      </p>

      <h2 id="delais">Délais de réponse</h2>
      <p>
        Les messages sont traités par une seule personne, en plus de la maintenance
        de la plateforme. Compte généralement quelques jours ouvrés. Les demandes
        liées à la sécurité et à l’accès au compte sont traitées en priorité.
      </p>
      <div className="nl-legal__note">
        <strong>Avant d’écrire :</strong> la réponse se trouve peut-être déjà dans la{' '}
        <Link href="/faq">FAQ</Link> ou dans la{' '}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </div>

      <h2 id="donnees">Compte et données</h2>
      <p>
        Pour demander la suppression ou une copie de tes données, utilise l’objet
        « Données personnelles ». Précise l’adresse e-mail du compte concerné. La
        procédure est décrite dans la{' '}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
      <p>
        Pour un problème de connexion, indique si le message d’erreur apparaît après
        la saisie du mot de passe ou lors de l’envoi du lien de réinitialisation.
      </p>

      <h2 id="securite">Signaler une faille</h2>
      <p>
        Signale toute faille de sécurité par e-mail, avec l’objet « Sécurité ». Ne
        publie pas d’exploit ni de données d’autres utilisateurs. Un accusé de
        réception est envoyé dès que possible, puis un correctif est préparé avant
        toute communication publique.
      </p>
    </LegalPage>
  );
}
