import Faq from "@/src/components/home/Faq";
import Footer from "@/src/components/layout/Footer";
import Navbar from "@/src/components/layout/Navbar";

export const metadata = {
  title: "Questions fréquentes",
  description:
    "Gratuité, inscription, correction des quiz, durée des leçons et usage sur mobile : les réponses aux questions fréquentes.",
};

export default function FaqPage() {
  return (
    <div className="nl-page">
      <Navbar />
      <main tabIndex={-1} id="main-content">
        <h1 className="nl-sr-only">Questions fréquentes</h1>
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
