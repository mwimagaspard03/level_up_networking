import type { Metadata } from 'next';
import LegalPage from '@/src/components/legal/LegalPage';
import { pageMetadata } from '@/src/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Politique de confidentialité',
  description:
    'Données collectées par NETWORKING LEVEL UP, finalités, cookies, destinataires, durée de conservation et droits des personnes.',
  path: '/confidentialite',
});

const sections = [
  { id: 'responsable', title: 'Responsable du traitement' },
  { id: 'donnees', title: 'Données collectées' },
  { id: 'finalites', title: 'Finalités et bases' },
  { id: 'cookies', title: 'Cookies et stockage local' },
  { id: 'destinataires', title: 'Destinataires' },
  { id: 'duree', title: 'Durée de conservation' },
  { id: 'droits', title: 'Tes droits' },
  { id: 'securite', title: 'Sécurité' },
  { id: 'modifications', title: 'Modifications' },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Vie privée"
      title="Politique de confidentialité"
      description="Ce que la plateforme enregistre, pourquoi elle l’enregistre et comment reprendre la main sur tes données."
      updatedAt="6 décembre 2026"
      sections={sections}
    >
      <h2 id="responsable">Responsable du traitement</h2>
      <p>
        Le responsable du traitement est l’éditeur de NETWORKING LEVEL UP,{' '}
        <strong>Mwima Mupila Gaspard</strong>. Pour toute question relative aux
        données personnelles :{' '}
        <a href="mailto:mupilagaspard1@gmail.com?subject=Donn%C3%A9es%20personnelles">
          mupilagaspard1@gmail.com
        </a>
        .
      </p>

      <h2 id="donnees">Données collectées</h2>
      <p>La plateforme limite la collecte au strict nécessaire :</p>
      <ul>
        <li>
          <strong>Compte</strong> : adresse e-mail, nom affiché et mot de passe. Le
          mot de passe est haché par le service d’authentification et n’est jamais
          lisible par l’éditeur.
        </li>
        <li>
          <strong>Progression</strong> : leçons terminées, réponses aux quiz, scores,
          dates de tentative et certificats délivrés.
        </li>
        <li>
          <strong>Données techniques</strong> : journaux de connexion, adresse IP,
          type de navigateur et pages demandées, pour la sécurité et le diagnostic.
        </li>
        <li>
          <strong>Échanges</strong> : contenu des messages que tu envoies par e-mail,
          WhatsApp ou Facebook.
        </li>
      </ul>
      <p>
        Aucune donnée sensible n’est demandée. Aucun profilage publicitaire n’est
        réalisé.
      </p>

      <h2 id="finalites">Finalités et bases</h2>
      <ul>
        <li>Fournir le service : compte, leçons, quiz, progression, certificats.</li>
        <li>Assurer la sécurité : prévenir les abus, les accès non autorisés et la fraude.</li>
        <li>Répondre aux demandes envoyées par les canaux de contact.</li>
        <li>Améliorer la plateforme à partir de données agrégées et anonymisées.</li>
      </ul>
      <p>
        Ces traitements reposent sur l’exécution du service demandé, l’intérêt
        légitime à sécuriser et améliorer la plateforme, et le consentement lorsque
        la loi l’exige.
      </p>

      <h2 id="cookies">Cookies et stockage local</h2>
      <p>
        La plateforme utilise uniquement des cookies nécessaires : session
        d’authentification et vérification du parcours de réinitialisation du mot de
        passe. Aucun cookie publicitaire ni outil de suivi tiers n’est installé.
      </p>
      <p>
        Le navigateur peut aussi conserver localement la progression d’un examen en
        cours, pour permettre la reprise après une fermeture accidentelle. Ces
        données restent sur ton appareil et ne sont pas transmises tant que tu ne
        valides pas l’examen.
      </p>

      <h2 id="destinataires">Destinataires</h2>
      <p>
        Les données sont accessibles aux prestataires techniques qui hébergent le
        service : <strong>Supabase Inc.</strong> pour l’authentification et la base
        de données, et <strong>Vercel Inc.</strong> pour l’hébergement. Les
        administrateurs de la plateforme y accèdent uniquement pour le support, la
        modération ou la sécurité.
      </p>
      <p>
        Aucune donnée n’est vendue, louée ou transmise à des annonceurs. Certains
        prestataires peuvent traiter des données hors du pays de résidence de
        l’utilisateur, avec des garanties contractuelles appropriées.
      </p>

      <h2 id="duree">Durée de conservation</h2>
      <p>
        Les données de compte et de progression sont conservées tant que le compte
        existe. Une demande de suppression entraîne l’effacement des données
        associées dans un délai raisonnable, sous réserve des obligations légales et
        des sauvegardes techniques temporaires.
      </p>
      <p>
        Les journaux techniques sont conservés pour la durée nécessaire à la sécurité
        et au diagnostic, puis supprimés ou anonymisés.
      </p>

      <h2 id="droits">Tes droits</h2>
      <p>
        Selon la législation applicable, tu disposes des droits suivants :
      </p>
      <ul>
        <li>accéder aux données te concernant ;</li>
        <li>demander leur rectification ;</li>
        <li>demander leur effacement ;</li>
        <li>limiter ou contester certains traitements ;</li>
        <li>demander une copie portable de tes données.</li>
      </ul>
      <p>
        Écris à{' '}
        <a href="mailto:mupilagaspard1@gmail.com?subject=Donn%C3%A9es%20personnelles">
          mupilagaspard1@gmail.com
        </a>{' '}
        avec l’objet « Données personnelles ». Une réponse est apportée dans un délai
        raisonnable, généralement sous 30 jours. Tu peux aussi introduire une
        réclamation auprès de l’autorité de protection des données compétente.
      </p>

      <h2 id="securite">Sécurité</h2>
      <p>
        Le service utilise HTTPS, le hachage des mots de passe et des contrôles
        d’accès à la base de données. Aucun système ne peut garantir une sécurité
        absolue ; signale toute anomalie à l’adresse de contact.
      </p>

      <h2 id="modifications">Modifications</h2>
      <p>
        Cette politique peut évoluer avec le service ou la réglementation. La date de
        mise à jour en haut de page indique la version en vigueur. En cas de
        changement important, une information visible sera ajoutée sur la plateforme.
      </p>
    </LegalPage>
  );
}
