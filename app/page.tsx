import CcnaCoverage from "@/src/components/home/CcnaCoverage";
import EntryPoints from "@/src/components/home/EntryPoints";
import Hero from "@/src/components/home/Hero";
import LessonPreview from "@/src/components/home/LessonPreview";
import Results from "@/src/components/home/Results";
import Footer from "@/src/components/layout/Footer";
import Navbar from "@/src/components/layout/Navbar";
import { createSupabaseAdminClient } from "@/src/lib/supabase/admin";

export const dynamic = "force-dynamic";

type ContentStats = {
  courses: number;
  lessons: number;
  questions: number;
  exams: number;
};

async function getContentStats(): Promise<ContentStats | null> {
  try {
    // Compteurs publics : lecture agrégée côté serveur, sans données d'élève.
    const supabase = createSupabaseAdminClient();
    const [courses, lessons, assessments] = await Promise.all([
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("assessments")
        .select("questions,time_limit_seconds")
        .eq("status", "published"),
    ]);
    if (courses.error || lessons.error || assessments.error) return null;

    const rows = (assessments.data ?? []) as Array<{
      questions: unknown;
      time_limit_seconds: number | null;
    }>;
    const questions = rows.reduce(
      (sum, row) => sum + (Array.isArray(row.questions) ? row.questions.length : 0),
      0,
    );
    const exams = rows.filter((row) => row.time_limit_seconds !== null).length;

    return {
      courses: courses.count ?? 0,
      lessons: lessons.count ?? 0,
      questions,
      exams,
    };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const stats = await getContentStats();

  return (
    <div className="nl-page">
      <a className="skip-link" href="#main-content">
        Passer au contenu principal
      </a>
      <Navbar />
      <main id="main-content">
        <Hero stats={stats} />
        <EntryPoints />
        <LessonPreview />
        <CcnaCoverage />
        <Results stats={stats} />
      </main>
      <Footer />
    </div>
  );
}
