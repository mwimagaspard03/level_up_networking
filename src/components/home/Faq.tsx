const questions = [
  {
    question: "Est-ce vraiment gratuit ?",
    answer:
      "Oui. Les cours, les leçons et les quiz sont accessibles gratuitement. La plateforme est financée sans publicité intrusive et sans contenu verrouillé.",
  },
  {
    question: "Comment créer mon compte ?",
    answer:
      "Les comptes sont créés sur invitation afin de garantir un suivi de qualité. Si tu n’as pas encore d’invitation, parcours le catalogue public et contacte l’équipe pour rejoindre la prochaine session.",
  },
  {
    question: "Les quiz sont-ils corrigés automatiquement ?",
    answer:
      "Oui. La correction est effectuée côté serveur : tu reçois ton score et un feedback immédiatement après validation, sans attendre une correction manuelle.",
  },
  {
    question: "Combien de temps dure une leçon ?",
    answer:
      "Entre 10 et 20 minutes en moyenne. L’objectif est de pouvoir avancer même avec peu de temps, puis de revenir quand tu veux.",
  },
  {
    question: "Puis-je apprendre depuis mon téléphone ?",
    answer:
      "Oui. L’interface est pensée mobile-first : les leçons et les quiz restent lisibles et utilisables sur petit écran.",
  },
];

export default function Faq() {
  return (
    <section className="nl-section" id="faq" aria-labelledby="faq-title">
      <div className="nl-container">
        <span className="nl-eyebrow">Questions fréquentes</span>
        <h2 className="nl-title" id="faq-title">
          Tout ce qu’il faut savoir
        </h2>
        <p className="nl-lead">
          Une question qui n’est pas ici ? Écris-nous, on répond rapidement.
        </p>

        <div className="nl-faq">
          {questions.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
