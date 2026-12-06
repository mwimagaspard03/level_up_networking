import type { Metadata } from 'next';
import LegalPage from '@/src/components/legal/LegalPage';
import { pageMetadata } from '@/src/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Mentions légales',
  description:
    'Éditeur, hébergement, propriété intellectuelle et responsabilité de la plateforme NETWORKING LEVEL UP.',
  path: '/mentions-legales',
});

const sections = [
  { id: 'editeur', title: 'Éditeur du site' },
  { id: 'hebergement', title: 'Hébergement et services' },
  { id: 'propriete', title: 'Propriété intellectuelle' },
  { id: 'donnees', title: 'Données personnelles' },
  { id: 'responsabilite', title: 'Responsabilité' },
  { id: 'contact', title: 'Contact' },
  { id: 'droit', title: 'Droit applicable' },
];

export default function LegalNoticePage() {
  return (
    <LegalPage
      eyebrow="Informations légales"
      title="Mentions légales"
      description="Qui édite NETWORKING LEVEL UP, où le site est hébergé et quelles règles encadrent son utilisation."
      updatedAt="6 décembre 2026"
      sections={sections}
    >
      <h2 id="editeur">Éditeur du site</h2>
      <p>
        NETWORKING LEVEL UP est une plateforme éducative gratuite éditée par{' '}
        <strong>Mwima Mupila Gaspard</strong>, personne physique.
      </p>
      <p>
        Directeur de la publication : Mwima Mupila Gaspard.
        <br />
        Adresse de contact :{' '}
        <a href="mailto:mupilagaspard1@gmail.com">mupilagaspard1@gmail.com</a>.
      </p>

      <h2 id="hebergement">Hébergement et services</h2>
      <p>Le site s’appuie sur les prestataires suivants :</p>
      <ul>
        <li>
          <strong>Vercel Inc.</strong> (États-Unis) pour l’hébergement et la diffusion
          des pages web — <a href="https://vercel.com">vercel.com</a>.
        </li>
        <li>
          <strong>Supabase Inc.</strong> (États-Unis) pour l’authentification et le
          stockage de la base de données — <a href="https://supabase.com">supabase.com</a>.
        </li>
      </ul>

      <h2 id="propriete">Propriété intellectuelle</h2>
      <p>
        Les leçons, textes, quiz, visuels, éléments graphiques et code source de la
        plateforme sont protégés par le droit d’auteur. Leur reproduction totale ou
        partielle à des fins commerciales est interdite sans autorisation écrite.
      </p>
      <p>
        Le partage d’un lien vers une page publique reste libre. La citation courte,
        avec mention de la source et lien vers la page d’origine, est autorisée.
      </p>
      <div className="nl-legal__note">
        <strong>Indépendance éditoriale.</strong> NETWORKING LEVEL UP n’est pas
        affilié à Cisco Systems. Les contenus s’inspirent des compétences du
        programme CCNA, sans reproduire ses supports officiels ni garantir la
        réussite à un examen.
      </div>

      <h2 id="donnees">Données personnelles</h2>
      <p>
        Le traitement des données est décrit dans la{' '}
        <a href="/confidentialite">politique de confidentialité</a>. Elle précise
        les données collectées, leur finalité, leur durée de conservation et les
        droits dont tu disposes.
      </p>

      <h2 id="responsabilite">Responsabilité</h2>
      <p>
        Les contenus sont fournis à titre pédagogique. Ils ne constituent ni un
        conseil professionnel, ni une garantie de résultat à un examen ou dans un
        environnement de production.
      </p>
      <p>
        L’éditeur s’efforce de maintenir les informations exactes et le service
        disponible, sans pouvoir garantir l’absence totale d’erreur ou
        d’interruption. Les liens externes sont fournis pour compléter
        l’apprentissage ; leur contenu reste sous la responsabilité de leurs
        éditeurs.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Pour une question sur le site :{' '}
        <a href="mailto:mupilagaspard1@gmail.com">mupilagaspard1@gmail.com</a>.
        La page <a href="/contact">Contact</a> regroupe aussi les canaux WhatsApp et
        Facebook.
      </p>

      <h2 id="droit">Droit applicable</h2>
      <p>
        Les présentes mentions sont régies par le droit applicable au lieu
        d’établissement de l’éditeur. En cas de désaccord, une solution amiable sera
        recherchée avant toute action contentieuse.
      </p>
    </LegalPage>
  );
}
